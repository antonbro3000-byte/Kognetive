import { RestartExercise } from '../components/RestartExercise';
import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link } from 'react-router-dom';
import { ArrowLeft, Pause } from 'lucide-react';
import { PageHead } from '../components/UI';
import { storage } from '../services/storage';
import type { Difficulty, ReactionData, ReactionSession } from '../types';
import { displayMs, reactionStats } from '../utils/reaction';

type Phase = 'intro' | 'preparing' | 'waiting' | 'signal' | 'result' | 'paused' | 'summary';
const levels: {id: Difficulty; label: string; target: number}[] = [
 {id:'beginner',label:'Начальный',target:10}, {id:'intermediate',label:'Средний',target:20}, {id:'advanced',label:'Продвинутый',target:30},
];
function Stats({session}: {session: ReactionSession}) {
 const stats = reactionStats(session.attempts);
 const rows = [['Среднее время',displayMs(stats.average)],['Медианное время',displayMs(stats.median)],['Лучший результат',displayMs(stats.best)],['Худший результат',displayMs(stats.worst)],['Фальстарты',String(stats.falseStarts)],['Завершено попыток',`${stats.completed} / ${session.target}`]];
 return <div className="reaction-stats">{rows.map(([label,value])=><div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>;
}
export function Reaction() {
 const [data,setData] = useState(storage.getReaction); const dataRef=useRef(data);
 const [difficulty,setDifficulty]=useState<Difficulty>('intermediate');
 const [phase,setPhaseState]=useState<Phase>(()=>data.active ? 'paused' : 'intro'); const phaseRef=useRef<Phase>(phase);
 const [error,setError]=useState(''); const [interruption,setInterruption]=useState('Сессия восстановлена. Незавершённая попытка начнётся заново.');
 const [shownSession,setShownSession]=useState<ReactionSession|null>(null);
 const timeout=useRef<number|null>(null); const frame=useRef<number|null>(null); const signalTime=useRef(0);
 const setPhase=useCallback((next: Phase)=>{phaseRef.current=next;setPhaseState(next);},[]);
 const clearTimers=useCallback(()=>{if(timeout.current!==null) window.clearTimeout(timeout.current); if(frame.current!==null) window.cancelAnimationFrame(frame.current); timeout.current=null;frame.current=null;},[]);
 const save=useCallback((next: ReactionData)=>{dataRef.current=next;setData(next); if(storage.saveReaction(next)){setError('');return true;} setError('Не удалось сохранить данные. Проверь доступ к хранилищу и повтори сохранение.');return false;},[]);
 const retrySave=()=>{if(storage.saveReaction(dataRef.current)) setError('');};
 const pause=useCallback((reason: string)=>{if(['preparing','waiting','signal'].includes(phaseRef.current)){clearTimers();setInterruption(reason);setPhase('paused');}},[clearTimers,setPhase]);
 useEffect(()=>{const visibility=()=>{if(document.hidden) pause('Вкладка скрыта. Незавершённая попытка не засчитана.');}; const blur=()=>pause('Фокус потерян. Незавершённая попытка не засчитана.'); document.addEventListener('visibilitychange',visibility);window.addEventListener('blur',blur);return ()=>{clearTimers();document.removeEventListener('visibilitychange',visibility);window.removeEventListener('blur',blur);};},[clearTimers,pause]);
 const startAttempt=()=>{
  if(error || !dataRef.current.active) return;
  clearTimers(); setPhase('preparing');
  timeout.current=window.setTimeout(()=>{if(phaseRef.current!=='preparing') return; setPhase('waiting');
   timeout.current=window.setTimeout(()=>{if(phaseRef.current!=='waiting' || document.hidden) return;
    frame.current=window.requestAnimationFrame(()=>{if(phaseRef.current!=='waiting' || document.hidden) return; flushSync(()=>setPhase('signal')); signalTime.current=performance.now();});
   },900+Math.random()*3500);
  },600);
 };
 const start=()=>{const level=levels.find(l=>l.id===difficulty)!; const session: ReactionSession={id:crypto.randomUUID(),difficulty,target:level.target,startedAt:new Date().toISOString(),completedAt:null,attempts:[]}; if(save({...dataRef.current,active:session})) startAttempt();};
 const respond=()=>{
  const current=phaseRef.current; if(!['preparing','waiting','signal'].includes(current)) return;
  if(document.hidden){pause('Вкладка скрыта. Незавершённая попытка не засчитана.');return;}
  const ms=current==='signal'?Math.max(0,Math.round(performance.now()-signalTime.current)):null;
  // Lock synchronously before React renders so double taps cannot add another attempt.
  phaseRef.current='result'; clearTimers();
  const currentData=dataRef.current; const session=currentData.active; if(!session) return;
  const updated: ReactionSession={...session,attempts:[...session.attempts,{id:crypto.randomUUID(),number:session.attempts.length+1,completedAt:new Date().toISOString(),reactionMs:ms,falseStart:ms===null}]};
  if(updated.attempts.length===updated.target){const finished={...updated,completedAt:new Date().toISOString()}; setShownSession(finished); save({active:null,sessions:[...currentData.sessions,finished]});}
  else save({...currentData,active:updated});
  setPhase('result');
 };
 const lastSession=data.active ?? shownSession; const last=lastSession?.attempts[lastSession.attempts.length-1];
 const next=()=>{if(error)return; if(!dataRef.current.active){setPhase('summary');return;} startAttempt();};
 const active=data.active;
 return <div className="content"><PageHead eyebrow="УПРАЖНЕНИЕ / РЕАКЦИЯ" title="Простая реакция" description="Измерь время реакции на появление визуального сигнала."/>
 <RestartExercise active={!!data.active} disabled={!!error} onPause={()=>pause('Пауза перед перезапуском. Незавершённая попытка не засчитана.')} onRestart={()=>{const next={...dataRef.current,active:null};if(!storage.saveReaction(next))return false;dataRef.current=next;setData(next);clearTimers();setShownSession(null);setPhase('intro');return true;}}/>
  {error && <div className="reaction-error" role="alert">{error} <button className="small-action" onClick={retrySave}>Повторить сохранение</button></div>}
  {phase==='intro' && <div className="reaction-layout"><div className="panel reaction-intro"><div className="section-label">КАК ЭТО РАБОТАЕТ</div><h2>Дождись зелёного сигнала</h2><ol><li>Нажми «Начать» и приготовься.</li><li>Когда большая кнопка станет зелёной, нажми на неё как можно быстрее.</li><li>После результата переходи к следующей попытке. Задержка каждый раз случайная.</li></ol><p className="muted">Раннее нажатие — фальстарт; оно занимает одну попытку, но не входит в расчёт времени. Результат зависит от устройства и браузера.</p><fieldset className="level-select"><legend>УРОВЕНЬ СЛОЖНОСТИ</legend>{levels.map(l=><label key={l.id} className={difficulty===l.id?'selected':''}><input type="radio" name="difficulty" checked={difficulty===l.id} onChange={()=>setDifficulty(l.id)}/><span>{l.label}<small>{l.target} попыток</small></span></label>)}</fieldset><button className="button accent-button" onClick={start} disabled={!!error}>Начать</button></div><div className="panel"><div className="section-label">ИСТОРИЯ</div><h2>Завершённые серии</h2>{data.sessions.length ? <div className="history-list">{[...data.sessions].reverse().map(s=><div key={s.id}><span><strong>{new Date(s.completedAt!).toLocaleString('ru-RU')}</strong><small>{levels.find(l=>l.id===s.difficulty)?.label} · {s.attempts.length} попыток · фальстартов: {reactionStats(s.attempts).falseStarts}</small></span><strong>{displayMs(reactionStats(s.attempts).average)}</strong></div>)}</div> : <p className="muted">После первой серии здесь появятся твои результаты.</p>}</div></div>}
  {['preparing','waiting','signal','result','paused'].includes(phase) && lastSession && <div className="reaction-layout"><div className="panel reaction-play"><div className="reaction-play-head"><span className="section-label">ПОПЫТКА {phase==='result' ? lastSession.attempts.length : Math.min(lastSession.attempts.length+1,lastSession.target)} / {lastSession.target}</span>{phase!=='result'&&phase!=='paused'&&<button className="small-action" onClick={()=>pause('Пауза. Незавершённая попытка начнётся заново.')}><Pause size={14}/> Пауза</button>}</div>
   {phase==='paused' ? <div className="reaction-pause"><h2>Пауза</h2><p className="muted">{interruption}</p><button className="button accent-button" onClick={startAttempt} disabled={!!error}>Продолжить</button></div> : <><button type="button" className={'reaction-area '+phase} onClick={respond} disabled={phase==='result'} aria-label={phase==='signal'?'Сигнал — нажми сейчас':phase==='result'?'Результат попытки':'Приготовься — нажимай только после сигнала'}>{phase==='preparing'?'Приготовься':phase==='waiting'?'Жди сигнал':phase==='signal'?'НАЖМИ СЕЙЧАС':last?.falseStart?'Фальстарт':displayMs(last?.reactionMs ?? null)}</button>{phase==='result' && <><p className="muted">{last?.falseStart ? 'Нажатие до сигнала. Время реакции не измерено.' : 'Время от сигнала до нажатия.'}</p><button className="button accent-button" onClick={next} disabled={!!error}>{active?'Следующая попытка':'Посмотреть итоги'}</button></>}</>}
  </div><div className="panel"><div className="section-label">ТЕКУЩАЯ СЕРИЯ</div><h2>Твой прогресс</h2><Stats session={lastSession}/><p className="muted">Пауза и потеря фокуса прерывают текущую попытку без фальстарта и результата.</p></div></div>}
  {phase==='summary' && shownSession && <div className="panel reaction-summary"><div className="section-label">СЕРИЯ ЗАВЕРШЕНА</div><h2>Твои результаты</h2><p className="muted">Временные показатели рассчитаны только по попыткам без фальстарта.</p><Stats session={shownSession}/><div className="reaction-summary-actions"><button className="button accent-button" onClick={()=>{setShownSession(null);setPhase('intro');}}>Новая серия</button><Link className="button secondary-button" to="/training">К тренировкам</Link></div></div>}
  <Link className="back-link" to="/training"><ArrowLeft size={15}/> К тренировкам</Link>
 </div>;
}

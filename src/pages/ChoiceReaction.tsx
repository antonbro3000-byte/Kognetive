import { RestartExercise } from '../components/RestartExercise';
import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link } from 'react-router-dom';
import { ArrowLeft, Pause } from 'lucide-react';
import { PageHead } from '../components/UI';
import { storage } from '../services/storage';
import type { ChoiceAction, ChoiceData, ChoiceOutcome, ChoiceSession, ChoiceSignal, Difficulty } from '../types';
import { choiceStats, judge, levelLabels, levelSignals, RESPONSE_LIMIT_MS, signalConfig, unlocked, nextChoice } from '../utils/choiceReaction';
import { displayMs } from '../utils/reaction';

type Phase = 'intro' | 'waiting' | 'signal' | 'result' | 'paused' | 'summary';
const levels: Difficulty[] = ['beginner','intermediate','advanced'];
const actionLabels: Record<ChoiceAction,string> = {left:'Левая',center:'Центральная',right:'Правая',extra:'Дополнительная'};
const feedback: Record<ChoiceOutcome,string> = {correct:'Верно',incorrect:'Ошибка',missed:'Сигнал пропущен',early:'Фальстарт'};
function Stats({session}:{session:ChoiceSession}) {
 const stats=choiceStats(session.attempts);
 const rows=[['Правильные ответы',`${stats.correct} / 30`],['Ошибки (с фальстартами)',String(stats.errors)],['Пропущено',String(stats.missed)],['Точность',stats.accuracy===null?'—':`${Number(stats.accuracy.toFixed(1))}%`],['Медиана правильных ответов',displayMs(stats.median)],['Основные попытки',`${stats.completed} / 30`]];
 return <div className="reaction-stats">{rows.map(([title,value])=><div key={title}><span>{title}</span><strong>{value}</strong></div>)}</div>;
}
export function ChoiceReaction() {
 const [data,setData]=useState(storage.getChoice); const dataRef=useRef(data);
 const [level,setLevel]=useState<Difficulty>('beginner'); const [phase,setPhaseState]=useState<Phase>(()=>data.active?'paused':'intro'); const phaseRef=useRef<Phase>(phase);
 const [reason,setReason]=useState('Серия восстановлена. Незавершённая попытка начнётся заново.'); const [error,setError]=useState(''); const [finished,setFinished]=useState<ChoiceSession|null>(null);
 const target=useRef<ChoiceSignal>('red'); const startTime=useRef(0); const timer=useRef<number|null>(null); const frame=useRef<number|null>(null);
 const setPhase=useCallback((value:Phase)=>{phaseRef.current=value;setPhaseState(value);},[]);
 const clear=useCallback(()=>{if(timer.current!==null)window.clearTimeout(timer.current);if(frame.current!==null)window.cancelAnimationFrame(frame.current);timer.current=null;frame.current=null;},[]);
 const save=useCallback((next:ChoiceData)=>{dataRef.current=next;setData(next);if(storage.saveChoice(next)){setError('');return true;}setError('Не удалось сохранить данные. Проверь хранилище браузера и повтори сохранение.');return false;},[]);
 const pause=useCallback((message:string)=>{if(phaseRef.current==='waiting'||phaseRef.current==='signal'){clear();setReason(message);setPhase('paused');}},[clear,setPhase]);
 useEffect(()=>{const hidden=()=>{if(document.hidden)pause('Вкладка скрыта. Текущая попытка не засчитана.');};const blur=()=>pause('Фокус потерян. Текущая попытка не засчитана.');document.addEventListener('visibilitychange',hidden);window.addEventListener('blur',blur);return()=>{clear();document.removeEventListener('visibilitychange',hidden);window.removeEventListener('blur',blur);};},[clear,pause]);
 const respond=(action:ChoiceAction|null)=>{
  const p=phaseRef.current;if(p!=='waiting'&&p!=='signal')return;
  if(document.hidden){pause('Вкладка скрыта. Текущая попытка не засчитана.');return;}
  const elapsed=p==='signal'?Math.max(0,Math.round(performance.now()-startTime.current)):null;
  const outcome=judge(target.current,action,elapsed);
  phaseRef.current='result';clear();
  const current=dataRef.current;const session=current.active;if(!session)return;
  const practice=session.practice.length<3;const attempt={id:crypto.randomUUID(),stage:practice?'practice' as const:'main' as const,number:(practice?session.practice.length:session.attempts.length)+1,signal:target.current,action:outcome==='missed'?null:action,outcome,reactionMs:outcome==='correct'||outcome==='incorrect'?elapsed:null,completedAt:new Date().toISOString()};
  const updated:ChoiceSession={...session,practice:practice?[...session.practice,attempt]:session.practice,attempts:practice?session.attempts:[...session.attempts,attempt]};
  if(updated.attempts.length===30){const complete={...updated,completedAt:new Date().toISOString()};setFinished(complete);save({active:null,sessions:[...current.sessions,complete]});}else save({...current,active:updated});
  setPhase('result');
 };
 const startAttempt=()=>{
  const session=dataRef.current.active;if(!session||error)return;
  clear();const next=nextChoice(session.difficulty);target.current=next.signal;setPhase('waiting');
  timer.current=window.setTimeout(()=>{if(phaseRef.current!=='waiting'||document.hidden)return;frame.current=window.requestAnimationFrame(()=>{if(phaseRef.current!=='waiting'||document.hidden)return;flushSync(()=>setPhase('signal'));startTime.current=performance.now();timer.current=window.setTimeout(()=>respond(null),RESPONSE_LIMIT_MS);});},next.delayMs);
 };
 const start=()=>{if(!unlocked(level,dataRef.current.sessions))return;const session:ChoiceSession={id:crypto.randomUUID(),difficulty:level,startedAt:new Date().toISOString(),completedAt:null,practice:[],attempts:[]};if(save({...dataRef.current,active:session}))startAttempt();};
 const session=data.active??finished;const last=session ? (session.attempts.length?session.attempts[session.attempts.length-1]:session.practice[session.practice.length-1]) : null;
 // Immediately after the third practice, prefer it over the empty main sequence.
 const practice=session ? session.practice.length<3 : false;
 const actions:ChoiceAction[]=session?.difficulty==='beginner'?['left','right']:session?.difficulty==='advanced'?['left','center','right','extra']:['left','center','right'];
 return <div className="content"><PageHead eyebrow="УПРАЖНЕНИЕ / РЕАКЦИЯ" title="Реакция с выбором" description="Распознай сигнал и быстро выбери правильное действие."/>
 <RestartExercise active={!!data.active} disabled={!!error} onPause={()=>pause('Пауза перед перезапуском. Незавершённая попытка не засчитана.')} onRestart={()=>{const next={...dataRef.current,active:null};if(!storage.saveChoice(next))return false;dataRef.current=next;setData(next);clear();setFinished(null);setPhase('intro');return true;}}/>
  {error&&<div className="reaction-error" role="alert">{error}<button className="small-action" onClick={()=>{if(storage.saveChoice(dataRef.current)){setError('');if(phaseRef.current==='intro'&&dataRef.current.active)setPhase('paused');}}}>Повторить сохранение</button></div>}
  {phase==='intro'&&<div className="reaction-layout"><div className="panel reaction-intro"><div className="section-label">ПРАВИЛА</div><h2>Запомни соответствия</h2><div className="choice-rules">{(levelSignals[level]).map(signal=><div key={signal}><span className={`choice-dot ${signal}`}/><strong>{signalConfig[signal].label}</strong><span>→ {signalConfig[signal].actionLabel} кнопка</span></div>)}</div><p className="muted">Сначала 3 ознакомительные попытки, затем 30 основных. Сигнал появляется через случайные 1,5–10 секунд. На ответ — 4 секунды. Раннее нажатие считается ошибкой, отсутствие ответа — пропуском. Пробные попытки не влияют на статистику.</p><fieldset className="level-select"><legend>УРОВЕНЬ СЛОЖНОСТИ</legend>{levels.map(l=>{const available=unlocked(l,data.sessions);return <label key={l} className={(level===l?'selected ':'')+(!available?'locked':'')}><input type="radio" name="choice-level" checked={level===l} disabled={!available} onChange={()=>setLevel(l)}/><span>{levelLabels[l]}<small>{levelSignals[l].length} сигнала {available?'':'· закрыт'}</small></span></label>})}</fieldset><p className="muted">Следующий уровень открывается после двух подряд завершённых серий предыдущего уровня с точностью не ниже 80% в каждой. Открытый уровень остаётся доступным.</p><button className="button accent-button" onClick={start} disabled={!!error}>Начать</button></div><div className="panel"><div className="section-label">ИСТОРИЯ</div><h2>Завершённые серии</h2>{data.sessions.length?<div className="history-list">{[...data.sessions].reverse().map(s=><div key={s.id}><span><strong>{levelLabels[s.difficulty]}</strong><small>{new Date(s.completedAt!).toLocaleString('ru-RU')} · {choiceStats(s.attempts).correct} из 30 верно</small></span><strong>{(choiceStats(s.attempts).accuracy??0).toFixed(0)}%</strong></div>)}</div>:<p className="muted">После первой серии здесь появятся твои результаты.</p>}</div></div>}
  {['waiting','signal','result','paused'].includes(phase)&&session&&<div className="reaction-layout"><div className="panel choice-play"><div className="reaction-play-head"><span className="section-label">{phase==='result' && last ? `${last.stage==='practice'?'ОЗНАКОМИТЕЛЬНАЯ':'ОСНОВНАЯ'} ${last.number} / ${last.stage==='practice'?3:30}` : `${practice?'ОЗНАКОМИТЕЛЬНАЯ':'ОСНОВНАЯ'} ${practice?session.practice.length+1:session.attempts.length+1} / ${practice?3:30}`}</span>{(phase==='waiting'||phase==='signal')&&<button className="small-action" onClick={()=>pause('Пауза. Текущая попытка начнётся заново.')}><Pause size={14}/> Пауза</button>}</div>
   {phase==='paused'?<div className="reaction-pause"><h2>Пауза</h2><p className="muted">{reason}</p><button className="button accent-button" onClick={startAttempt} disabled={!!error}>Продолжить</button></div>:<><div className={'choice-signal '+(phase==='signal'?target.current:'')} role="status" aria-live="polite">{phase==='waiting'?'Жди сигнал':phase==='signal'?signalConfig[target.current].label:feedback[last!.outcome]}</div>{phase==='result'?<div className="choice-feedback"><p>{last!.outcome==='early'?'Нажатие до сигнала.':last!.outcome==='missed'?'Время ответа истекло.':last!.outcome==='correct'?`Правильно · ${displayMs(last!.reactionMs)}`:`Неверный ответ · ${displayMs(last!.reactionMs)}`}</p>{last!.outcome!=='early'&&<p className="muted">{signalConfig[last!.signal].label} — {signalConfig[last!.signal].actionLabel} кнопка.</p>}<button className="button accent-button" disabled={!!error} onClick={()=>{if(dataRef.current.active)startAttempt();else setPhase('summary');}}>{data.active?'Следующая попытка':'Посмотреть итоги'}</button></div>:<div className={'choice-actions '+(actions.length===2?'two':'')}>{actions.map(a=><button type="button" key={a} className="choice-action" onClick={()=>respond(a)}>{actionLabels[a]}</button>)}</div>}</>}
  </div><div className="panel"><div className="section-label">ТОЛЬКО ОСНОВНЫЕ ПОПЫТКИ</div><h2>Твой прогресс</h2><Stats session={session}/><p className="muted">Время учитывается только для правильных ответов. Пропуски и ошибки снижают точность. При паузе или потере фокуса текущая попытка не засчитывается.</p></div></div>}
  {phase==='summary'&&finished&&<div className="panel reaction-summary"><div className="section-label">СЕРИЯ ЗАВЕРШЕНА</div><h2>Итоговая аналитика</h2><p className="muted">{levelLabels[finished.difficulty]} уровень · 30 основных попыток. Ознакомительные попытки не учитываются.</p><Stats session={finished}/><div className="reaction-summary-actions"><button className="button accent-button" onClick={()=>{setFinished(null);setPhase('intro');}}>Новая серия</button><Link className="button secondary-button" to="/training">К тренировкам</Link></div></div>}
  <Link className="back-link" to="/training"><ArrowLeft size={15}/> К тренировкам</Link>
 </div>;
}

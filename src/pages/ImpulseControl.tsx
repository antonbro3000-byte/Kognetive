import { RestartExercise } from '../components/RestartExercise';
import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link } from 'react-router-dom';
import { ArrowLeft, Pause } from 'lucide-react';
import { PageHead } from '../components/UI';
import { storage } from '../services/storage';
import type { ImpulseData, ImpulseLevel, ImpulseSession } from '../types';
import { randomInt } from '../utils/choiceReaction';
import { goCounts, impulseOutcome, impulseStats, makePlan } from '../utils/impulse';
import { displayMs } from '../utils/reaction';

type Phase = 'intro' | 'waiting' | 'signal' | 'feedback' | 'paused' | 'switch' | 'summary';
const messages = {hit:'Верно',omission:'Пропуск',commission:'Лишнее нажатие',inhibition:'Верно: воздержание'};
function Stats({session}:{session:ImpulseSession}) {
 const s=impulseStats(session.attempts);
 const rows=[['Правильные нажатия',String(s.hits)],['Пропущено Go',String(s.omissions)],['Нажатия на No-Go',String(s.commissions)],['Верных воздержаний',String(s.inhibited)],['Точность торможения',s.inhibitionAccuracy===null?'—':`${Number(s.inhibitionAccuracy.toFixed(1))}%`],['Среднее время Go',displayMs(s.averageMs)]];
 return <div className="reaction-stats">{rows.map(([name,value])=><div key={name}><span>{name}</span><strong>{value}</strong></div>)}</div>;
}
export function ImpulseControl() {
 const [data,setData]=useState(storage.getImpulse);const dataRef=useRef(data);
 const [level,setLevel]=useState<ImpulseLevel>(1);const [reverseMode,setReverseMode]=useState(false);
 const [phase,setPhaseState]=useState<Phase>(()=>data.active?'paused':'intro');const phaseRef=useRef<Phase>(phase);
 const [reason,setReason]=useState('Серия восстановлена. Незавершённый сигнал будет показан заново.');const [error,setError]=useState('');const errorRef=useRef(false);
 const [finished,setFinished]=useState<ImpulseSession|null>(null);
 const timer=useRef<number|null>(null);const frame=useRef<number|null>(null);const started=useRef(0);const currentGo=useRef(false);const currentColor=useRef<'green'|'red'>('green');const reversed=useRef(false);
 const setPhase=useCallback((next:Phase)=>{phaseRef.current=next;setPhaseState(next);},[]);
 const clear=useCallback(()=>{if(timer.current!==null)window.clearTimeout(timer.current);if(frame.current!==null)window.cancelAnimationFrame(frame.current);timer.current=null;frame.current=null;},[]);
 const save=useCallback((next:ImpulseData)=>{dataRef.current=next;setData(next);if(storage.saveImpulse(next)){setError('');errorRef.current=false;return true;}errorRef.current=true;setError('Не удалось сохранить данные. Проверь настройки хранилища и повтори сохранение.');return false;},[]);
 const pause=useCallback((message:string)=>{if(['waiting','signal','feedback'].includes(phaseRef.current)){clear();setReason(message);setPhase('paused');}},[clear,setPhase]);
 useEffect(()=>{const visibility=()=>{if(document.hidden)pause('Вкладка скрыта. Незавершённый сигнал не засчитан.');};const blur=()=>pause('Фокус потерян. Незавершённый сигнал не засчитан.');document.addEventListener('visibilitychange',visibility);window.addEventListener('blur',blur);return()=>{clear();document.removeEventListener('visibilitychange',visibility);window.removeEventListener('blur',blur);};},[pause,clear]);
 const next=()=>{
  const session=dataRef.current.active;if(!session||errorRef.current)return;
  if(session.reverseMode&&session.attempts.length===20&&!session.switchAcknowledged){setPhase('switch');return;}
  const inPractice=session.practice.length<5;const go=inPractice?session.practicePlan[session.practice.length]:session.mainPlan[session.attempts.length];
  if(go===undefined)return;
  currentGo.current=go;reversed.current=session.reverseMode&&session.switchAcknowledged&&!inPractice;currentColor.current=(go!==reversed.current)?'green':'red';
  clear();setPhase('waiting');const delay=session.level===4?250+randomInt(351):500+randomInt(701);
  timer.current=window.setTimeout(()=>{if(phaseRef.current!=='waiting'||document.hidden)return;frame.current=window.requestAnimationFrame(()=>{if(phaseRef.current!=='waiting'||document.hidden)return;flushSync(()=>setPhase('signal'));started.current=performance.now();timer.current=window.setTimeout(()=>resolve(false),session.level===4?800:1200);});},delay);
 };
 const resolve=(pressed:boolean)=>{
  if(phaseRef.current!=='signal')return;
  if(document.hidden){pause('Вкладка скрыта. Незавершённый сигнал не засчитан.');return;}
  const s=dataRef.current.active;if(!s)return;const duration=s.level===4?800:1200;const raw=Math.max(0,performance.now()-started.current);
  if(!pressed&&raw<duration){timer.current=window.setTimeout(()=>resolve(false),Math.ceil(duration-raw));return;}
  // A click after the response window is a timeout, not a late response.
  const accepted=pressed&&raw<duration;phaseRef.current='feedback';clear();
  const practice=s.practice.length<5;const trial={id:crypto.randomUUID(),stage:practice?'practice' as const:'main' as const,number:(practice?s.practice.length:s.attempts.length)+1,color:currentColor.current,go:currentGo.current,outcome:impulseOutcome(currentGo.current,accepted),reactionMs:accepted?Math.round(raw):null,completedAt:new Date().toISOString(),reversed:reversed.current};
  const updated:ImpulseSession={...s,practice:practice?[...s.practice,trial]:s.practice,attempts:practice?s.attempts:[...s.attempts,trial]};
  let ok:boolean;
  if(updated.attempts.length===40){const complete={...updated,completedAt:new Date().toISOString()};setFinished(complete);ok=save({active:null,sessions:[...dataRef.current.sessions,complete]});}else ok=save({...dataRef.current,active:updated});
  setPhase('feedback');
  if(!ok){setReason('Попытка ожидает сохранения.');setPhase('paused');return;}
  timer.current=window.setTimeout(()=>{if(phaseRef.current!=='feedback')return;if(dataRef.current.active)next();else setPhase('summary');},450);
 };
 const start=()=>{
  const count=goCounts[level];const s:ImpulseSession={id:crypto.randomUUID(),level,reverseMode,switchAcknowledged:false,startedAt:new Date().toISOString(),completedAt:null,practicePlan:makePlan(5,Math.round(count/40*5)),mainPlan:makePlan(40,count),practice:[],attempts:[]};
  if(save({...dataRef.current,active:s}))next();else {setReason('Серия ожидает сохранения.');setPhase('paused');}
 };
 const session=data.active??finished; const last=session?(session.attempts.length?session.attempts[session.attempts.length-1]:session.practice[session.practice.length-1]):null;
 const inPractice=session?session.practice.length<5:false;
 const activeRule=session?.reverseMode&&session.switchAcknowledged ? 'Красный — нажми · зелёный — не нажимай' : 'Зелёный — нажми · красный — не нажимай';
 return <div className="content"><PageHead eyebrow="УПРАЖНЕНИЕ / КОНТРОЛЬ ВНИМАНИЯ" title="Контроль импульсов" description="Реагируй на нужный сигнал и сдерживай автоматический ответ."/>
 <RestartExercise active={!!data.active} disabled={!!error} onPause={()=>pause('Пауза перед перезапуском. Незавершённый сигнал не засчитан.')} onRestart={()=>{const next={...dataRef.current,active:null};if(!storage.saveImpulse(next))return false;dataRef.current=next;setData(next);clear();setFinished(null);setPhase('intro');return true;}}/>
 {error&&<div className="reaction-error" role="alert">{error}<button className="small-action" onClick={()=>{if(storage.saveImpulse(dataRef.current)){setError('');errorRef.current=false;if(!dataRef.current.active)setPhase('summary');}}}>Повторить сохранение</button></div>}
 {phase==='intro'&&<div className="reaction-layout"><div className="panel reaction-intro"><div className="section-label">GO / NO-GO</div><h2>Реагируй или воздержись</h2><div className="choice-rules"><div><span className="choice-dot green"/><strong>Зелёный</strong><span>→ нажми</span></div><div><span className="choice-dot red"/><strong>Красный</strong><span>→ не нажимай</span></div></div><p className="muted">5 пробных сигналов, затем 40 основных. Сигналы сменяются автоматически. На уровнях 1–3 сигнал виден 1,2 секунды, на уровне 4 — 0,8 секунды. Правильное воздержание — успешный ответ. Нажатия между сигналами не учитываются.</p><fieldset className="level-select"><legend>УРОВЕНЬ</legend>{([1,2,3,4] as ImpulseLevel[]).map(l=><label key={l} className={l===level?'selected':''}><input type="radio" name="impulse-level" checked={l===level} onChange={()=>setLevel(l)}/><span>Уровень {l}<small>{goCounts[l]/40*100}% Go{l===4?' · быстрее':''}</small></span></label>)}</fieldset><label className="impulse-switch-option"><input type="checkbox" checked={reverseMode} onChange={e=>setReverseMode(e.target.checked)}/> Продвинутый режим: сменить правило после 20 основных сигналов</label><p className="muted">О смене правила сообщим отдельно. Пробные попытки не влияют на итог.</p><button className="button accent-button" onClick={start} disabled={!!error}>Начать</button></div><div className="panel"><div className="section-label">ИСТОРИЯ</div><h2>Завершённые серии</h2>{data.sessions.length?<div className="history-list">{[...data.sessions].reverse().map(s=><div key={s.id}><span><strong>Уровень {s.level}{s.reverseMode?' · смена правила':''}</strong><small>{new Date(s.completedAt!).toLocaleString('ru-RU')} · воздержаний: {impulseStats(s.attempts).inhibited} / {impulseStats(s.attempts).noGo}</small></span><strong>{impulseStats(s.attempts).inhibitionAccuracy===null?'—':`${Math.round(impulseStats(s.attempts).inhibitionAccuracy!)}%`}</strong></div>)}</div>:<p className="muted">Результаты появятся после завершения серии.</p>}</div></div>}
 {['waiting','signal','feedback','paused','switch'].includes(phase)&&session&&<div className="reaction-layout"><div className="panel impulse-play"><div className="reaction-play-head"><span className="section-label">{phase==='feedback'&&last?`${last.stage==='practice'?'ПРОБНЫЙ':'ОСНОВНОЙ'} СИГНАЛ ${last.number} / ${last.stage==='practice'?5:40}`:`${inPractice?'ПРОБНЫЙ':'ОСНОВНОЙ'} СИГНАЛ ${inPractice?Math.min(session.practice.length+1,5):Math.min(session.attempts.length+1,40)} / ${inPractice?5:40}`}</span>{['waiting','signal','feedback'].includes(phase)&&<button className="small-action" onClick={()=>pause('Пауза. Незавершённый сигнал будет показан заново.')}><Pause size={14}/> Пауза</button>}</div>
 {phase==='paused'?<div className="reaction-pause"><h2>Пауза</h2><p className="muted">{reason}</p><button className="button accent-button" disabled={!!error} onClick={()=>{if(dataRef.current.active)next();else setPhase('summary');}}>Продолжить</button></div>:phase==='switch'?<div className="reaction-pause impulse-notice"><div className="section-label">ВНИМАНИЕ · НОВОЕ ПРАВИЛО</div><h2>Правило изменилось</h2><p>Теперь нажимай на <strong>красный</strong> круг. На <strong>зелёный</strong> не нажимай.</p><button className="button accent-button" disabled={!!error} onClick={()=>{const d=dataRef.current;if(!d.active)return;if(save({...d,active:{...d.active,switchAcknowledged:true}}))next();else {setReason('Новое правило ожидает сохранения.');setPhase('paused');}}}>Понятно, продолжить</button></div>:<><p className="impulse-rule">{activeRule}</p><div className="impulse-stage"><div className={'impulse-circle '+(phase==='signal'?currentColor.current:'')} role="img" aria-label={phase==='signal'?(currentColor.current==='green'?'Зелёный круг':'Красный круг'):'Ожидание сигнала'}>{phase==='signal'?(currentColor.current==='green'?'ЗЕЛЁНЫЙ':'КРАСНЫЙ'):phase==='feedback'&&last?messages[last.outcome]:'+'}</div></div><button className="button accent-button impulse-button" disabled={phase!=='signal'} onClick={()=>resolve(true)}>Нажать</button><p className="muted">{phase==='feedback'&&last?(last.outcome==='hit'?`Время реакции: ${displayMs(last.reactionMs)}`:messages[last.outcome]):'Нажимай только на разрешённый сигнал.'}</p></>}
 </div><div className="panel"><div className="section-label">ТОЛЬКО ОСНОВНЫЕ СИГНАЛЫ</div><h2>Твой прогресс</h2><Stats session={session}/><p className="muted">Точность торможения: верные воздержания, делённые на все завершённые No-Go сигналы. Среднее время рассчитано только по правильным нажатиям Go.</p></div></div>}
 {phase==='summary'&&finished&&<div className="panel reaction-summary"><div className="section-label">СЕРИЯ ЗАВЕРШЕНА</div><h2>Итоговая аналитика</h2><p className="muted">Уровень {finished.level} · 40 основных сигналов. Пробные сигналы не учитываются.</p><Stats session={finished}/><div className="reaction-summary-actions"><button className="button accent-button" onClick={()=>{setFinished(null);setPhase('intro');}}>Новая серия</button><Link className="button secondary-button" to="/training">К тренировкам</Link></div></div>}
 <Link className="back-link" to="/training"><ArrowLeft size={15}/> К тренировкам</Link></div>;
}

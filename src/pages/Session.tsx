import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, Pause, Play } from 'lucide-react';
import { PageHead, SectionTitle } from '../components/UI';
import { blocks } from '../data/program';
import { useProgram } from '../hooks/useProgram';
import { elapsedSeconds, formatTime } from '../utils/program';
export function Session() {
 const {program,update,error}=useProgram(); const navigate=useNavigate(); const [now,setNow]=useState(Date.now());
 useEffect(()=>{const id=window.setInterval(()=>setNow(Date.now()),250); return ()=>clearInterval(id);},[]);
 const active=program.active;
 if(!active) return <div className="content"><PageHead eyebrow="ТАЙМЕР" title="Нет активного занятия" description="Выбери занятие в программе или начни свободную сессию."/><Link className="back-link" to="/program"><ArrowLeft size={16}/> К программе</Link></div>;
 const elapsed=elapsedSeconds(active,now); const remaining=Math.max(0,1800-elapsed); let total=0; const current=blocks.findIndex(b=>{total+=b.minutes*60; return elapsed<total;});
 const pause=()=>update(s=>s.active ? {...s,active:{...s.active,elapsedSeconds:elapsedSeconds(s.active),runningSince:null}}:s);
 const resume=()=>update(s=>s.active ? {...s,active:{...s.active,runningSince:Date.now()}}:s);
 const finish=()=>{if(update(s=>{if(!s.active)return s; const a=s.active; const already=a.planId && s.sessions.some(x=>x.planId===a.planId); return {...s,active:null,sessions:already?s.sessions:[...s.sessions,{id:crypto.randomUUID(),planId:a.planId,title:a.title,completedAt:new Date().toISOString(),elapsedSeconds:elapsedSeconds(a),source:'timer'}]};})) navigate('/program');};
 return <div className="content"><PageHead eyebrow="ТРЕНИРОВОЧНАЯ СЕССИЯ" title={active.title} description="Работай в своём темпе. Таймер можно поставить на паузу."/>{error && <p className="error-message" role="alert">{error}</p>}<div className="session-layout"><div className="panel timer-panel"><div className="section-label">{remaining?'ОСТАЛОСЬ':'ВРЕМЯ ЗАНЯТИЯ ИСТЕКЛО'}</div><div className="timer-display" aria-label={`Осталось ${formatTime(remaining)}`}>{formatTime(remaining)}</div><p className="muted">{current<0 ? 'Ты можешь продолжить или завершить занятие.' : `Сейчас: ${blocks[current].title}`}</p><div className="timer-actions">{active.runningSince===null?<button className="button accent-button" onClick={resume}><Play size={16}/> Продолжить</button>:<button className="button accent-button" onClick={pause}><Pause size={16}/> Пауза</button>}<button className="button secondary-button" onClick={finish}><Check size={16}/> Завершить занятие</button></div><p className="muted">Завершение сохранит занятие в историю{active.planId?' и отметит его выполненным в программе':''}, даже если 30 минут ещё не прошли.</p></div><div className="panel session-blocks"><SectionTitle label="ПЛАН ЗАНЯТИЯ" title="Этапы"/>{blocks.map((b,i)=><div className={'session-block '+(i===current?'current':'')} key={b.title}><span>{String(i+1).padStart(2,'0')}</span><strong>{b.title}</strong><small>{b.minutes} мин</small></div>)}<p className="muted">Таймер не запускает упражнения автоматически. Выбирай задания самостоятельно.</p><Link className="text-link" to="/training">Каталог упражнений →</Link></div></div></div>;
}

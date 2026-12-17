import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { PageHead } from '../components/UI';
import { exercises } from '../exercises';
import { storage } from '../services/storage';
type State = 'ready'|'waiting'|'signal'|'early'|'result';
export function Reaction() {
 const exercise=exercises[0]; const [state,setState]=useState<State>('ready'); const [result,setResult]=useState<number|null>(null); const [error,setError]=useState(''); const [history,setHistory]=useState(exercise.getHistory); const timeout=useRef<number>(); const started=useRef(0);
 useEffect(()=>()=>window.clearTimeout(timeout.current),[]);
 const start=()=>{setError('');setState('waiting'); timeout.current=window.setTimeout(()=>{started.current=performance.now();setState('signal');},2000+Math.random()*3000);};
 const click=()=>{if(state==='waiting'){window.clearTimeout(timeout.current);setState('early');} else if(state==='signal'){const ms=Math.round(performance.now()-started.current); setResult(ms);setState('result'); if(storage.saveResult({id:crypto.randomUUID(),exerciseId:exercise.id,completedAt:new Date().toISOString(),score:ms,durationSeconds:ms/1000,difficulty:'beginner'})) setHistory(exercise.getHistory()); else setError('Результат не удалось сохранить в браузере.');}};
 return <div className="content"><PageHead eyebrow="ОТДЕЛЬНОЕ УПРАЖНЕНИЕ" title={exercise.title} description={exercise.description}/><div className="reaction-layout"><div className="panel"><div className="section-label">ОДНА ПОПЫТКА</div><h2>Дождись сигнала</h2><p className="muted">{exercise.instructions.join(' ')}</p><button className={'reaction-area '+state} onClick={click} disabled={state!=='waiting'&&state!=='signal'}>{state==='waiting'?'Жди сигнал…':state==='signal'?'НАЖМИ СЕЙЧАС':state==='early'?'Слишком рано':state==='result'?`${result} мс`:'Готов к попытке?'}</button>{error && <p className="error-message" role="alert">{error}</p>}{state!=='waiting'&&state!=='signal'&&<button className="button accent-button" onClick={start}>{state==='ready'?'Начать попытку':'Попробовать ещё раз'}</button>}<p className="muted">Измеряется время от сигнала до нажатия. Результат зависит в том числе от устройства и браузера.</p></div><div className="panel"><div className="section-label">ИСТОРИЯ ПОПЫТОК</div><h2>Твои результаты</h2>{history.length ? <div className="history-list">{[...history].reverse().map(r=><div key={r.id}><span>{new Date(r.completedAt).toLocaleString('ru-RU')}</span><strong>{r.score} мс</strong></div>)}</div>:<p className="muted">Здесь появятся результаты твоих попыток.</p>}</div></div><Link className="back-link" to="/training"><ArrowLeft size={15}/> К тренировкам</Link></div>;
}

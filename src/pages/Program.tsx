import { useState } from 'react';
import { ArrowRight, CalendarDays, Check, ChevronLeft, ChevronRight, Clock3 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PageHead, SectionTitle } from '../components/UI';
import { blocks, days, phases } from '../data/program';
import { useProgram } from '../hooks/useProgram';
import { addDays, currentWeek, formatDate, localDate, monday } from '../utils/program';

export function Program() {
  const {program, update, error} = useProgram();
  const actualWeek = program.startDate ? currentWeek(program.startDate) : 0;
  const [week, setWeek] = useState(() => Math.min(8, Math.max(1, actualWeek)));
  const [start, setStart] = useState(monday());
  const [moving, setMoving] = useState<string | null>(null);
  const [moveDate, setMoveDate] = useState('');
  const navigate = useNavigate();
  const completed = new Set(program.sessions.filter(s => s.planId).map(s => s.planId));
  const count = completed.size;
  const startSession = (id: string, title: string) => {
    if (program.active) { navigate('/session'); return; }
    if (update(s => ({...s, active: {planId:id,title,elapsedSeconds:0,runningSince:Date.now()}}))) navigate('/session');
  };
  const mark = (id: string, title: string) => update(s => ({...s, sessions: [...s.sessions, {id:crypto.randomUUID(), planId:id,title,completedAt:new Date().toISOString(),elapsedSeconds:0,source:'manual'}]}));
  return <div className="content"><PageHead eyebrow="СИСТЕМНЫЙ ПОДХОД" title="Программа развития" description="Восемь недель для последовательной работы над мышлением."/>
    <div className="wide-panel"><div className="wide-copy"><span className="pill"><span/> 8 НЕДЕЛЬ · 30 МИНУТ В ДЕНЬ</span><h2>Твой путь к более<br/><em>сильному мышлению.</em></h2><p>Шесть тренировочных дней и день восстановления. Пропущенные занятия можно перенести — без штрафов и потери прогресса.</p></div><CalendarDays size={80}/></div>
    {error && <p className="error-message" role="alert">{error}</p>}
    {!program.startDate ? <div className="panel start-program"><SectionTitle label="НАЧАЛО ПУТИ" title="Начни в удобный понедельник"/><p className="muted">Выбери дату начала программы. Все 8 недель появятся в календаре.</p><label>Дата начала <input type="date" value={start} onChange={e=>setStart(e.target.value)}/></label><button className="button accent-button" disabled={!start || monday(start)!==start} onClick={()=>update(s=>({...s,startDate:start}))}>Начать программу <ArrowRight size={16}/></button>{start && monday(start)!==start && <p className="muted">Выбери понедельник, чтобы дни недели совпадали с расписанием.</p>}</div> : <>
      <div className="program-summary panel"><div><div className="section-label">ТЕКУЩАЯ НЕДЕЛЯ</div><strong>{actualWeek < 1 ? 'Ещё не началась' : actualWeek > 8 ? '8 недель позади' : `${actualWeek} / 8`}</strong><p className="muted">Начало: {formatDate(program.startDate)}</p></div><div className="summary-progress"><div className="section-label">ВЫПОЛНЕНО ЗАНЯТИЙ</div><strong>{count} / 48</strong><div className="progress-line"><span style={{width:`${Math.min(100,count/48*100)}%`}}/></div><p className="muted">{Math.round(count/48*100)}% программы · только отмеченные занятия</p></div></div>
      <div className="calendar-head"><SectionTitle label="КАЛЕНДАРЬ ЗАНЯТИЙ" title={`Неделя ${week} из 8`}/><div className="week-controls"><button aria-label="Предыдущая неделя" disabled={week===1} onClick={()=>setWeek(week-1)}><ChevronLeft size={18}/></button><button aria-label="Следующая неделя" disabled={week===8} onClick={()=>setWeek(week+1)}><ChevronRight size={18}/></button></div></div><p className="phase-label">ФОКУС НЕДЕЛЬ {Math.ceil(week/2)*2-1}–{Math.ceil(week/2)*2}: <span>{phases[Math.floor((week-1)/2)]}</span></p>
      <div className="schedule">{days.map((day, i) => { const id=`${week}-${i}`; const original=addDays(program.startDate!, (week-1)*7+i); const date=program.moved[id] || original; const done=completed.has(id); const rest=i===6; const isMoving=moving===id; return <div className={'schedule-row '+(done?'done':'')} key={id}><div className="schedule-date"><span>{day.day}</span><strong>{formatDate(date)}</strong>{date!==original && <small>Перенесено с {formatDate(original)}</small>}</div><div className="schedule-focus"><h3>{day.focus}</h3><p>{rest?'День восстановления':done?'Выполнено':date<localDate()?'Можно перенести на удобную дату':'30 минут · 5 этапов'}</p></div>{!rest && <div className="schedule-actions">{done ? <span className="done-label"><Check size={15}/> Выполнено</span> : <><button className="small-action accent" onClick={()=>startSession(id,day.focus)}>{program.active?'К таймеру':'Начать'}</button><button className="small-action" onClick={()=>mark(id,day.focus)}>Отметить</button><button className="small-action" onClick={()=>{setMoving(isMoving?null:id);setMoveDate(date);}}>Перенести</button></>}</div>}{isMoving && !done && <div className="move-form"><label>Новая дата <input type="date" value={moveDate} onChange={e=>setMoveDate(e.target.value)}/></label><button className="small-action accent" disabled={!moveDate} onClick={()=>{if(update(s=>({...s,moved:{...s.moved,[id]:moveDate}}))) setMoving(null);}}>Сохранить</button><button className="small-action" onClick={()=>setMoving(null)}>Отмена</button></div>}</div>})}</div>
    </>}
    <section className="program-blocks"><SectionTitle label="СТРУКТУРА ЗАНЯТИЯ" title="30 минут для себя"/><div className="blocks-grid">{blocks.map(b=><div className="panel block-card" key={b.title}><Clock3 size={17}/><strong>{b.minutes} мин</strong><span>{b.title}</span></div>)}</div><p className="muted">Таймер обозначает этапы занятия. Упражнения для большинства этапов ещё разрабатываются — используй подходящие задания самостоятельно.</p></section>
    <section className="program-blocks"><SectionTitle label="ПРОГРЕССИЯ" title="От точности к комплексным сценариям"/><div className="phase-grid">{phases.map((p,i)=><div className="panel" key={p}><div className="section-label">НЕДЕЛИ {i*2+1}–{i*2+2}</div><h3>{p}</h3></div>)}</div></section>
    {program.sessions.length>0 && <section className="program-blocks"><SectionTitle label="ИСТОРИЯ" title="Завершённые занятия"/><div className="panel history-list">{[...program.sessions].reverse().map(s=><div key={s.id}><span><strong>{s.title}</strong><small>{new Date(s.completedAt).toLocaleString('ru-RU')} · {s.source==='manual'?'отмечено вручную':`таймер: ${Math.floor(s.elapsedSeconds/60)} мин ${s.elapsedSeconds%60} сек`}</small></span><Check size={16}/></div>)}</div></section>}
  </div>;
}

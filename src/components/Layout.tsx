import { Activity, ArrowUpRight, BarChart3, CalendarDays, Calculator, ChevronRight, CircleHelp, Dumbbell, LayoutDashboard, Menu, UserRound, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { storage } from '../services/storage';
const links = [
  { to: '/', label: 'Главная', icon: LayoutDashboard },
  { to: '/training', label: 'Тренировки', icon: Dumbbell },
  { to: '/program', label: 'Программа', icon: CalendarDays },
  { to: '/stats', label: 'Статистика', icon: BarChart3 },
  { to: '/profile', label: 'Профиль', icon: UserRound },
];
export function Layout() { const [open, setOpen] = useState(false); const {pathname}=useLocation(); const storageProblem=storage.hasStorageProblem(); const showBottom=!pathname.startsWith('/training/') && pathname!=='/session'; useEffect(()=>{if(!open)return;const close=(event:KeyboardEvent)=>{if(event.key==='Escape')setOpen(false);};window.addEventListener('keydown',close);return ()=>window.removeEventListener('keydown',close);},[open]); return <div className="app-shell">
  <div className="mobile-bar"><NavLink className="brand" to="/"><span className="brand-icon"><Activity size={21}/></span><span>MIND<span className="brand-sub">PERFORMANCE</span></span></NavLink><button className="menu-button" aria-label={open ? 'Закрыть меню' : 'Открыть меню'} aria-expanded={open} aria-controls="main-navigation" onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button></div>
  {open && <button className="backdrop" aria-label="Закрыть меню" onClick={() => setOpen(false)}/>}
  <aside id="main-navigation" className={'sidebar ' + (open ? 'open' : '')}><NavLink className="brand desktop-brand" to="/" onClick={() => setOpen(false)}><span className="brand-icon"><Activity size={21}/></span><span>MIND<span className="brand-sub">PERFORMANCE</span></span></NavLink>
    <div className="nav-caption">ПЛАТФОРМА</div><nav>{links.map(({to,label,icon: Icon}) => <NavLink end={to === '/' || to === '/stats'} key={to} to={to} onClick={() => setOpen(false)} className={({isActive}) => 'nav-link ' + (isActive ? 'active' : '')}><Icon size={18}/><span>{label}</span>{to === '/' && <ChevronRight className="nav-chevron" size={15}/>}</NavLink>)}</nav>
    <NavLink to="/stats/arithmetic" onClick={() => setOpen(false)} className={({isActive}) => 'nav-link stats-sub-link '+(isActive?'active':'')}><Calculator size={17}/><span>Статистика счёта</span></NavLink>
    <div className="sidebar-bottom"><div className="side-note"><div className="side-note-icon"><Activity size={18}/></div><div className="side-note-title">Сильный разум —<br/>твой актив.</div><p>Тренируй мышление.<br/>Раскрывай потенциал.</p><ArrowUpRight className="side-arrow" size={17}/></div><div className="side-footer"><CircleHelp size={15}/> ПРОСТРАНСТВО РАЗВИТИЯ</div></div>
  </aside><main className={'main '+(showBottom?'has-mobile-nav':'')}>{storageProblem&&<div className="storage-warning" role="alert">Не удалось прочитать сохранённые данные. Чтобы не перезаписать историю, приложение блокирует запись в повреждённое хранилище. Не очищай данные браузера; сохрани резервную копию и проверь доступ к LocalStorage.</div>}<Outlet/></main>{showBottom&&<nav className="mobile-tabs" aria-label="Основная навигация">{links.slice(0,4).map(({to,label,icon:Icon})=><NavLink key={to} to={to} end={to==='/'} className={({isActive})=>'mobile-tab '+(isActive?'active':'')}><Icon size={20}/><span>{label}</span></NavLink>)}</nav>}</div> }

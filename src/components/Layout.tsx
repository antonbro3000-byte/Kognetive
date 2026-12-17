import { Activity, ArrowUpRight, BarChart3, CalendarDays, ChevronRight, CircleHelp, ClipboardCheck, Dumbbell, LayoutDashboard, Menu, UserRound, X } from 'lucide-react';
import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
const links = [
  { to: '/', label: 'Главная', icon: LayoutDashboard },
  { to: '/training', label: 'Тренировки', icon: Dumbbell },
  { to: '/program', label: 'Программа', icon: CalendarDays },
  { to: '/stats', label: 'Статистика', icon: BarChart3 },
  { to: '/testing', label: 'Тестирование', icon: ClipboardCheck },
  { to: '/profile', label: 'Профиль', icon: UserRound },
];
export function Layout() { const [open, setOpen] = useState(false); return <div className="app-shell">
  <div className="mobile-bar"><NavLink className="brand" to="/"><span className="brand-icon"><Activity size={21}/></span><span>MIND<span className="brand-sub">PERFORMANCE</span></span></NavLink><button className="menu-button" aria-label={open ? 'Закрыть меню' : 'Открыть меню'} onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button></div>
  {open && <button className="backdrop" aria-label="Закрыть меню" onClick={() => setOpen(false)}/>}
  <aside className={'sidebar ' + (open ? 'open' : '')}><NavLink className="brand desktop-brand" to="/" onClick={() => setOpen(false)}><span className="brand-icon"><Activity size={21}/></span><span>MIND<span className="brand-sub">PERFORMANCE</span></span></NavLink>
    <div className="nav-caption">ПЛАТФОРМА</div><nav>{links.map(({to,label,icon: Icon}) => <NavLink end={to === '/'} key={to} to={to} onClick={() => setOpen(false)} className={({isActive}) => 'nav-link ' + (isActive ? 'active' : '')}><Icon size={18}/><span>{label}</span>{to === '/' && <ChevronRight className="nav-chevron" size={15}/>}</NavLink>)}</nav>
    <div className="sidebar-bottom"><div className="side-note"><div className="side-note-icon"><Activity size={18}/></div><div className="side-note-title">Сильный разум —<br/>твой актив.</div><p>Тренируй мышление.<br/>Раскрывай потенциал.</p><ArrowUpRight className="side-arrow" size={17}/></div><div className="side-footer"><CircleHelp size={15}/> ПРОСТРАНСТВО РАЗВИТИЯ</div></div>
  </aside><main className="main"><Outlet/></main></div> }

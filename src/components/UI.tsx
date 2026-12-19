import type { ReactNode } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
export function PageHead({eyebrow,title,description}: {eyebrow:string;title:string;description:string}) { return <header className="page-head"><div><div className="eyebrow"><span/> {eyebrow}</div><h1>{title}</h1><p>{description}</p></div><div className="head-tag"><span/> ТВОЯ СИСТЕМА РАЗВИТИЯ</div></header>; }
export function SectionTitle({label,title,action,to}: {label:string;title:string;action?:string;to?:string}) { return <div className="section-title"><div><div className="section-label">{label}</div><h2>{title}</h2></div>{action && to && <Link className="text-link" to={to}>{action} <ArrowUpRight size={15}/></Link>}</div>; }
export function EmptyState({icon, title, text, children}: {icon:ReactNode;title:string;text:string;children?:ReactNode}) {return <div className="empty-state"><div className="empty-icon">{icon}</div><h3>{title}</h3><p>{text}</p>{children}</div>}

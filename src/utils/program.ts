export function localDate(date = new Date()) { return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`; }
export function addDays(value: string, amount: number) { const [y,m,d] = value.split('-').map(Number); return localDate(new Date(y,m-1,d+amount,12)); }
export function monday(value = localDate()) { const [y,m,d] = value.split('-').map(Number); const day = new Date(y,m-1,d,12).getDay(); return addDays(value, -(day+6)%7); }
export function formatDate(value: string) { const [y,m,d] = value.split('-').map(Number); return new Date(y,m-1,d,12).toLocaleDateString('ru-RU', {day:'numeric',month:'long',year:'numeric'}); }
export function currentWeek(start: string, today = localDate()) { const [y,m,d] = start.split('-').map(Number); const [ty,tm,td] = today.split('-').map(Number); const diff = (Date.UTC(ty,tm-1,td)-Date.UTC(y,m-1,d))/86400000; return Math.floor(diff/7)+1; }
export function elapsedSeconds(active: {elapsedSeconds:number;runningSince:number|null}, now = Date.now()) { return active.elapsedSeconds + (active.runningSince === null ? 0 : Math.max(0, Math.floor((now-active.runningSince)/1000))); }
export function formatTime(seconds: number) { const s = Math.max(0,Math.floor(seconds)); return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`; }

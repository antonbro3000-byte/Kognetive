export type ArithmeticLevel = 'beginner'|'intermediate'|'advanced';
export interface ArithmeticTask {a:number;b:number;op:'+'|'-'|'×'|'÷';answer:number;remainder:number|null}
export interface ArithmeticSession {id:string;level:ArithmeticLevel;startedAt:string;completedAt:string|null;tasks:ArithmeticTask[];answers:{value:string;remainder:string}[];elapsedMs:number|null}
export interface ArithmeticData {active:ArithmeticSession|null;sessions:ArithmeticSession[]}
export const arithmeticCounts:Record<ArithmeticLevel,number>={beginner:50,intermediate:70,advanced:100};
export const arithmeticLabels:Record<ArithmeticLevel,string>={beginner:'Начинающий',intermediate:'Продвинутый',advanced:'Умный'};
export const arithmeticKey=(t:ArithmeticTask)=>`${t.a}${t.op}${t.b}`;
export function generateArithmetic(level:ArithmeticLevel,random:()=>number=Math.random,seen:Set<string>=new Set()):ArithmeticTask[]{
 const pool:ArithmeticTask[]=[];
 for(let a=0;a<=9;a++)for(let b=0;b<=9;b++){pool.push({a,b,op:'+',answer:a+b,remainder:null});pool.push({a,b,op:'×',answer:a*b,remainder:null});}
 for(let a=0;a<=18;a++)for(let b=0;b<=9&&b<=a;b++)pool.push({a,b,op:'-',answer:a-b,remainder:null});
 for(let a=2;a<=19;a++)for(let b=1;b<=9;b++)if(a>=b)pool.push({a,b,op:'÷',answer:Math.floor(a/b),remainder:a%b||null});
 // Balance operations and include division with remainder, as on the reference sheets.
 const count=arithmeticCounts[level], groups=(['+','-','×','÷'] as const).map(op=>pool.filter(t=>t.op===op));
 for(const group of groups){for(let i=group.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[group[i],group[j]]=[group[j],group[i]];}group.sort((a,b)=>Number(seen.has(arithmeticKey(a)))-Number(seen.has(arithmeticKey(b))));}
 const division=groups[3];const rem=division.findIndex(t=>t.remainder!==null&&!seen.has(arithmeticKey(t))); if(rem>0)[division[0],division[rem]]=[division[rem],division[0]];
 const result:ArithmeticTask[]=[];for(let i=0;i<count;i++)result.push(groups[i%4][Math.floor(i/4)]);
 for(let i=result.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}return result;
}
export function isArithmeticCorrect(task:ArithmeticTask,answer:{value:string;remainder:string}){return answer.value.trim()!==''&&Number(answer.value)===task.answer&&(task.remainder===null||answer.remainder.trim()!==''&&Number(answer.remainder)===task.remainder);}
export function arithmeticFilled(task:ArithmeticTask,answer:{value:string;remainder:string}){return /^\d+$/.test(answer.value.trim())&&(task.remainder===null||/^\d+$/.test(answer.remainder.trim()));}
export function arithmeticTime(ms:number){const seconds=Math.floor(Math.max(0,ms)/1000);return `${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;}

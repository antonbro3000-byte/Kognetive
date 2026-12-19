export type ArithmeticLevel = 'beginner'|'intermediate'|'advanced'|'hard';
export interface ArithmeticTask {a:number;b:number;op:'+'|'-'|'×'|'÷';c?:number;op2?:'+'|'-';answer:number;remainder:number|null}
export interface ArithmeticSession {id:string;level:ArithmeticLevel;startedAt:string;completedAt:string|null;format?:'three-term-v1';tasks:ArithmeticTask[];answers:{value:string;remainder:string}[];elapsedMs:number|null}
// Issued batches include abandoned series; older data is migrated from completed sessions on first start.
export interface ArithmeticData {active:ArithmeticSession|null;sessions:ArithmeticSession[];issued?:string[][]}
export const arithmeticCounts:Record<ArithmeticLevel,number>={beginner:50,intermediate:70,advanced:100,hard:30};
export const arithmeticLabels:Record<ArithmeticLevel,string>={beginner:'Начинающий',intermediate:'Продвинутый',advanced:'Умный',hard:'Хард'};
// Equivalent operand permutations count as the same problem.
export function arithmeticKey(t:ArithmeticTask):string {
 if(t.c!==undefined&&t.op2){
  if(t.op==='+'&&t.op2==='+')return [t.a,t.b,t.c].sort((a,b)=>a-b).join('+');
  if(t.op==='-'&&t.op2==='-')return `${t.a}-${Math.min(t.b,t.c)}-${Math.max(t.b,t.c)}`;
  const first=t.op==='×'?`${Math.min(t.a,t.b)}×${Math.max(t.a,t.b)}`:`${t.a}${t.op}${t.b}`;
  return `(${first})${t.op2}${t.c}`;
 }
 return t.op==='+'||t.op==='×'?`${Math.min(t.a,t.b)}${t.op}${Math.max(t.a,t.b)}`:`${t.a}${t.op}${t.b}`;
}
export function arithmeticText(t:ArithmeticTask):string {
 const first=`${t.a} ${t.op} ${t.b}`;
 return t.c!==undefined&&t.op2?`${t.op==='×'||t.op==='÷'?`(${first})`:first} ${t.op2} ${t.c}`:first;
}
export function arithmeticHistory(data:ArithmeticData):string[][] {
 return data.issued??data.sessions.map(session=>session.tasks.map(arithmeticKey));
}
type Usage = Map<string,{count:number;last:number}>;
function hardPools():Record<ArithmeticTask['op'],ArithmeticTask[]> {
 const pools:Record<ArithmeticTask['op'],ArithmeticTask[]>={'+':[],'-':[],'×':[],'÷':[]};
 for(let a=1;a<=19;a++)for(let b=a;b<=19;b++)for(let c=b;c<=19;c++)pools['+'].push({a,b,c,op:'+',op2:'+',answer:a+b+c,remainder:null});
 for(let a=2;a<=38;a++)for(let b=1;b<=19;b++)for(let c=b;c<=19;c++)if(a>=b+c)pools['-'].push({a,b,c,op:'-',op2:'-',answer:a-b-c,remainder:null});
 for(let a=2;a<=12;a++)for(let b=a;b<=12;b++)for(let c=1;c<=19;c++)pools['×'].push({a,b,c,op:'×',op2:'+',answer:a*b+c,remainder:null});
 for(let b=2;b<=9;b++)for(let q=1;q<=12;q++)for(let c=1;c<=19;c++)if(b*q<=99)pools['÷'].push({a:b*q,b,c,op:'÷',op2:'+',answer:q+c,remainder:null});
 return pools;
}
const threeTermPools=hardPools();
function generateHard(random:()=>number,usage:Usage):ArithmeticTask[]{
 const result:ArithmeticTask[]=[];
 for(const [op,quota] of [['+',8],['-',8],['×',7],['÷',7]] as const){
  const options=[...threeTermPools[op]];
  for(let i=options.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[options[i],options[j]]=[options[j],options[i]];}
  options.sort((a,b)=>{const x=usage.get(arithmeticKey(a)),y=usage.get(arithmeticKey(b));return (x?.count??0)-(y?.count??0)||(x?.last??-1)-(y?.last??-1);});
  for(const t of options.slice(0,quota)){
   if(t.op==='+'&&random()<0.5)result.push({...t,a:t.c!,c:t.a});
   else if(t.op==='-'&&random()<0.5)result.push({...t,b:t.c!,c:t.b});
   else if(t.op==='×'&&random()<0.5)result.push({...t,a:t.b,b:t.a});
   else result.push(t);
  }
 }
 for(let i=result.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}
 return result;
}
export function generateArithmetic(level:ArithmeticLevel,random:()=>number=Math.random,history:readonly (readonly string[])[]=[]):ArithmeticTask[]{
 const usage:Usage=new Map();
 history.forEach((batch,index)=>{for(const key of new Set(batch)){const old=usage.get(key);usage.set(key,{count:(old?.count??0)+1,last:index});}});
 if(level==='hard')return generateHard(random,usage);
 const pool:ArithmeticTask[]=[];
 // Keep the number ranges from the original worksheets; do not make old levels harder.
 for(let a=0;a<=9;a++)for(let b=a;b<=9;b++){pool.push({a,b,op:'+',answer:a+b,remainder:null});pool.push({a,b,op:'×',answer:a*b,remainder:null});}
 for(let a=0;a<=18;a++)for(let b=0;b<=9&&b<=a;b++)pool.push({a,b,op:'-',answer:a-b,remainder:null});
 for(let a=2;a<=19;a++)for(let b=1;b<=9;b++)if(a>=b)pool.push({a,b,op:'÷',answer:Math.floor(a/b),remainder:a%b||null});
 // Random tie-breaks, then rotate the least-used and least-recently-issued examples.
 for(let i=pool.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
 const selected:ArithmeticTask[]=[],used:Record<ArithmeticTask['op'],number>={'+':0,'-':0,'×':0,'÷':0};
 while(selected.length<arithmeticCounts[level]){
  const minimum=Math.min(...pool.map(t=>usage.get(arithmeticKey(t))?.count??0));
  let eligible=pool.filter(t=>(usage.get(arithmeticKey(t))?.count??0)===minimum);
  // Include a remainder when it doesn't force a repeat while unused examples exist.
  if(selected.length===0){const remainder=eligible.filter(t=>t.op==='÷'&&t.remainder!==null);if(remainder.length)eligible=remainder;}
  const fewest=Math.min(...eligible.map(t=>used[t.op]));eligible=eligible.filter(t=>used[t.op]===fewest);
  let chosen=eligible[0];for(const task of eligible)if((usage.get(arithmeticKey(task))?.last??-1)<(usage.get(arithmeticKey(chosen))?.last??-1))chosen=task;
  pool.splice(pool.indexOf(chosen),1);used[chosen.op]++;
  // Display either orientation without considering it a new problem.
  selected.push((chosen.op==='+'||chosen.op==='×')&&chosen.a!==chosen.b&&random()<0.5?{...chosen,a:chosen.b,b:chosen.a}:chosen);
 }
 for(let i=selected.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[selected[i],selected[j]]=[selected[j],selected[i]];}
 return selected;
}
export function isArithmeticCorrect(task:ArithmeticTask,answer:{value:string;remainder:string}){return answer.value.trim()!==''&&Number(answer.value)===task.answer&&(task.remainder===null||answer.remainder.trim()!==''&&Number(answer.remainder)===task.remainder);}
export function arithmeticFilled(task:ArithmeticTask,answer:{value:string;remainder:string}){return /^\d+$/.test(answer.value.trim())&&(task.remainder===null||/^\d+$/.test(answer.remainder.trim()));}
export function arithmeticTime(ms:number){const seconds=Math.floor(Math.max(0,ms)/1000);return `${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;}

export type ArithmeticLevel = 'beginner'|'intermediate'|'advanced'|'hard';
export interface ArithmeticTask {a:number;b:number;op:'+'|'-'|'×'|'÷';answer:number;remainder:number|null}
export interface ArithmeticSession {id:string;level:ArithmeticLevel;startedAt:string;completedAt:string|null;tasks:ArithmeticTask[];answers:{value:string;remainder:string}[];elapsedMs:number|null}
// Issued batches include abandoned series; older data is migrated from completed sessions on first start.
export interface ArithmeticData {active:ArithmeticSession|null;sessions:ArithmeticSession[];issued?:string[][]}
export const arithmeticCounts:Record<ArithmeticLevel,number>={beginner:50,intermediate:70,advanced:100,hard:30};
export const arithmeticLabels:Record<ArithmeticLevel,string>={beginner:'Начинающий',intermediate:'Продвинутый',advanced:'Умный',hard:'Хард'};
// Addition and multiplication are commutative: 3+5 and 5+3 are the same problem.
export const arithmeticKey=(t:ArithmeticTask)=>t.op==='+'||t.op==='×'?`${Math.min(t.a,t.b)}${t.op}${Math.max(t.a,t.b)}`:`${t.a}${t.op}${t.b}`;
export function arithmeticHistory(data:ArithmeticData):string[][] {
 return data.issued??data.sessions.map(session=>session.tasks.map(arithmeticKey));
}
type Usage = Map<string,{count:number;last:number}>;
function hardTask(op:ArithmeticTask['op'],index:number):ArithmeticTask {
 if(op==='+'||op==='-'){
  const x=100+Math.floor(index/900),y=100+index%900;
  const a=op==='+'?Math.min(x,y):Math.max(x,y),b=op==='+'?Math.max(x,y):Math.min(x,y);
  return {a,b,op,answer:op==='+'?a+b:a-b,remainder:null};
 }
 const a=100+Math.floor(index/8),b=2+index%8;
 return {a,b,op,answer:op==='×'?a*b:Math.floor(a/b),remainder:op==='÷'?a%b||null:null};
}
function generateHard(random:()=>number,usage:Usage):ArithmeticTask[]{
 const result:ArithmeticTask[]=[];
 for(const [op,quota] of [['+',8],['-',8],['×',7],['÷',7]] as const){
  const size=op==='+'||op==='-'?810000:7200;
  const candidates=new Map<string,ArithmeticTask>();
  const add=(index:number)=>{const task=hardTask(op,index);candidates.set(arithmeticKey(task),task);};
  // Sample a small bounded set instead of allocating hundreds of thousands of objects.
  for(let i=0;i<384;i++)add(Math.floor(random()*size));
  let unseen=[...candidates.keys()].filter(key=>!usage.has(key)).length;
  // If the random sample is exhausted (or the RNG repeats), search the complete domain.
  if(unseen<quota){const start=Math.floor(random()*size);for(let i=0;i<size&&unseen<quota;i++){const task=hardTask(op,(start+i)%size),key=arithmeticKey(task);if(!usage.has(key)&&!candidates.has(key)){candidates.set(key,task);unseen++;}}}
  const options=[...candidates.values()];
  for(let i=options.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[options[i],options[j]]=[options[j],options[i]];}
  options.sort((a,b)=>{const x=usage.get(arithmeticKey(a)),y=usage.get(arithmeticKey(b));return (x?.count??0)-(y?.count??0)||(x?.last??-1)-(y?.last??-1);});
  const chosen=options.slice(0,quota);
  // Prefer a remainder without replacing a never-issued problem with a repeated one.
  if(op==='÷'&&!chosen.some(t=>t.remainder!==null)){const extra=options.find(t=>t.remainder!==null&&(usage.get(arithmeticKey(t))?.count??0)<=(usage.get(arithmeticKey(chosen[chosen.length-1]))?.count??0));if(extra)chosen[chosen.length-1]=extra;}
  result.push(...chosen.map(t=>t.op==='+'&&t.a!==t.b&&random()<0.5?{...t,a:t.b,b:t.a}:t));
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

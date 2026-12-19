import type { LogicClaim, LogicConstraint, LogicEvidence, LogicKind, LogicLevel, LogicOption, LogicSession, LogicTask } from '../types/logic';
import { randomInt } from './choiceReaction';
export const logicLabels:Record<LogicKind,string>={deduction:'Логические выводы',conditional:'Условные конструкции',constraints:'Ограничения',causality:'Причина и следствие',elimination:'Исключение вариантов'};
export const logicLevels:Record<LogicLevel,string>={beginner:'Начальный',intermediate:'Средний',advanced:'Продвинутый'};
type Random=(max:number)=>number;
function shuffle<T>(values:T[],random:Random):T[]{const arr=[...values];for(let i=arr.length-1;i>0;i--){const j=random(i+1);[arr[i],arr[j]]=[arr[j],arr[i]];}return arr;}
function words(positive:boolean, letter:string) {return `Индикатор ${letter} ${positive?'горит':'не горит'}`;}
export function booleanModels(e: Extract<LogicEvidence,{kind:'deduction'|'conditional'}>):boolean[][] {
 const all=Array.from({length:2**e.properties.length},(_,mask)=>e.properties.map((_,i)=>Boolean(mask&(1<<i))));
 return all.filter(model=>e.implications.every(([a,b])=>!model[a]||model[b])&&(e.kind!=='conditional'||e.observed.every(o=>model[o.property]===o.value)));
}
export function orderingFits(order:string[],objects:string[],constraints:LogicConstraint[]) {return order.length===objects.length&&new Set(order).size===objects.length&&order.every(x=>objects.includes(x))&&constraints.every(c=>c.type==='at'?order.indexOf(c.a)===c.slot-1:order.indexOf(c.a)<order.indexOf(c.b));}
export function permutations<T>(items:T[]):T[][] {if(items.length===0)return [[]];return items.flatMap((item,i)=>permutations([...items.slice(0,i),...items.slice(i+1)]).map(rest=>[item,...rest]));}
/** True means the claim must follow from the stated facts; unsupported causal claims remain false here, not disproven. */
export function entails(e:LogicEvidence,claim:LogicClaim):boolean {
 if(e.kind==='deduction'&&claim.type==='implication')return booleanModels(e).every(m=>m[claim.from] !== (claim.fromValue ?? true) || m[claim.to] === (claim.toValue ?? true));
 if(e.kind==='conditional'&&claim.type==='fact')return booleanModels(e).every(m=>m[claim.property]===claim.value);
 if(e.kind==='constraints'&&claim.type==='ordering')return orderingFits(claim.order,e.objects,e.constraints);
 if(e.kind==='causality'&&claim.type==='comparison'){const a=e.samples[claim.first].count,b=e.samples[claim.second].count;return claim.relation==='less'?a<b:a>b;}
 if(e.kind==='elimination'&&claim.type==='object'){const found=e.objects.find(o=>o.name===claim.name);return !!found&&e.clues.every(c=>c.not ? found[c.attribute]!==c.value : found[c.attribute]===c.value);}
 return false;
}
function finish(base:Omit<LogicTask,'options'|'correctId'>, entries:{label:string;claim:LogicClaim}[],random:Random):LogicTask {
 if ((base.evidence.kind==='deduction'||base.evidence.kind==='conditional') && booleanModels(base.evidence).length===0) throw new Error('Противоречивые условия');
 const options:LogicOption[]=shuffle(entries,random).map((entry,i)=>({id:`option-${i}`,...entry}));const valid=options.filter(o=>entails(base.evidence,o.claim));
 if(valid.length!==1)throw new Error('Логическая задача не имеет единственного ответа среди вариантов.');
 return {...base,options,correctId:valid[0].id};
}
export function generateLogicTask(kind:LogicKind,level:LogicLevel,index:number,random:Random=randomInt, chosenVariant?:0|1):LogicTask {
 const variant=chosenVariant??(random(2) as 0|1);
 const common={id:`logic-${index}`,template:`${kind}-${variant}`,kind,level,timeLimitMs:level==='beginner'?60000:level==='intermediate'?90000:120000};
 const alphabet=shuffle(['А','Б','В','Г','Д','Е','Ж','З'],random);
 if(kind==='deduction'){
  const length=level==='beginner'?3:level==='intermediate'?4:5;const properties=alphabet.slice(0,length);const implications=Array.from({length:length-1},(_,i):[number,number]=>[i,i+1]);const evidence:LogicEvidence={kind,properties,implications};
  const context=implications.map(([a,b])=>`Каждый объект со свойством ${properties[a]} также обладает свойством ${properties[b]}.`);
  const make=(from:number,to:number)=>({label:`Каждый объект со свойством ${properties[from]} обладает свойством ${properties[to]}.`,claim:{type:'implication' as const,from,to}});
  const negative=(from:number,to:number,fromValue:boolean,toValue:boolean)=>({label:`Каждый объект ${fromValue?'со свойством':'без свойства'} ${properties[from]} ${toValue?'обладает':'не обладает'} свойством ${properties[to]}.`,claim:{type:'implication' as const,from,to,fromValue,toValue}});
  const entries=variant===0?[make(0,length-1),make(length-1,0),make(1,0),make(length-1,1)]:[negative(1,0,false,false),make(1,0),negative(0,1,false,false),negative(1,0,false,true)];
  return finish({...common,evidence,prompt:'Какой вывод обязательно следует из условий? Существование объектов с любым свойством не предполагается.',context,explanation:variant===0?`Из цепочки ${properties.join(' → ')} следует: если у объекта есть ${properties[0]}, то у него есть ${properties[length-1]}. Обратные переходы из условий не следуют.`:`Каждый объект с ${properties[0]} имеет ${properties[1]}. Значит, объект без ${properties[1]} не может иметь ${properties[0]}; обратное утверждение не задано.`,hint:variant===0?'Пройди по цепочке условий в указанном направлении.':'Проверь, что следовало бы из наличия первого свойства у объекта.'},entries,random);
 }
 if(kind==='conditional'){
  const count=level==='beginner'?3:level==='intermediate'?4:5;const chain=level==='beginner'?2:level==='intermediate'?3:4;const properties=alphabet.slice(0,count);const implications=Array.from({length:chain-1},(_,i):[number,number]=>[i,i+1]);const observed=variant===1?[{property:chain-1,value:false}]:[{property:0,value:true}];const evidence:LogicEvidence={kind,properties,implications,observed};
  const context=[...implications.map(([a,b])=>`Если индикатор ${properties[a]} горит, то индикатор ${properties[b]} тоже горит.`),`${words(observed[0].value,properties[observed[0].property])}.`];const fact=(property:number,value:boolean)=>({label:`${words(value,properties[property])}.`,claim:{type:'fact' as const,property,value}});
  const entries=variant===1?[fact(0,false),fact(0,true),fact(1,true),fact(count-1,true)]:[fact(chain-1,true),fact(chain-1,false),fact(count-1,true),fact(count-1,false)];
  return finish({...common,evidence,prompt:'Что обязательно следует? Для каждого индикатора возможны только состояния «горит» и «не горит».',context,explanation:variant===1?`Если бы ${properties[0]} горел, по цепочке загорелся бы ${properties[chain-1]}. Он не горит, значит ${properties[0]} тоже не горит. О свободном индикаторе данных нет.`:`Из горящего ${properties[0]} по цепочке следует, что ${properties[chain-1]} горит. О свободном индикаторе данных нет.`,hint:variant===1?'Проверь, что случилось бы с последним индикатором, если бы первый горел.':'Последовательно примени условия «если..., то...».'},entries,random);
 }
 if(kind==='constraints'){
  const n=level==='beginner'?3:level==='intermediate'?4:5;const objects=shuffle(['А','Б','В','Г','Д'],random).slice(0,n);const [a,b,c,d,e]=objects;let constraints:LogicConstraint[];
  if(n===3)constraints=[{type:'at',a,slot:1},{type:'before',a:b,b:c}];else if(n===4)constraints=[{type:'at',a,slot:1},{type:'before',a:b,b:c},{type:'before',a:c,b:d}];else constraints=[{type:'before',a,b},{type:'before',a:b,b:e},{type:'before',a:e,b:c},{type:'before',a:c,b:d}];
  if(variant===1)constraints=constraints.map(c=>c.type==='at'?{type:'at',a:c.a,slot:n+1-c.slot}:{type:'before',a:c.b,b:c.a});
  const evidence:LogicEvidence={kind,objects,constraints};const all=permutations(objects),valid=all.filter(order=>orderingFits(order,objects,constraints));if(valid.length!==1)throw new Error('Неоднозначная расстановка');const options=shuffle(all.filter(o=>!orderingFits(o,objects,constraints)),random).slice(0,3);options.push(valid[0]);
  const context=constraints.map(c=>c.type==='at'?`${c.a} занимает место ${c.slot}.`:`${c.a} находится левее ${c.b}.`);
  return finish({...common,evidence,prompt:`Расставь объекты ${objects.join(', ')} по местам слева направо. Каждый объект занимает ровно одно место; места не делятся. Какой порядок возможен?`,context,explanation:`Условия задают порядок ${valid[0].join(' → ')}. В каждом другом предложенном порядке нарушается хотя бы одно условие.`,hint:'Начни с фиксированного места или самой длинной цепочки «левее».'},options.map(order=>({label:order.join(' — '),claim:{type:'ordering' as const,order}})),random);
 }
 if(kind==='causality'){
  const low=1+random(100),difference=2+random(10),first=variant===0?low:low+difference,second=variant===0?low+difference:low;const samples=[{label:'Смена 1',enabled:true,count:first},{label:'Смена 2',enabled:false,count:second}];if(level!=='beginner')samples.push({label:'Смена 3',enabled:true,count:low+1});if(level==='advanced')samples.push({label:'Смена 4',enabled:false,count:low+difference+1});const evidence:LogicEvidence={kind,samples};
  const context=samples.map(s=>`${s.label}: режим X ${s.enabled?'включён':'выключен'}, число сбоев — ${s.count}.`);const relation=variant===0?'less':'greater',opposite=variant===0?'greater':'less';
  return finish({...common,evidence,prompt:'Других данных об условиях смен нет. Какой вывод обязательно следует из наблюдений?',context,explanation:`В смену 1 зарегистрировано ${first} сбоев, в смену 2 — ${second}; первое число ${variant===0?'меньше':'больше'}. Это наблюдаемое различие само по себе не доказывает ни причинного эффекта режима X, ни его отсутствия.`,hint:'Отдели непосредственно наблюдаемое сравнение от утверждений о причине.'},[
   {label:`В смену 1 сбоев было ${variant===0?'меньше':'больше'}, чем в смену 2.`,claim:{type:'comparison',first:0,second:1,relation}},
   {label:`В смену 1 сбоев было ${variant===0?'больше':'меньше'}, чем в смену 2.`,claim:{type:'comparison',first:0,second:1,relation:opposite}},
   {label:'Режим X точно вызвал уменьшение числа сбоев.',claim:{type:'unsupported'}},
   {label:'Режим X точно никак не влияет на сбои.',claim:{type:'unsupported'}}],random);
 }
 const n=level==='beginner'?4:level==='intermediate'?5:6;const names=shuffle(['А','Б','В','Г','Д','Е'],random).slice(0,n);const colors=shuffle(['синий','жёлтый'],random),materials=shuffle(['металл','дерево'],random),marks=shuffle(['круг','квадрат'],random);
 const configurations=level==='beginner'?[[1,1,1],[0,1,0],[0,0,1],[0,0,0]]:level==='intermediate'?[[1,1,1],[1,0,0],[0,1,0],[0,0,1],[0,0,0]]:[[1,1,1],[1,1,0],[1,0,1],[0,1,1],[1,0,0],[0,0,0]];
 const objects=names.map((name,i)=>({name,color:colors[configurations[i][0]?0:1],material:materials[configurations[i][1]?0:1],mark:marks[configurations[i][2]?0:1]}));const clues:Extract<LogicEvidence,{kind:'elimination'}>['clues']=[variant===0?{attribute:'color',value:colors[0]}:{attribute:'color',value:colors[1],not:true}];if(level!=='beginner')clues.push({attribute:'material',value:materials[0]});if(level==='advanced')clues.push({attribute:'mark',value:marks[0]});const evidence:LogicEvidence={kind,objects,clues};const winner=objects[0];
 const context=objects.map(o=>`${o.name}: цвет — ${o.color}; материал — ${o.material}; метка — ${o.mark}.`);const required=clues.map(c=>c.attribute==='color'?`цвет — ${c.not?'не ':''}${c.value}`:c.attribute==='material'?`материал — ${c.value}`:`метка — ${c.value}`).join('; ');
 return finish({...common,evidence,prompt:`Найди единственный объект, удовлетворяющий всем условиям: ${required}.`,context,explanation:`Объект ${winner.name} соответствует каждому условию: ${required}. У каждого другого объекта хотя бы один указанный признак не совпадает.`,hint:'Отбрасывай варианты по одному условию за раз.'},objects.map(o=>({label:`Объект ${o.name}`,claim:{type:'object' as const,name:o.name}})),random);
}
/** Ignore option order and IDs when comparing previously issued questions. */
export function logicFingerprint(task:LogicTask):string {return JSON.stringify([task.kind,[...task.context].sort()]);}
function previousTemplate(task:LogicTask):string {if(task.template)return task.template;return `${task.kind}-${task.kind==='conditional'&&task.level==='advanced'?1:0}`;}
function fallbackRandom(seed:number):Random {let state=seed>>>0;return max=>{state^=state<<13;state^=state>>>17;state^=state<<5;return (state>>>0)%max;};}
export function generateLogicSession(random:Random=randomInt,previouslyUsed:LogicTask[]=[]):LogicTask[]{
 const kinds:LogicKind[]=['deduction','conditional','constraints','causality','elimination'];const ordered=shuffle([...kinds,...kinds],random);const seen=new Set(previouslyUsed.map(logicFingerprint));const last=new Map<LogicKind,string>();for(const task of previouslyUsed)last.set(task.kind,previousTemplate(task));const output:LogicTask[]=[];
 ordered.forEach((kind,i)=>{const level:LogicLevel=i<3?'beginner':i<6?'intermediate':'advanced';const previous=last.get(kind);const variant:0|1=previous===`${kind}-0`?1:previous===`${kind}-1`?0:random(2) as 0|1;let chosen:LogicTask|undefined;
  for(let n=0;n<80;n++){const task=generateLogicTask(kind,level,i,random,variant);if(!seen.has(logicFingerprint(task))){chosen=task;break;}}
  for(let seed=1;!chosen&&seed<=20000;seed++){const task=generateLogicTask(kind,level,i,fallbackRandom(seed),variant);if(!seen.has(logicFingerprint(task)))chosen=task;}
  if(!chosen)throw new Error('Не удалось найти новые логические задачи.');seen.add(logicFingerprint(chosen));last.set(kind,chosen.template!);output.push(chosen);
 });return output;
}
export function logicStats(s:LogicSession){const a=s.attempts;return {total:a.length,correct:a.filter(x=>x.correct).length,accuracy:a.length?a.filter(x=>x.correct).length/a.length*100:null,errors:a.filter(x=>!x.correct&&!x.timedOut).length,timeouts:a.filter(x=>x.timedOut).length,hints:a.filter(x=>x.hintUsed).length,totalMs:a.reduce((sum,x)=>sum+x.elapsedMs,0),byKind:Object.fromEntries((Object.keys(logicLabels) as LogicKind[]).map(k=>{const ids=new Set(s.tasks.filter(t=>t.kind===k).map(t=>t.id));const group=a.filter(x=>ids.has(x.taskId));return [k,{correct:group.filter(x=>x.correct).length,total:group.length}];})) as Record<LogicKind,{correct:number;total:number}>};}

import type { DetectAttempt, DetectMode, DetectOption, DetectSession, DetectTask, PatternFigure } from '../types';
import { randomInt } from './choiceReaction';
import { shapeNames, colorNames } from './patterns';
export const detectLabels:Record<DetectMode,string>={odd:'Найди лишнее',error:'Найди ошибку',contradiction:'Найди противоречие',filter:'Фильтрация информации'};
type Random=(n:number)=>number;
function shuffle<T>(items:T[], random:Random):T[] {const a=[...items];for(let i=a.length-1;i>0;i--){const j=random(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
function options(items:{label:string;correct:boolean;figure?:PatternFigure}[],random:Random) {const sorted=shuffle(items,random);const opts:DetectOption[]=sorted.map((x,i)=>({id:`option-${i}`,label:x.figure?`Фигура ${i+1}`:x.label,...(x.figure?{figure:x.figure}:{})}));return {options:opts,correctIds:opts.filter((_,i)=>sorted[i].correct).map(o=>o.id)};}
function base(mode:DetectMode,level:1|2|3,index:number) {return {id:`detect-${index}`,mode,level,timeLimitMs:level===1?45000:level===2?60000:75000};}
const animals=['лиса','волк','заяц','тигр','бобр','олень','лев','выдра','панда','медведь','белка','слон'];
const fruits=['яблоко','груша','банан','апельсин','лимон','персик','абрикос','слива','мандарин','виноград','ананас','манго'];
export function generateDetectTask(mode:DetectMode,level:1|2|3,index:number,random:Random=randomInt):DetectTask {
 const b=base(mode,level,index);const n=3+level;
 if(mode==='odd'){
  if(level===1){
   const family=random(3),start=2+random(30);let good:number[],outlier:number,prompt:string,explanation:string;
   if(family===0){const k=2+random(8);good=Array.from({length:n},(_,i)=>(start+i)*k);outlier=(start+random(n))*k+1;prompt=`Все числа, кроме одного, делятся на ${k} без остатка. Выбери лишнее.`;explanation=`${outlier} не делится на ${k} без остатка; остальные числа делятся.`;}
   else if(family===1){good=Array.from({length:n},(_,i)=>(start+i)**2);outlier=(start+random(n))**2+1;prompt='Все числа, кроме одного, являются квадратами целых положительных чисел. Выбери лишнее.';explanation=`${outlier} не является квадратом целого числа; остальные числа — квадраты целых положительных чисел.`;}
   else {good=Array.from({length:n},(_,i)=>(start+i)*2+1);outlier=(start+random(n))*2;prompt='Все числа, кроме одного, нечётные. Выбери лишнее.';explanation=`${outlier} — чётное число; остальные нечётные.`;}
   return {...b,prompt,context:[],...options([...good.map(x=>({label:String(x),correct:false})),{label:String(outlier),correct:true}],random),multiple:false,explanation};
  }
  if(level===2){
   const weekdays=['понедельник','вторник','среда','четверг','пятница','суббота','воскресенье'];const months=['январь','март','июнь','ноябрь','декабрь'];const families=[{good:animals,bad:fruits,prompt:'Все слова, кроме одного, обозначают животных. Выбери лишнее.',reason:'фрукт, а остальные слова обозначают животных'},{good:fruits,bad:animals,prompt:'Все слова, кроме одного, обозначают фрукты. Выбери лишнее.',reason:'животное, а остальные слова обозначают фрукты'},{good:weekdays,bad:months,prompt:'Все слова, кроме одного, обозначают дни недели. Выбери лишнее.',reason:'месяц, а остальные слова обозначают дни недели'}];const family=families[random(families.length)];const good=shuffle(family.good,random).slice(0,n);const bad=family.bad[random(family.bad.length)];return {...b,prompt:family.prompt,context:[],...options([...good.map(label=>({label,correct:false})),{label:bad,correct:true}],random),multiple:false,explanation:`«${bad}» — ${family.reason}.`};
  }
  const colors:PatternFigure['color'][]=['lime','blue','coral','yellow'];const shapes:PatternFigure['shape'][]=['circle','square','triangle','diamond'];const axis=random(3);let figures:PatternFigure[],bad:PatternFigure,prompt:string,explanation:string;
  if(axis===0){const normal=shapes[random(shapes.length)];const other=shapes.filter(shape=>shape!==normal);const oddShape=other[random(other.length)];const pool:PatternFigure[]=colors.flatMap(color=>(['small','large'] as const).map(size=>({shape:normal,color,size,position:'center' as const})));figures=shuffle(pool,random).slice(0,n);bad={shape:oddShape,color:colors[random(4)],size:random(2)?'small':'large',position:'center'};prompt=`Все фигуры, кроме одной, имеют форму: ${shapeNames[normal]}. Цвет и размер не важны. Выбери лишнюю.`;explanation=`Лишняя фигура — ${shapeNames[oddShape]}; остальные имеют форму «${shapeNames[normal]}».`;}
  else if(axis===1){const normal=colors[random(4)];const other=colors.filter(color=>color!==normal);const oddColor=other[random(other.length)];const pool:PatternFigure[]=shapes.flatMap(shape=>(['small','large'] as const).map(size=>({shape,color:normal,size,position:'center' as const})));figures=shuffle(pool,random).slice(0,n);bad={shape:shapes[random(4)],color:oddColor,size:random(2)?'small':'large',position:'center'};prompt=`Все фигуры, кроме одной, одного цвета: ${colorNames[normal]}. Форма и размер не важны. Выбери лишнюю.`;explanation=`Лишняя фигура имеет цвет «${colorNames[oddColor]}»; остальные имеют цвет «${colorNames[normal]}».`;}
  else {const normal=random(2)?'small':'large';const other=normal==='small'?'large':'small';const pool:PatternFigure[]=shapes.flatMap(shape=>colors.map(color=>({shape,color,size:normal,position:'center' as const})));figures=shuffle(pool,random).slice(0,n);bad={shape:shapes[random(4)],color:colors[random(4)],size:other,position:'center'};prompt=`Все фигуры, кроме одной, ${normal==='small'?'маленькие':'большие'}. Форма и цвет не важны. Выбери лишнюю.`;explanation=`Лишняя фигура ${other==='small'?'маленькая':'большая'}; все остальные ${normal==='small'?'маленькие':'большие'}.`;}
  return {...b,prompt,context:[],...options([...figures.map((figure,i)=>({label:`Фигура ${i+1}`,figure,correct:false})),{label:`Фигура ${n+1}`,figure:bad,correct:true}],random),multiple:false,explanation};
 }
 if(mode==='error'){
  if(level===1){const a=2+random(5),errorIndex=random(n),rows=Array.from({length:n},(_,i)=>{const x=a+i,y=2+random(5);return {label:`${x} + ${y} = ${x+y+(i===errorIndex?1:0)}`,correct:i===errorIndex};});const bad=rows[errorIndex].label;const [lhs]=bad.split(' = ');const [x,y]=lhs.split(' + ').map(Number);return {...b,prompt:'В одном равенстве допущена ошибка. Найди его.',context:[],...options(rows,random),multiple:false,explanation:`${lhs} = ${x+y}, поэтому указанное равенство неверно.`};}
  if(level===2){const a=2+random(25),c=2+random(25),d=1+random(20),total=a+c+d;const rows=[{label:`В первой партии ${a} коробок.`,correct:false},{label:`Во второй партии ${c} коробок.`,correct:false},{label:`В третьей партии ${d} коробок.`,correct:false},{label:`Всего в трёх партиях ${total+1} коробок.`,correct:true},{label:'Каждая партия перечислена один раз.',correct:false}];return {...b,prompt:'Данные о трёх партиях указаны верно. Выбери единственное ошибочное утверждение об их общем количестве.',context:[],...options(rows,random),multiple:false,explanation:`${a} + ${c} + ${d} = ${total}, а не ${total+1}.`};}
  const qty=Array.from({length:n},(_,i)=>2+i);const prices=Array.from({length:n},()=>2+random(7));const bad=random(n);const lines=qty.map((q,i)=>({label:`Строка ${i+1}: ${q} шт. × ${prices[i]} ₽ = ${q*prices[i]+(i===bad?1:0)} ₽`,correct:i===bad}));return {...b,prompt:'В таблице для каждой строки итог равен количеству, умноженному на цену за штуку. Выбери строку с ошибкой.',context:['Формат: количество × цена за штуку = итог'],...options(lines,random),multiple:false,explanation:`Строка ${bad+1}: ${qty[bad]} × ${prices[bad]} = ${qty[bad]*prices[bad]} ₽, а не ${qty[bad]*prices[bad]+1} ₽.`};
 }
 if(mode==='contradiction'){
  const objects=[['дверь склада','открыта'],['лампа в кабинете','включена'],['насос','работает'],['окно мастерской','открыто'],['вентилятор','работает'],['свет в коридоре','включён'],...Array.from({length:30},(_,i)=>[`датчик №${i+1}`,'активен'])];const target=objects[random(objects.length)];const others=shuffle(objects.filter(x=>x!==target),random).slice(0,level+1);
  const statements=shuffle([{text:`${target[0]} ${target[1]}.`,opposite:true},{text:`${target[0]} не ${target[1]}.`,opposite:true},...others.map(o=>({text:`${o[0]} ${o[1]}.`,opposite:false}))],random);
  const correct=statements.flatMap((s,i)=>s.opposite?[i+1]:[]);const pairs:{label:string;correct:boolean}[]=[];for(let i=1;i<=statements.length;i++)for(let j=i+1;j<=statements.length;j++)pairs.push({label:`Утверждения ${i} и ${j}`,correct:i===correct[0]&&j===correct[1]});const right=pairs.find(p=>p.correct)!;const wrong=shuffle(pairs.filter(p=>!p.correct),random).slice(0,3);
  return {...b,prompt:'Все утверждения относятся к одному месту и одному моменту времени. Выбери пару, которая не может быть одновременно верной.',context:statements.map((s,i)=>`${i+1}. ${s.text}`),...options([right,...wrong],random),multiple:false,explanation:`Утверждения ${correct.join(' и ')} одновременно утверждают и отрицают одно и то же: «${target[0]} ${target[1]}».`};
 }
 const qty=2+random(8),price=3+random(20),fee=1+random(9),discount=1+random(6);const needed=[{label:`Количество единиц: ${qty} шт.`,correct:true},{label:`Цена одной единицы: ${price} ₽`,correct:true}];
 if(level===2)needed.push({label:`Стоимость доставки: ${fee} ₽`,correct:true});if(level===3)needed.push({label:`Скидка на заказ: ${discount} ₽`,correct:true});
 const distractions=[{label:'Цвет упаковки: синий',correct:false},{label:'Номер заказа: 742',correct:false},{label:'Имя продавца: Ирина',correct:false},{label:'Дата оформления: вторник',correct:false},{label:'Материал этикетки: бумага',correct:false},{label:'Номер полки: 8',correct:false}];const goal=level===1?'стоимость товара без доставки и скидок':level===2?'стоимость товара вместе с доставкой, без скидок':'стоимость товара после скидки, без доставки';
 return {...b,prompt:`Выбери все и только данные, необходимые для расчёта: ${goal}. Цена одинакова для всех единиц.`,context:[],...options([...needed,...shuffle(distractions,random).slice(0,2+level)],random),multiple:true,explanation:`Для расчёта нужны ${level===1?'количество и цена единицы':level===2?'количество, цена единицы и стоимость доставки':'количество, цена единицы и скидка'}. Остальные сведения не влияют на указанную стоимость.`};
}
/** Ignore order and generated option numbers: shuffling the same task is not a new problem. */
export function detectFingerprint(task:DetectTask):string {
 if(task.mode==='contradiction')return JSON.stringify([task.mode,task.context.map(x=>x.replace(/^\d+\.\s*/, '')).sort()]);
 const content=task.options.map(o=>o.figure ? JSON.stringify(o.figure) : o.label).sort();
 return JSON.stringify([task.mode,task.context,content]);
}
function fallbackRandom(seed:number):Random {let state=seed>>>0;return max=>{state^=state<<13;state^=state>>>17;state^=state<<5;return (state>>>0)%max;};}
export function generateDetectSession(random:Random=randomInt, previouslyUsed:DetectTask[]=[]):DetectTask[] {
 const modes:DetectMode[]=['odd','error','contradiction','filter'];const used=new Set(previouslyUsed.map(detectFingerprint));const result:DetectTask[]=[];
 for(const level of [1,2,3] as const)for(const mode of shuffle(modes,random)) {
  let task:DetectTask|undefined;
  for(let i=0;i<80;i++){const candidate=generateDetectTask(mode,level,result.length,random);if(!used.has(detectFingerprint(candidate))){task=candidate;break;}}
  for(let seed=1;!task&&seed<=20000;seed++){const candidate=generateDetectTask(mode,level,result.length,fallbackRandom(seed));if(!used.has(detectFingerprint(candidate)))task=candidate;}
  if(!task)throw new Error('Не удалось найти новые задачи. Попробуй ещё раз.');
  used.add(detectFingerprint(task));result.push(task);
 }
 return result;
}
export function evaluateDetect(task:DetectTask,selectedIds:string[],reason:'answered'|'timeout'|'skip',elapsedMs:number):DetectAttempt {const timedOut=reason==='timeout';const skipped=reason!=='answered';const selected=skipped?[]:[...new Set(selectedIds)].filter(id=>task.options.some(o=>o.id===id));const falsePositives=selected.filter(id=>!task.correctIds.includes(id)).length;const missedRelevant=task.correctIds.filter(id=>!selected.includes(id)).length;return {taskId:task.id,selectedIds:selected,correct:!skipped&&falsePositives===0&&missedRelevant===0,timedOut,skipped,elapsedMs:Math.max(0,Math.min(task.timeLimitMs,elapsedMs)),falsePositives,missedRelevant,completedAt:new Date().toISOString()};}
export function detectStats(session:DetectSession) {
 const attempts=session.attempts;const group=(mode:DetectMode)=>{const ids=new Set(session.tasks.filter(t=>t.mode===mode).map(t=>t.id));const subset=attempts.filter(a=>ids.has(a.taskId));const correct=subset.filter(a=>a.correct).length;return {total:subset.length,correct,accuracy:subset.length?correct/subset.length*100:null,meanMs:subset.length?subset.reduce((sum,a)=>sum+a.elapsedMs,0)/subset.length:null,skips:subset.filter(a=>a.skipped).length,falsePositives:subset.reduce((sum,a)=>sum+a.falsePositives,0),missedRelevant:subset.reduce((sum,a)=>sum+a.missedRelevant,0)};};
 const byMode=Object.fromEntries((Object.keys(detectLabels) as DetectMode[]).map(mode=>[mode,group(mode)])) as Record<DetectMode,ReturnType<typeof group>>;const correct=attempts.filter(a=>a.correct).length;
 return {total:attempts.length,correct,accuracy:attempts.length?correct/attempts.length*100:null,meanMs:attempts.length?attempts.reduce((sum,a)=>sum+a.elapsedMs,0)/attempts.length:null,skips:attempts.filter(a=>a.skipped).length,falsePositives:attempts.reduce((sum,a)=>sum+a.falsePositives,0),byMode};
}

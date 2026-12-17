import type { PatternDifficulty, PatternFigure, PatternKind, PatternOption, PatternSession, PatternTask } from '../types';
import { randomInt } from './choiceReaction';
export const patternLabels: Record<PatternKind,string>={number:'Числовая',arithmetic:'Арифметическая',letters:'Буквенная',visual:'Визуальная',combined:'Комбинированная'};
export const difficultyLabels: Record<PatternDifficulty,string>={simple:'Простой',medium:'Средний',hard:'Сложный'};
const shapes:PatternFigure['shape'][]=['circle','square','triangle','diamond'];
const colors:PatternFigure['color'][]=['lime','blue','coral','yellow'];
const positions:PatternFigure['position'][]=['left','center','right'];
export const shapeNames:Record<PatternFigure['shape'],string>={circle:'круг',square:'квадрат',triangle:'треугольник',diamond:'ромб'};
export const colorNames:Record<PatternFigure['color'],string>={lime:'лаймовый',blue:'синий',coral:'красный',yellow:'жёлтый'};
export const positionNames:Record<PatternFigure['position'],string>={left:'слева',center:'по центру',right:'справа'};
export function figureLabel(f:PatternFigure) {return `${colorNames[f.color]} ${shapeNames[f.shape]}, ${f.size==='small'?'маленький':'большой'}, ${positionNames[f.position]}`;}
function shuffled<T>(items:T[],random:(n:number)=>number) {const a=[...items];for(let i=a.length-1;i>0;i--){const j=random(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
function textOptions(correct:string, distractors:string[],random:(n:number)=>number) {return shuffled([...new Set([correct,...distractors])],random).map((text,i)=>({id:`option-${i}`,text}));}
function figureOptions(correct:PatternFigure, alternatives:PatternFigure[],random:(n:number)=>number) {const options=shuffled([correct,...alternatives],random).map((figure,i)=>({id:`option-${i}`,figure}));return options;}
const sameFigure=(a:PatternFigure,b:PatternFigure)=>a.shape===b.shape&&a.color===b.color&&a.size===b.size&&a.position===b.position;
const nextIn=<T>(list:T[],value:T,offset=1)=>list[(list.indexOf(value)+offset)%list.length];
function taskBase(kind:PatternKind,difficulty:PatternDifficulty,index:number) {return {id:`pattern-${index}`,kind,difficulty,timeLimitMs:difficulty==='simple'?45000:difficulty==='medium'?60000:75000};}
export function generateTask(kind:PatternKind,difficulty:PatternDifficulty,index:number, random:(n:number)=>number = randomInt):PatternTask {
 const base=taskBase(kind,difficulty,index);
 if(kind==='number') {
  const start=1+random(3);const mult=difficulty==='simple'?2:difficulty==='medium'?3:2;const values=[start];const steps=difficulty==='hard'?[2,3,2,3,2,3]:Array(6).fill(mult);
  steps.forEach(n=>values.push(values[values.length-1]*n));const n=difficulty==='hard'?6:4;const answer=values[n];
  const options=textOptions(String(answer),[String(answer+start),String(answer+mult),String(answer-mult)],random);
  return {...base,prompt:difficulty==='hard'?'Продолжи ряд: два разных целых множителя чередуются.':'Продолжи ряд: каждое число умножают на одно и то же целое число.',sequence:values.slice(0,n).map(String),options,correctId:options.find(o=>o.text===String(answer))!.id,explanation:difficulty==='hard'?`Чередуются умножения на 2 и 3. Следующий множитель — 3: ${values[n-1]} × 3 = ${answer}.`:`Каждое число умножается на ${mult}: ${values[n-1]} × ${mult} = ${answer}.`,hint:difficulty==='hard'?'Сравни множители на соседних шагах: они повторяются через один.':'Раздели соседнее число на предыдущее.'};
 }
 if(kind==='arithmetic') {
  const start=2+random(5), first=2+random(3), delta=difficulty==='simple'?0:difficulty==='medium'?1:2+random(2); const values=[start];for(let i=0;i<5;i++)values.push(values[i]+first+i*delta);const n=5;const answer=values[n];const options=textOptions(String(answer),[String(answer-1),String(answer+1),String(answer+delta+2)],random);
  return {...base,prompt:delta?'Разность соседних чисел каждый раз увеличивается на одно и то же число. Продолжи ряд.':'К каждому числу прибавляют одну и ту же величину. Продолжи ряд.',sequence:values.slice(0,n).map(String),options,correctId:options.find(o=>o.text===String(answer))!.id,explanation:delta?`Разности: ${Array.from({length:n},(_,i)=>first+i*delta).join(', ')}. Следующая разность — ${first+(n-1)*delta}, поэтому ответ ${answer}.`:`Каждый раз прибавляется ${first}: ${values[n-1]} + ${first} = ${answer}.`,hint:'Вычисли разности между соседними числами.'};
 }
 if(kind==='letters') {
  const start=random(3);const steps=difficulty==='simple'?[1,1]:difficulty==='medium'?[2,2]:[2,3];const indices=[start];for(let i=0;i<6;i++)indices.push(indices[i]+steps[i%2]);const n=difficulty==='hard'?6:4;const letters=indices.map(i=>String.fromCharCode(65+i));const answer=letters[n];const answerIdx=indices[n];const options=textOptions(answer,[String.fromCharCode(65+answerIdx-1),String.fromCharCode(65+answerIdx+1),String.fromCharCode(65+answerIdx+2)],random);
  return {...base,prompt:difficulty==='hard'?'Латинский алфавит без перехода через Z. Два разных шага вперёд чередуются.':'Латинский алфавит без перехода через Z. Шаг вперёд постоянен.',sequence:letters.slice(0,n),options,correctId:options.find(o=>o.text===answer)!.id,explanation:difficulty==='hard'?`Шаги по алфавиту чередуются: +2, +3. Следующий шаг +3: ${letters[n-1]} → ${answer}.`:`Каждый шаг по алфавиту равен ${steps[0]}: ${letters[n-1]} → ${answer}.`,hint:'Посчитай расстояния между буквами в латинском алфавите.'};
 }
 const shapeOrder=shuffled(shapes,random);const colorOrder=shuffled(colors,random);const positionOrder=shuffled(positions,random);
 const figure=(i:number):PatternFigure=>({shape:kind==='visual'?(difficulty==='simple'?shapeOrder[i%3]:'circle'):shapeOrder[i%(difficulty==='simple'?2:3)],color:kind==='visual'?(difficulty==='medium'?colorOrder[i%3]:'lime'):colorOrder[i%(difficulty==='simple'?3:difficulty==='medium'?2:4)],size:kind==='combined'&&difficulty==='hard'?(i%2?'small':'large'):'large',position:kind==='visual'&&difficulty==='hard'?positionOrder[i%3]:'center'});
 const n=kind==='combined'?6:5;const answer=figure(n);const seq=Array.from({length:n},(_,i)=>figure(i));let alternatives:PatternFigure[];
 if(kind==='visual'&&difficulty==='simple') alternatives=[1,2,3].map(i=>({...answer,shape:nextIn(shapes,answer.shape,i)}));
 else if(kind==='visual'&&difficulty==='medium') alternatives=[1,2,3].map(i=>({...answer,color:nextIn(colors,answer.color,i)}));
 else if(kind==='visual') alternatives=[1,2].map(i=>({...answer,position:nextIn(positions,answer.position,i)}));
 else alternatives=[{...answer,shape:nextIn(shapeOrder,answer.shape)},{...answer,color:nextIn(colorOrder,answer.color)},difficulty==='hard'?{...answer,size:answer.size==='small'?'large':'small'}:{...answer,shape:nextIn(shapeOrder,answer.shape),color:nextIn(colorOrder,answer.color)}];
 const options=figureOptions(answer,alternatives,random);const axis=difficulty==='simple'?'форма':difficulty==='medium'?'цвет':'положение';
 const description=kind==='visual'?`${axis[0].toUpperCase()+axis.slice(1)} повторяется циклом из трёх элементов.`:difficulty==='hard'?'Форма повторяется каждые три, цвет — каждые четыре, размер чередуется.':`Форма повторяется каждые ${difficulty==='simple'?'два':'три'}, цвет — каждые ${difficulty==='simple'?'три':'два'} элемента.`;
 return {...base,prompt:kind==='visual'?`Меняется только ${axis}; его значения повторяются циклом из трёх. Какая фигура следующая?`:`Каждый параметр меняется независимо. ${description} Выбери следующую фигуру.`,sequence:seq,options,correctId:options.find(o=>o.figure&&sameFigure(o.figure,answer))!.id,explanation:`${description} Следующая фигура: ${figureLabel(answer)}.`,hint:kind==='visual'?`Посмотри на ${difficulty==='simple'?'форму':difficulty==='medium'?'цвет':'расположение'} первого и четвёртого элементов.`:'Рассмотри каждый параметр по отдельности и найди его цикл.'};
}
export function generatePatternSession(random:(n:number)=>number = randomInt):PatternTask[] {
 const difficulties:PatternDifficulty[]=['simple','medium','hard'];const kinds:PatternKind[]=['number','arithmetic','letters','visual','combined'];
 return difficulties.flatMap((difficulty,stage)=>shuffled(kinds,random).map((kind,i)=>generateTask(kind,difficulty,stage*5+i,random)));
}
export function patternStats(session:PatternSession) {
 const attempts=session.attempts;const correct=attempts.filter(a=>a.correct).length;
 const byKind=Object.fromEntries((Object.keys(patternLabels) as PatternKind[]).map(kind=>{const taskIds=new Set(session.tasks.filter(t=>t.kind===kind).map(t=>t.id));const group=attempts.filter(a=>taskIds.has(a.taskId));return [kind,{correct:group.filter(a=>a.correct).length,total:group.length}];})) as Record<PatternKind,{correct:number;total:number}>;
 return {correct,total:attempts.length,accuracy:attempts.length?correct/attempts.length*100:null,errors:attempts.filter(a=>!a.correct&&!a.timedOut).length,timeouts:attempts.filter(a=>a.timedOut).length,hints:attempts.filter(a=>a.hintUsed).length,totalMs:attempts.reduce((sum,a)=>sum+a.elapsedMs,0),byKind};
}
export function optionLabel(option:PatternOption) {return option.text??(option.figure?figureLabel(option.figure):'');}

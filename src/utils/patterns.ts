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
  const start=1+random(difficulty==='hard'?50:100);const first=difficulty==='simple'?2+random(2):difficulty==='medium'?3+random(3):2+random(3);const other=difficulty==='hard'?[2,3,4].filter(n=>n!==first)[random(2)]:first;const values=[start];const steps=Array.from({length:6},(_,i)=>i%2?other:first);
  steps.forEach(n=>values.push(values[values.length-1]*n));const n=difficulty==='hard'?6:4;const answer=values[n];
  const options=textOptions(String(answer),[String(answer+1),String(answer+2),String(answer-1)],random);
  return {...base,prompt:difficulty==='hard'?'Продолжи ряд: два разных целых множителя чередуются.':'Продолжи ряд: каждое число умножают на одно и то же целое число.',sequence:values.slice(0,n).map(String),options,correctId:options.find(o=>o.text===String(answer))!.id,explanation:difficulty==='hard'?`Чередуются умножения на ${first} и ${other}. Следующий множитель — ${other}: ${values[n-1]} × ${other} = ${answer}.`:`Каждое число умножается на ${first}: ${values[n-1]} × ${first} = ${answer}.`,hint:difficulty==='hard'?'Сравни множители на соседних шагах: они повторяются через один.':'Раздели соседнее число на предыдущее.'};
 }
 if(kind==='arithmetic') {
  const start=2+random(60), first=2+random(8), delta=difficulty==='simple'?0:difficulty==='medium'?1+random(3):3+random(4); const values=[start];for(let i=0;i<5;i++)values.push(values[i]+first+i*delta);const n=5;const answer=values[n];const options=textOptions(String(answer),[String(answer-1),String(answer+1),String(answer+delta+2)],random);
  return {...base,prompt:delta?'Разность соседних чисел каждый раз увеличивается на одно и то же число. Продолжи ряд.':'К каждому числу прибавляют одну и ту же величину. Продолжи ряд.',sequence:values.slice(0,n).map(String),options,correctId:options.find(o=>o.text===String(answer))!.id,explanation:delta?`Разности: ${Array.from({length:n},(_,i)=>first+i*delta).join(', ')}. Следующая разность — ${first+(n-1)*delta}, поэтому ответ ${answer}.`:`Каждый раз прибавляется ${first}: ${values[n-1]} + ${first} = ${answer}.`,hint:'Вычисли разности между соседними числами.'};
 }
 if(kind==='letters') {
  const n=difficulty==='hard'?5+random(2):difficulty==='medium'?4+random(3):3+random(3);
  const first=difficulty==='medium'?2+random(3):1+random(3);const second=difficulty==='hard'?[1,2,3].filter(v=>v!==first)[random(2)]:first;
  const steps=Array.from({length:n},(_,i)=>i%2?second:first);const distance=steps.reduce((sum,x)=>sum+x,0);const forward=random(2)===0;const start=forward?random(26-distance):25-random(26-distance);const sign=forward?1:-1;
  const indices=[start];for(const step of steps)indices.push(indices[indices.length-1]+sign*step);
  const letters=indices.map(i=>String.fromCharCode(65+i));const answer=letters[n];const answerIdx=indices[n];
  const distractors=Array.from({length:26},(_,i)=>i).filter(i=>i!==answerIdx).sort((a,b)=>Math.abs(a-answerIdx)-Math.abs(b-answerIdx)).slice(0,3).map(i=>String.fromCharCode(65+i));
  const options=textOptions(answer,distractors,random);const direction=forward?'вперёд':'назад';const signed=(value:number)=>`${forward?'+':'−'}${value}`;
  return {...base,prompt:difficulty==='hard'?`Латинский алфавит без перехода через край. Два разных шага ${direction} чередуются.`:`Латинский алфавит без перехода через край. Шаг ${direction} постоянен.`,sequence:letters.slice(0,n),options,correctId:options.find(o=>o.text===answer)!.id,explanation:difficulty==='hard'?`Шаги по алфавиту чередуются: ${signed(first)}, ${signed(second)}. Следующий шаг ${signed(steps[n-1])}: ${letters[n-1]} → ${answer}.`:`Каждый шаг по алфавиту равен ${signed(first)}: ${letters[n-1]} → ${answer}.`,hint:'Посчитай расстояния между буквами в латинском алфавите.'};
 }
 const shapeOrder=shuffled(shapes,random);const colorOrder=shuffled(colors,random);const positionOrder=shuffled(positions,random);
 const fixedShape=shapeOrder[0], fixedColor=colorOrder[0];const fixedSize=random(2)?'small':'large';const fixedPosition=positionOrder[0];
 const figure=(i:number):PatternFigure=>({shape:kind==='visual'?(difficulty==='simple'?shapeOrder[i%3]:fixedShape):shapeOrder[i%(difficulty==='simple'?2:3)],color:kind==='visual'?(difficulty==='medium'?colorOrder[i%3]:fixedColor):colorOrder[i%(difficulty==='simple'?3:difficulty==='medium'?2:4)],size:kind==='combined'&&difficulty==='hard'?(i%2?'small':'large'):fixedSize,position:kind==='visual'&&difficulty==='hard'?positionOrder[i%3]:fixedPosition});
 const n=kind==='combined'?6:5;const answer=figure(n);const seq=Array.from({length:n},(_,i)=>figure(i));let alternatives:PatternFigure[];
 if(kind==='visual'&&difficulty==='simple') alternatives=[1,2,3].map(i=>({...answer,shape:nextIn(shapes,answer.shape,i)}));
 else if(kind==='visual'&&difficulty==='medium') alternatives=[1,2,3].map(i=>({...answer,color:nextIn(colors,answer.color,i)}));
 else if(kind==='visual') alternatives=[1,2].map(i=>({...answer,position:nextIn(positions,answer.position,i)}));
 else alternatives=[{...answer,shape:nextIn(shapeOrder,answer.shape)},{...answer,color:nextIn(colorOrder,answer.color)},difficulty==='hard'?{...answer,size:answer.size==='small'?'large':'small'}:{...answer,shape:nextIn(shapeOrder,answer.shape),color:nextIn(colorOrder,answer.color)}];
 const options=figureOptions(answer,alternatives,random);const axis=difficulty==='simple'?'форма':difficulty==='medium'?'цвет':'положение';
 const description=kind==='visual'?`${axis[0].toUpperCase()+axis.slice(1)} повторяется циклом из трёх элементов.`:difficulty==='hard'?'Форма повторяется каждые три, цвет — каждые четыре, размер чередуется.':`Форма повторяется каждые ${difficulty==='simple'?'два':'три'}, цвет — каждые ${difficulty==='simple'?'три':'два'} элемента.`;
 return {...base,prompt:kind==='visual'?`Меняется только ${axis}; его значения повторяются циклом из трёх. Какая фигура следующая?`:`Каждый параметр меняется независимо. ${description} Выбери следующую фигуру.`,sequence:seq,options,correctId:options.find(o=>o.figure&&sameFigure(o.figure,answer))!.id,explanation:`${description} Следующая фигура: ${figureLabel(answer)}.`,hint:kind==='visual'?`Посмотри на ${difficulty==='simple'?'форму':difficulty==='medium'?'цвет':'расположение'} первого и четвёртого элементов.`:'Рассмотри каждый параметр по отдельности и найди его цикл.'};
}
/** Numeric sequences are identified by their visible values across both number categories. */
export function patternFingerprint(task:PatternTask):string {return JSON.stringify([task.kind==='number'||task.kind==='arithmetic'?'numeric':task.kind,task.sequence]);}
function fallbackRandom(seed:number) {let state=seed>>>0;return (max:number)=>{state^=state<<13;state^=state>>>17;state^=state<<5;return (state>>>0)%max;};}
export function generatePatternSession(random:(n:number)=>number = randomInt, previouslyUsed:PatternTask[] = [], previouslySeen:string[] = []):PatternTask[] {
 const difficulties:PatternDifficulty[]=['simple','medium','hard'];const kinds:PatternKind[]=['number','arithmetic','letters','visual','combined'];
 const used=new Set([...previouslySeen,...previouslyUsed.map(patternFingerprint)]);const output:PatternTask[]=[];
 for(const difficulty of difficulties) for(const kind of shuffled(kinds,random)) {
  let candidate:PatternTask|undefined;
  for(let i=0;i<80;i++){const trial=generateTask(kind,difficulty,output.length,random);if(!used.has(patternFingerprint(trial))){candidate=trial;break;}}
  // A deterministic bounded fallback avoids hangs with a repeating random source or a near-exhausted pool.
  for(let seed=1;!candidate&&seed<=20000;seed++){const trial=generateTask(kind,difficulty,output.length,fallbackRandom(seed));if(!used.has(patternFingerprint(trial)))candidate=trial;}
  if(!candidate)throw new Error('Не удалось найти достаточно новых заданий. Попробуй ещё раз.');
  used.add(patternFingerprint(candidate));output.push(candidate);
 }
 return output;
}
export function patternStats(session:PatternSession) {
 const attempts=session.attempts;const correct=attempts.filter(a=>a.correct).length;
 const byKind=Object.fromEntries((Object.keys(patternLabels) as PatternKind[]).map(kind=>{const taskIds=new Set(session.tasks.filter(t=>t.kind===kind).map(t=>t.id));const group=attempts.filter(a=>taskIds.has(a.taskId));return [kind,{correct:group.filter(a=>a.correct).length,total:group.length}];})) as Record<PatternKind,{correct:number;total:number}>;
 return {correct,total:attempts.length,accuracy:attempts.length?correct/attempts.length*100:null,errors:attempts.filter(a=>!a.correct&&!a.timedOut).length,timeouts:attempts.filter(a=>a.timedOut).length,hints:attempts.filter(a=>a.hintUsed).length,totalMs:attempts.reduce((sum,a)=>sum+a.elapsedMs,0),byKind};
}
export function optionLabel(option:PatternOption) {return option.text??(option.figure?figureLabel(option.figure):'');}

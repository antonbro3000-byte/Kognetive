import type { Difficulty } from '../types';
import type { Side, SwitchAttempt, SwitchMode, SwitchRule, SwitchSession, SwitchStimulus, SwitchTrial } from '../types/switching';
import { randomInt } from './choiceReaction';
export const modeLabels:Record<SwitchMode,string>={rule:'Смена правила',categories:'Переключение категорий',priority:'Смена приоритета',unexpected:'Неожиданное изменение',dual:'Двойное правило'};
export const ruleLabels:Record<SwitchRule,string>={color:'Красный — слева, синий — справа.',shape:'Круг — слева, квадрат — справа.',parity:'Чётное число — слева, нечётное — справа.',magnitude:'Число меньше 10 — слева, число больше 10 — справа.',size:'Маленькая фигура — слева, большая — справа.',redCircle:'Красный круг — слева, все остальные фигуры — справа.',blueSquare:'Синий квадрат — слева, все остальные фигуры — справа.'};
export const limits:Record<Difficulty,number>={beginner:8000,intermediate:5000,advanced:3000};
export const difficultyLabels:Record<Difficulty,string>={beginner:'Начальный',intermediate:'Средний',advanced:'Продвинутый'};
export const TRIALS_PER_BLOCK=6;
export function responseFor(rule:SwitchRule,s:SwitchStimulus):Side{switch(rule){case 'color':return s.color==='red'?'left':'right';case 'shape':return s.shape==='circle'?'left':'right';case 'parity':return s.number%2===0?'left':'right';case 'magnitude':return s.number<10?'left':'right';case 'size':return s.size==='small'?'left':'right';case 'redCircle':return s.color==='red'&&s.shape==='circle'?'left':'right';case 'blueSquare':return s.color==='blue'&&s.shape==='square'?'left':'right';}}
const rulePairs:Record<SwitchMode,[SwitchRule,SwitchRule]>={rule:['color','shape'],categories:['parity','magnitude'],priority:['color','size'],unexpected:['color','shape'],dual:['redCircle','blueSquare']};
export function generateSwitchTrials(mode:SwitchMode,random:(max:number)=>number=randomInt):SwitchTrial[]{
 const [a,b]=rulePairs[mode];const rules=mode==='unexpected'?[a,a,b,b]:[a,b,a,b];const all:SwitchStimulus[]=[];
 for(const color of ['red','blue'] as const)for(const shape of ['circle','square'] as const)for(const size of ['small','large'] as const)for(const number of [2,3,12,13])all.push({color,shape,size,number});
 return Array.from({length:24},(_,i)=>{const block=Math.floor(i/TRIALS_PER_BLOCK),rule=rules[block],previousRule=block&&rules[block-1]!==rule?rules[block-1]:mode==='unexpected'&&block===3?a:null,switchTrial=block>0&&i%TRIALS_PER_BLOCK===0&&rules[block-1]!==rule;
 // The first item after every change distinguishes the old and new mappings.
 const pool=switchTrial?all.filter(s=>responseFor(rule,s)!==responseFor(previousRule!,s)):all;
 const stimulus=pool[random(pool.length)];return {id:`trial-${i+1}`,number:i+1,block,rule,previousRule,switchTrial,stimulus,correct:responseFor(rule,stimulus),oldAnswer:previousRule?responseFor(previousRule,stimulus):null};});
}
function group(attempts:SwitchAttempt[]){const right=attempts.filter(a=>a.correct);return {count:attempts.length,correct:right.length,accuracy:attempts.length?right.length/attempts.length*100:null,meanMs:right.length?right.reduce((s,a)=>s+a.elapsedMs,0)/right.length:null};}
export function switchStats(session:SwitchSession){const pairs=session.attempts.flatMap(a=>{const trial=session.trials.find(t=>t.id===a.trialId);return trial?[{a,trial}]:[]});
 const firstSwitch=session.trials.find(t=>t.switchTrial)?.number??Infinity;const before=group(pairs.filter(p=>p.trial.number<firstSwitch).map(p=>p.a));const after=group(pairs.filter(p=>p.trial.switchTrial).map(p=>p.a));
 const switchErrors=pairs.filter(p=>p.trial.switchTrial&&!p.a.correct).length;
 const distinguishable=pairs.filter(({trial})=>trial.block>0&&trial.oldAnswer!==trial.correct);
 const oldRule=distinguishable.filter(({a,trial})=>a.response!==null&&!a.correct&&a.response===trial.oldAnswer).length;
 const deltas:number[]=[];for(let block=1;block<4;block++){const first=pairs.find(p=>p.trial.block===block&&p.trial.switchTrial);const ordinary=pairs.filter(p=>p.trial.block===block&&!p.trial.switchTrial&&p.a.correct);if(first?.a.correct&&ordinary.length)deltas.push(first.a.elapsedMs-ordinary.reduce((sum,p)=>sum+p.a.elapsedMs,0)/ordinary.length);}
 return {before,after,switchErrors,oldRule,distinguishable:distinguishable.length,delayMs:deltas.length?deltas.reduce((a,b)=>a+b,0)/deltas.length:null,delayPairs:deltas.length,switchCount:session.trials.filter(t=>t.switchTrial).length,total:session.attempts.length};}

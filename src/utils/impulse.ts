import type { ImpulseAttempt, ImpulseLevel, ImpulseOutcome } from '../types';
import { randomInt } from './choiceReaction';
export const goCounts: Record<ImpulseLevel, number> = {1:32, 2:24, 3:20, 4:20};
export function makePlan(length: number, goCount: number, random: (max:number)=>number = randomInt): boolean[] {
 const plan=Array.from({length},(_,i)=>i<goCount);
 for(let i=plan.length-1;i>0;i--){const j=random(i+1);[plan[i],plan[j]]=[plan[j],plan[i]];}
 return plan;
}
export function impulseOutcome(go:boolean, pressed:boolean): ImpulseOutcome {return go ? pressed?'hit':'omission' : pressed?'commission':'inhibition';}
export function impulseStats(attempts:ImpulseAttempt[]) {
 const hits=attempts.filter(a=>a.outcome==='hit'); const inhibited=attempts.filter(a=>a.outcome==='inhibition').length;
 const commissions=attempts.filter(a=>a.outcome==='commission').length; const ms=hits.flatMap(a=>a.reactionMs===null?[]:[a.reactionMs]);
 return {hits:hits.length, omissions:attempts.filter(a=>a.outcome==='omission').length, commissions, inhibited, noGo:inhibited+commissions, inhibitionAccuracy:inhibited+commissions?inhibited/(inhibited+commissions)*100:null, averageMs:ms.length?ms.reduce((a,b)=>a+b,0)/ms.length:null, completed:attempts.length};
}

import type { ReactionAttempt } from '../types';
export function reactionStats(attempts: ReactionAttempt[]) {
 const values = attempts.flatMap(a => a.reactionMs === null ? [] : [a.reactionMs]).sort((a,b)=>a-b);
 const mid = Math.floor(values.length/2);
 return { completed: attempts.length, falseStarts: attempts.filter(a=>a.falseStart).length,
  average: values.length ? values.reduce((sum,n)=>sum+n,0)/values.length : null,
  median: values.length ? (values.length % 2 ? values[mid] : (values[mid-1]+values[mid])/2) : null,
  best: values.length ? values[0] : null, worst: values.length ? values[values.length-1] : null };
}
export function displayMs(value: number | null) { return value === null ? '—' : `${Number(value.toFixed(1))} мс`; }

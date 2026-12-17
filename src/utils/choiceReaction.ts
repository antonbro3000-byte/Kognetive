import type { ChoiceAction, ChoiceAttempt, ChoiceOutcome, ChoiceSession, ChoiceSignal, Difficulty } from '../types';
export const signalConfig: Record<ChoiceSignal, { label: string; action: ChoiceAction; actionLabel: string }> = {
 red:{label:'Красный',action:'left',actionLabel:'левая'}, green:{label:'Зелёный',action:'right',actionLabel:'правая'},
 blue:{label:'Синий',action:'center',actionLabel:'центральная'}, yellow:{label:'Жёлтый',action:'extra',actionLabel:'дополнительная'},
};
export const levelSignals: Record<Difficulty, ChoiceSignal[]> = { beginner:['red','green'], intermediate:['red','green','blue'], advanced:['red','green','blue','yellow'] };
export const levelLabels: Record<Difficulty,string> = {beginner:'Начальный',intermediate:'Средний',advanced:'Продвинутый'};
export const RESPONSE_LIMIT_MS = 4000;
export function judge(signal: ChoiceSignal, action: ChoiceAction | null, elapsed: number | null): ChoiceOutcome {
 if (elapsed === null) return 'early';
 if (elapsed >= RESPONSE_LIMIT_MS || action === null) return 'missed';
 return signalConfig[signal].action === action ? 'correct' : 'incorrect';
}
export function choiceStats(attempts: ChoiceAttempt[]) {
 const correct=attempts.filter(a=>a.outcome==='correct'); const values=correct.flatMap(a=>a.reactionMs===null?[]:[a.reactionMs]).sort((a,b)=>a-b); const mid=Math.floor(values.length/2);
 return { completed:attempts.length, correct:correct.length, errors:attempts.filter(a=>a.outcome==='incorrect'||a.outcome==='early').length, missed:attempts.filter(a=>a.outcome==='missed').length, accuracy:attempts.length?correct.length/attempts.length*100:null, median:values.length ? values.length%2?values[mid]:(values[mid-1]+values[mid])/2 : null };
}
// Unlocks are permanent once two consecutive complete sessions on the prior level reach 80%.
export function unlocked(difficulty: Difficulty, sessions: ChoiceSession[]) {
 if(difficulty==='beginner') return true;
 const previous: Difficulty = difficulty==='intermediate'?'beginner':'intermediate';
 const completed=sessions.filter(s=>s.difficulty===previous && s.completedAt && s.attempts.length===30);
 return completed.some((s,i)=>i>0 && (choiceStats(s.attempts).accuracy??0)>=80 && (choiceStats(completed[i-1].attempts).accuracy??0)>=80);
}

export const MIN_SIGNAL_DELAY_MS = 1500;
export const MAX_SIGNAL_DELAY_MS = 10000;
/** Uniform integer using rejection sampling; no dependence on previous attempts. */
export function randomInt(exclusiveMax: number): number {
 if (!Number.isSafeInteger(exclusiveMax) || exclusiveMax < 1 || exclusiveMax > 0x100000000) throw new RangeError('Invalid random range');
 const range = 0x100000000;
 const limit = range - (range % exclusiveMax);
 const sample = new Uint32Array(1);
 do { crypto.getRandomValues(sample); } while (sample[0] >= limit);
 return sample[0] % exclusiveMax;
}
export function nextChoice(difficulty: Difficulty): { signal: ChoiceSignal; delayMs: number } {
 const signals = levelSignals[difficulty];
 return { signal: signals[randomInt(signals.length)], delayMs: MIN_SIGNAL_DELAY_MS + randomInt(MAX_SIGNAL_DELAY_MS - MIN_SIGNAL_DELAY_MS + 1) };
}

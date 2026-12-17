import type { ArithmeticData } from '../utils/arithmetic';
import type { ChallengeData } from '../types/challenge';
import type { MemoryData } from '../types/memory';
import type { SwitchData } from '../types/switching';
import type { DecisionData } from '../types/decision';
import type { LogicData } from '../types/logic';
import type { ExerciseResult, Profile, ProgramState, ReactionData, ChoiceData, ImpulseData, PatternData, DetectData } from '../types';
const prefix = 'mind-performance:';
// Never replace unreadable or structurally invalid stored data with an empty fallback.
function compatible(value:unknown, example:unknown):boolean {
 if(Array.isArray(example))return Array.isArray(value);
 if(example && typeof example==='object'){
  if(!value || typeof value!=='object' || Array.isArray(value))return false;
  const expected=example as Record<string,unknown>, actual=value as Record<string,unknown>;
  // Existing versions may omit optional fields, but completed history must be an array.
  if(Array.isArray(expected.sessions)&&!Array.isArray(actual.sessions))return false;
  return true;
 }
 return typeof value===typeof example;
}
function read<T>(key: string, fallback: T): T { try { const value = localStorage.getItem(prefix + key); if(value===null)return fallback; const parsed:unknown=JSON.parse(value); return compatible(parsed,fallback)?parsed as T:fallback; } catch { return fallback; } }
function write<T>(key: string, value: T): boolean { try { const existing=localStorage.getItem(prefix + key); if(existing!==null && !compatible(JSON.parse(existing),value))return false; localStorage.setItem(prefix + key, JSON.stringify(value)); return true; } catch { return false; } }
const historyKeys=['arithmetic','complex-challenges','working-memory','switching','decisions','logic','detect-errors','patterns','impulse-control','choice-reaction','simple-reaction','program'];
function storageProblem():boolean {try { for(const key of historyKeys){const raw=localStorage.getItem(prefix+key);if(raw!==null&&!compatible(JSON.parse(raw),{sessions:[]}))return true;}const raw=localStorage.getItem(prefix+'results');if(raw!==null&&!Array.isArray(JSON.parse(raw)))return true;return false;}catch{return true;}}

export const storage = {
  hasStorageProblem: storageProblem,
  getArithmetic: () => read<ArithmeticData>('arithmetic', {active:null,sessions:[]}),
  saveArithmetic: (data:ArithmeticData) => write('arithmetic', data),
  getChallenges: () => read<ChallengeData>('complex-challenges', { active: null, sessions: [] }),
  saveChallenges: (data: ChallengeData) => write('complex-challenges', data),
  getMemory: () => read<MemoryData>('working-memory', { active: null, sessions: [] }),
  saveMemory: (data: MemoryData) => write('working-memory', data),
  getSwitching: () => read<SwitchData>('switching', { active: null, sessions: [] }),
  saveSwitching: (data: SwitchData) => write('switching', data),
  getDecisions: () => read<DecisionData>('decisions', { active: null, sessions: [] }),
  saveDecisions: (data: DecisionData) => write('decisions', data),
  getLogic: () => read<LogicData>('logic', { active: null, sessions: [] }),
  saveLogic: (data: LogicData) => write('logic', data),
  getDetect: () => read<DetectData>('detect-errors', { active: null, sessions: [] }),
  saveDetect: (data: DetectData) => write('detect-errors', data),
  getPatterns: () => read<PatternData>('patterns', { active: null, sessions: [] }),
  savePatterns: (data: PatternData) => write('patterns', data),
  getImpulse: () => read<ImpulseData>('impulse-control', { active: null, sessions: [] }),
  saveImpulse: (data: ImpulseData) => write('impulse-control', data),
  getChoice: () => read<ChoiceData>('choice-reaction', { active: null, sessions: [] }),
  saveChoice: (data: ChoiceData) => write('choice-reaction', data),
  getReaction: () => read<ReactionData>('simple-reaction', { active: null, sessions: [] }),
  saveReaction: (data: ReactionData) => write('simple-reaction', data),
  getProgram: () => read<ProgramState>('program', { startDate: null, moved: {}, sessions: [], active: null }),
  saveProgram: (program: ProgramState) => write('program', program),
  getProfile: () => read<Profile>('profile', { name: '', goal: '' }),
  saveProfile: (profile: Profile) => write('profile', profile),
  getStandaloneResults: () => read<ExerciseResult[]>('results', []),
  getResults: () => {
    const data = read<ReactionData>('simple-reaction', { active: null, sessions: [] });
    const sessions = [...data.sessions, ...(data.active ? [data.active] : [])];
    const attempts: ExerciseResult[] = sessions.flatMap(session => session.attempts.filter(a => a.reactionMs !== null).map(a => ({ id: a.id, exerciseId: 'reaction-signal', completedAt: a.completedAt, score: a.reactionMs!, durationSeconds: a.reactionMs! / 1000, difficulty: session.difficulty })));
    const choice = read<ChoiceData>('choice-reaction', { active: null, sessions: [] });
    const choiceResults: ExerciseResult[] = [...choice.sessions, ...(choice.active ? [choice.active] : [])].flatMap(session => session.attempts.filter(a => a.outcome === 'correct' && a.reactionMs !== null).map(a => ({ id: a.id, exerciseId: 'choice-reaction', completedAt: a.completedAt, score: a.reactionMs!, durationSeconds: a.reactionMs! / 1000, difficulty: session.difficulty })));
    const impulse = read<ImpulseData>('impulse-control', { active: null, sessions: [] });
    const impulseResults: ExerciseResult[] = [...impulse.sessions, ...(impulse.active ? [impulse.active] : [])].flatMap(session => session.attempts.filter(a => a.outcome === 'hit' && a.reactionMs !== null).map(a => ({id:a.id, exerciseId:'impulse-control', completedAt:a.completedAt, score:a.reactionMs!, durationSeconds:a.reactionMs!/1000, difficulty:session.level===1?'beginner':session.level===2?'intermediate':'advanced'})));
    const patterns = read<PatternData>('patterns', { active: null, sessions: [] });
    const patternResults: ExerciseResult[] = [...patterns.sessions, ...(patterns.active ? [patterns.active] : [])].flatMap(session => session.attempts.filter(a => a.correct).map(a => ({id:a.taskId + ':' + session.id, exerciseId:'pattern-search', completedAt:a.completedAt, score:Math.round(a.elapsedMs), durationSeconds:a.elapsedMs/1000, difficulty:session.tasks.find(t=>t.id===a.taskId)?.difficulty==='simple'?'beginner':session.tasks.find(t=>t.id===a.taskId)?.difficulty==='medium'?'intermediate':'advanced'})));
    const detection = read<DetectData>('detect-errors', { active: null, sessions: [] });
    const detectionResults: ExerciseResult[] = [...detection.sessions, ...(detection.active ? [detection.active] : [])].flatMap(session => session.attempts.filter(a => a.correct).map(a => ({id:session.id+':'+a.taskId,exerciseId:'detect-errors',completedAt:a.completedAt,score:Math.round(a.elapsedMs),durationSeconds:a.elapsedMs/1000,difficulty:session.tasks.find(t=>t.id===a.taskId)?.level===1?'beginner':session.tasks.find(t=>t.id===a.taskId)?.level===2?'intermediate':'advanced'})));
    const logic = read<LogicData>('logic', { active: null, sessions: [] });
    const logicResults: ExerciseResult[] = [...logic.sessions, ...(logic.active ? [logic.active] : [])].flatMap(session => session.attempts.filter(a => a.correct).map(a => ({id:session.id+':'+a.taskId,exerciseId:'logical-thinking',completedAt:a.completedAt,score:Math.round(a.elapsedMs),durationSeconds:a.elapsedMs/1000,difficulty:session.tasks.find(t=>t.id===a.taskId)?.level ?? 'beginner'})));
    const decisions = read<DecisionData>('decisions', { active: null, sessions: [] });
    const decisionResults: ExerciseResult[] = [...decisions.sessions, ...(decisions.active ? [decisions.active] : [])].flatMap(session => session.attempts.filter(a => !a.timedOut && a.actionId !== null).map(a => ({id:session.id+':'+a.scenarioId,exerciseId:'decisions-pressure',completedAt:a.completedAt,score:Math.round(a.elapsedMs),durationSeconds:a.elapsedMs/1000,difficulty:session.scenarios.find(s=>s.id===a.scenarioId)?.level===1?'beginner':session.scenarios.find(s=>s.id===a.scenarioId)?.level===2?'intermediate':'advanced'})));
    const switching = read<SwitchData>('switching', {active:null,sessions:[]});
    const switchResults:ExerciseResult[] = [...switching.sessions,...(switching.active?[switching.active]:[])].flatMap(session=>session.attempts.filter(a=>a.correct).map(a=>({id:session.id+':'+a.trialId,exerciseId:'switching-thinking',completedAt:a.completedAt,score:Math.round(a.elapsedMs),durationSeconds:a.elapsedMs/1000,difficulty:session.difficulty})));
    const memory=read<MemoryData>('working-memory',{active:null,sessions:[]});
    const memoryResults:ExerciseResult[]=[...memory.sessions,...(memory.active?[memory.active]:[])].flatMap(session=>session.attempts.filter(a=>a.correct&&!session.trials.find(t=>t.id===a.trialId)?.warmup).map(a=>({id:session.id+':'+a.trialId,exerciseId:'working-memory',completedAt:a.completedAt,score:Math.round(a.elapsedMs),durationSeconds:a.elapsedMs/1000,difficulty:session.difficulty})));
    const challenges=read<ChallengeData>('complex-challenges',{active:null,sessions:[]});
    const challengeResults:ExerciseResult[]=[...challenges.sessions,...(challenges.active?[challenges.active]:[])].flatMap(session=>session.results.filter(r=>r.stage===0).map(r=>({id:session.id+':reaction',exerciseId:'complex-challenges',completedAt:r.completedAt??session.completedAt??session.startedAt,score:Math.round(r.elapsedMs),durationSeconds:r.elapsedMs/1000,difficulty:session.scenario.difficulty})));
    return [...challengeResults, ...memoryResults, ...switchResults, ...read<ExerciseResult[]>('results', []), ...attempts, ...choiceResults, ...impulseResults, ...patternResults, ...detectionResults, ...logicResults, ...decisionResults].sort((a,b) => a.completedAt.localeCompare(b.completedAt));
  },
  saveResult: (result: ExerciseResult) => write('results', [...read<ExerciseResult[]>('results', []), result]),
};

import type { ExerciseResult, Profile, ProgramState, ReactionData } from '../types';
const prefix = 'mind-performance:';
function read<T>(key: string, fallback: T): T { try { const value = localStorage.getItem(prefix + key); return value ? JSON.parse(value) as T : fallback; } catch { return fallback; } }
function write<T>(key: string, value: T): boolean { try { localStorage.setItem(prefix + key, JSON.stringify(value)); return true; } catch { return false; } }
export const storage = {
  getReaction: () => read<ReactionData>('simple-reaction', { active: null, sessions: [] }),
  saveReaction: (data: ReactionData) => write('simple-reaction', data),
  getProgram: () => read<ProgramState>('program', { startDate: null, moved: {}, sessions: [], active: null }),
  saveProgram: (program: ProgramState) => write('program', program),
  getProfile: () => read<Profile>('profile', { name: '', goal: '' }),
  saveProfile: (profile: Profile) => write('profile', profile),
  getResults: () => {
    const data = read<ReactionData>('simple-reaction', { active: null, sessions: [] });
    const sessions = [...data.sessions, ...(data.active ? [data.active] : [])];
    const attempts: ExerciseResult[] = sessions.flatMap(session => session.attempts.filter(a => a.reactionMs !== null).map(a => ({ id: a.id, exerciseId: 'reaction-signal', completedAt: a.completedAt, score: a.reactionMs!, durationSeconds: a.reactionMs! / 1000, difficulty: session.difficulty })));
    return [...read<ExerciseResult[]>('results', []), ...attempts].sort((a,b) => a.completedAt.localeCompare(b.completedAt));
  },
  saveResult: (result: ExerciseResult) => write('results', [...read<ExerciseResult[]>('results', []), result]),
};

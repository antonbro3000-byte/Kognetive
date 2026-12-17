import type { ExerciseResult, Profile, ProgramState } from '../types';
const prefix = 'mind-performance:';
function read<T>(key: string, fallback: T): T { try { const value = localStorage.getItem(prefix + key); return value ? JSON.parse(value) as T : fallback; } catch { return fallback; } }
function write<T>(key: string, value: T): boolean { try { localStorage.setItem(prefix + key, JSON.stringify(value)); return true; } catch { return false; } }
export const storage = {
  getProgram: () => read<ProgramState>('program', { startDate: null, moved: {}, sessions: [], active: null }),
  saveProgram: (program: ProgramState) => write('program', program),
  getProfile: () => read<Profile>('profile', { name: '', goal: '' }),
  saveProfile: (profile: Profile) => write('profile', profile),
  getResults: () => read<ExerciseResult[]>('results', []),
  saveResult: (result: ExerciseResult) => write('results', [...read<ExerciseResult[]>('results', []), result]),
};

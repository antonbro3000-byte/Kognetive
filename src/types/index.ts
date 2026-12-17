export type Skill = 'reaction' | 'focus' | 'logic' | 'memory' | 'analysis' | 'decision';
export type Difficulty = 'beginner' | 'intermediate' | 'advanced';
export interface ExerciseResult { id: string; exerciseId: string; completedAt: string; score: number; durationSeconds: number; difficulty: Difficulty }
export interface ExerciseModule {
  id: string;
  title: string;
  description: string;
  skill: Skill;
  instructions: string[];
  difficulties: Difficulty[];
  parameters: Record<string, string | number | boolean>;
  scoring: { description: string; calculate: (input: unknown) => number };
  getHistory: () => ExerciseResult[];
}
export interface Profile { name: string; goal: string }

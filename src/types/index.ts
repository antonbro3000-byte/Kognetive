export type Skill = 'reaction' | 'focus' | 'logic' | 'memory' | 'analysis' | 'decision';
export type Difficulty = 'beginner' | 'intermediate' | 'advanced';
export interface ExerciseResult { id: string; exerciseId: string; completedAt: string; score: number; durationSeconds: number; difficulty: Difficulty }
export interface ExerciseModule {
  id: string;
  title: string;
  description: string;
  skill: Skill;
  instructions: string[];
  difficulties: (Difficulty | 'hard')[];
  parameters: Record<string, string | number | boolean>;
  scoring: { description: string; calculate: (input: unknown) => number };
  getHistory: () => ExerciseResult[];
}
export interface Profile { name: string; goal: string }

export interface SessionRecord { id: string; planId?: string; title: string; completedAt: string; elapsedSeconds: number; source: 'timer' | 'manual' }
export interface ActiveSession { planId?: string; title: string; elapsedSeconds: number; runningSince: number | null }
export interface ProgramState { startDate: string | null; moved: Record<string, string>; sessions: SessionRecord[]; active: ActiveSession | null }

export interface ReactionAttempt { id: string; number: number; completedAt: string; reactionMs: number | null; falseStart: boolean }
export interface ReactionSession { id: string; difficulty: Difficulty; target: number; startedAt: string; completedAt: string | null; attempts: ReactionAttempt[] }
export interface ReactionData { active: ReactionSession | null; sessions: ReactionSession[] }

export type ChoiceSignal = 'red' | 'green' | 'blue' | 'yellow';
export type ChoiceAction = 'left' | 'right' | 'center' | 'extra';
export type ChoiceOutcome = 'correct' | 'incorrect' | 'missed' | 'early';
export interface ChoiceAttempt { id: string; stage: 'practice' | 'main'; number: number; signal: ChoiceSignal; action: ChoiceAction | null; outcome: ChoiceOutcome; reactionMs: number | null; completedAt: string }
export interface ChoiceSession { id: string; difficulty: Difficulty; startedAt: string; completedAt: string | null; practice: ChoiceAttempt[]; attempts: ChoiceAttempt[] }
export interface ChoiceData { active: ChoiceSession | null; sessions: ChoiceSession[] }

export type ImpulseLevel = 1 | 2 | 3 | 4;
export type ImpulseOutcome = 'hit' | 'omission' | 'commission' | 'inhibition';
export interface ImpulseAttempt { id: string; stage: 'practice' | 'main'; number: number; color: 'green' | 'red'; go: boolean; outcome: ImpulseOutcome; reactionMs: number | null; completedAt: string; reversed: boolean }
export interface ImpulseSession { id: string; level: ImpulseLevel; reverseMode: boolean; switchAcknowledged: boolean; startedAt: string; completedAt: string | null; practicePlan: boolean[]; mainPlan: boolean[]; practice: ImpulseAttempt[]; attempts: ImpulseAttempt[] }
export interface ImpulseData { active: ImpulseSession | null; sessions: ImpulseSession[] }

export type PatternKind = 'number' | 'arithmetic' | 'letters' | 'visual' | 'combined';
export type PatternDifficulty = 'simple' | 'medium' | 'hard';
export interface PatternFigure { shape: 'circle' | 'square' | 'triangle' | 'diamond'; color: 'lime' | 'blue' | 'coral' | 'yellow'; size: 'small' | 'large'; position: 'left' | 'center' | 'right' }
export interface PatternOption { id: string; text?: string; figure?: PatternFigure }
export interface PatternTask { id: string; kind: PatternKind; difficulty: PatternDifficulty; prompt: string; sequence: string[] | PatternFigure[]; options: PatternOption[]; correctId: string; explanation: string; hint: string; timeLimitMs: number }
export interface PatternAttempt { taskId: string; selectedId: string | null; correct: boolean; timedOut: boolean; elapsedMs: number; hintUsed: boolean; completedAt: string }
export interface PatternSession { id: string; startedAt: string; completedAt: string | null; tasks: PatternTask[]; attempts: PatternAttempt[]; phase: 'question' | 'paused' | 'feedback'; remainingMs: number; runningSince: number | null; hintUsed: boolean }
export interface PatternData { active: PatternSession | null; sessions: PatternSession[]; seen?: string[] }

export type DetectMode = 'odd' | 'error' | 'contradiction' | 'filter';
export interface DetectOption { id: string; label: string; figure?: PatternFigure }
export interface DetectTask { id: string; mode: DetectMode; level: 1 | 2 | 3; prompt: string; context: string[]; options: DetectOption[]; correctIds: string[]; multiple: boolean; explanation: string; timeLimitMs: number }
export interface DetectAttempt { taskId: string; selectedIds: string[]; correct: boolean; timedOut: boolean; skipped: boolean; elapsedMs: number; falsePositives: number; missedRelevant: number; completedAt: string }
export interface DetectSession { id: string; startedAt: string; completedAt: string | null; tasks: DetectTask[]; attempts: DetectAttempt[]; phase: 'question' | 'paused' | 'feedback'; remainingMs: number; runningSince: number | null; selectedIds: string[] }
export interface DetectData { active: DetectSession | null; sessions: DetectSession[] }

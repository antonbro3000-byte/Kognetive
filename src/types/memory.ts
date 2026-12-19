import type { Difficulty } from './index';
export type MemoryMode='forward'|'reverse'|'updating'|'nback'|'combined';
export type MemoryContent='digits'|'letters'|'positions'|'nback';
export interface MemoryTrial {id:string;content:MemoryContent;sequence:string[];expected:string[];warmup:boolean}
export interface MemoryAttempt {trialId:string;response:string[];correct:boolean;correctElements:number;errors:number;elapsedMs:number;completedAt:string}
export interface MemorySession {id:string;mode:MemoryMode;difficulty:Difficulty;startedAt:string;completedAt:string|null;practice:MemoryTrial[];trials:MemoryTrial[];practiceAttempts:MemoryAttempt[];attempts:MemoryAttempt[];stage:'practice'|'main';phase:'intro'|'show'|'answer'|'feedback'|'practiceDone'|'paused';pausedFrom:'show'|'answer'|null;displayIndex:number;remainingMs:number;answerElapsedMs:number;runningSince:number|null}
export interface MemoryData {active:MemorySession|null;sessions:MemorySession[]}

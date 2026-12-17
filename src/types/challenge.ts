import type { Difficulty } from './index';
export type ChallengeSide='left'|'right';
export interface ChallengeOption {id:string;label:string;consequence:string;ratings:[number,number,number,number];reasons:[string,string,string,string]}
export interface ChallengeScenario {id:string;version:number;title:string;difficulty:Difficulty;context:string;sequence:string;analysisItems:[{label:string;value:number},{label:string;value:number},{label:string;value:number}];decisionSituation:string;decisionInformation:string[];decisionOptions:ChallengeOption[];finalLimitMs:number}
export type ChallengePhase='briefing'|'between'|'waiting'|'signal'|'show'|'question'|'switchNotice'|'paused';
export interface ChallengeStageResult {stage:number;elapsedMs:number;completedAt?:string;correct?:boolean;response?:string;falseStarts?:number;ratings?:[number,number,number,number];consequence?:string;switchAnswers?:{response:ChallengeSide;correct:boolean;elapsedMs:number}[];timedOut?:boolean;finalMemoryCorrect?:boolean;finalAnalysisCorrect?:boolean}
export interface ChallengeSession {id:string;scenario:ChallengeScenario;startedAt:string;completedAt:string|null;stage:number;phase:ChallengePhase;pausedFrom:ChallengePhase|null;results:ChallengeStageResult[];falseStarts:number;displayIndex:number;switchAnswers:{response:ChallengeSide;correct:boolean;elapsedMs:number}[];draft:string;finalChoice:string;remainingMs:number;elapsedMs:number;runningSince:number|null}
export interface ChallengeData {active:ChallengeSession|null;sessions:ChallengeSession[]}

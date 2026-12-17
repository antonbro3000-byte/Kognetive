import type { Difficulty } from './index';
export type SwitchMode='rule'|'categories'|'priority'|'unexpected'|'dual';
export type Side='left'|'right';
export type SwitchRule='color'|'shape'|'parity'|'magnitude'|'size'|'redCircle'|'blueSquare';
export interface SwitchStimulus {color:'red'|'blue';shape:'circle'|'square';size:'small'|'large';number:number}
export interface SwitchTrial {id:string;number:number;block:number;rule:SwitchRule;previousRule:SwitchRule|null;switchTrial:boolean;stimulus:SwitchStimulus;correct:Side;oldAnswer:Side|null}
export interface SwitchAttempt {trialId:string;response:Side|null;correct:boolean;timedOut:boolean;elapsedMs:number;completedAt:string}
export interface SwitchSession {id:string;mode:SwitchMode;difficulty:Difficulty;startedAt:string;completedAt:string|null;trials:SwitchTrial[];attempts:SwitchAttempt[];phase:'notice'|'question'|'paused'|'feedback';remainingMs:number;runningSince:number|null}
export interface SwitchData {active:SwitchSession|null;sessions:SwitchSession[]}

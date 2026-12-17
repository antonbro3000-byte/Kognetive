export type LogicKind = 'deduction' | 'conditional' | 'constraints' | 'causality' | 'elimination';
export type LogicLevel = 'beginner' | 'intermediate' | 'advanced';
export type LogicClaim =
 | {type:'implication';from:number;to:number;fromValue?:boolean;toValue?:boolean}
 | {type:'fact';property:number;value:boolean}
 | {type:'ordering';order:string[]}
 | {type:'comparison';first:number;second:number;relation:'less'|'greater'}
 | {type:'unsupported'}
 | {type:'object';name:string};
export type LogicConstraint = {type:'before';a:string;b:string}|{type:'at';a:string;slot:number};
export type LogicEvidence =
 | {kind:'deduction';properties:string[];implications:[number,number][]}
 | {kind:'conditional';properties:string[];implications:[number,number][];observed:{property:number;value:boolean}[]}
 | {kind:'constraints';objects:string[];constraints:LogicConstraint[]}
 | {kind:'causality';samples:{label:string;enabled:boolean;count:number}[]}
 | {kind:'elimination';objects:{name:string;color:string;material:string;mark:string}[];clues:{attribute:'color'|'material'|'mark';value:string;not?:boolean}[]};
export interface LogicOption {id:string;label:string;claim:LogicClaim}
export interface LogicTask {id:string;template?:string;kind:LogicKind;level:LogicLevel;prompt:string;context:string[];options:LogicOption[];correctId:string;explanation:string;hint:string;timeLimitMs:number;evidence:LogicEvidence}
export interface LogicAttempt {taskId:string;selectedId:string|null;correct:boolean;timedOut:boolean;elapsedMs:number;hintUsed:boolean;completedAt:string}
export interface LogicSession {id:string;startedAt:string;completedAt:string|null;tasks:LogicTask[];attempts:LogicAttempt[];phase:'question'|'paused'|'feedback';remainingMs:number;runningSince:number|null;hintUsed:boolean}
export interface LogicData {active:LogicSession|null;sessions:LogicSession[]}

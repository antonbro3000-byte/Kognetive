export type DecisionKind='time'|'resources'|'competing'|'incomplete'|'change'|'reliability'|'consequences';
export type DecisionCriterion='problem'|'limits'|'choice'|'consequences';
export interface DecisionRating {points:0|1|2;reason:string}
export interface DecisionAction {id:string;label:string;consequence:string;ratings:Record<DecisionCriterion,DecisionRating>}
export interface DecisionScenario {id:string;kind:DecisionKind;level:1|2|3;title:string;situation:string;information:string[];constraints:string[];actions:DecisionAction[];analysis:string;timeLimitMs:number}
export interface DecisionAttempt {scenarioId:string;actionId:string|null;timedOut:boolean;elapsedMs:number;reasoning:string;completedAt:string}
export interface DecisionSession {id:string;startedAt:string;completedAt:string|null;scenarios:DecisionScenario[];attempts:DecisionAttempt[];phase:'question'|'paused'|'feedback';remainingMs:number;runningSince:number|null;selectedId:string|null;reasoning:string}
export interface DecisionData {active:DecisionSession|null;sessions:DecisionSession[]}

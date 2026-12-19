import type { Skill } from './index';
export interface AnalyticsSession {
 id:string;exerciseId:string;title:string;skill:Skill|null;variant:string;difficulty:string;comparisonId?:string;completedAt:string;startedAt:string;wallMs:number|null;
 tasks:number;correct:number|null;graded:number;errors:number;accuracyEligible:boolean;reactionMs:number|null;reactionSum:number;reactionCount:number;reactionSamples?:{completedAt:string;ms:number}[];
 points:number|null;pointsMax:number|null;answerMs:number|null;details?:{label:string;value:string}[];levels:Record<string,number>;notes:string[];
}
export interface AnalyticsProgram {id:string;title:string;completedAt:string;source:'timer'|'manual';durationMs:number|null}

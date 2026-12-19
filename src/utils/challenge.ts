import type { ChallengeScenario, ChallengeSession, ChallengeSide, ChallengeStageResult } from '../types/challenge';
export const stageNames=['Реакция на сигнал','Выбор действия','Рабочая память','Анализ информации','Ситуационное решение','Переключение правила','Финальное задание'] as const;
export const ratingNames=['Главная проблема','Ограничения','Рациональность','Последствия'] as const;
export const challengeDifficulty={beginner:'Начальный',intermediate:'Средний',advanced:'Продвинутый'} as const;
export const displayDuration=1400;
export const signalDelay=2000;
export function maxItem(s:ChallengeScenario){return s.analysisItems.reduce((a,b)=>a.value>b.value?a:b);}
export function scoreFinal(s:ChallengeScenario,draft:string,choice:string){return {memory:draft===s.sequence.slice(-2),analysis:choice===maxItem(s).label};}
export function switchCorrect(index:number):ChallengeSide{return index===0?'left':'right';}
export function switchOldAnswer():ChallengeSide{return 'left';}
export function resultFor(s:ChallengeSession,stage:number){return s.results.find(r=>r.stage===stage);}
export function decisionScore(r:ChallengeStageResult|undefined){return r?.ratings?.reduce((a,b)=>a+b,0)??null;}

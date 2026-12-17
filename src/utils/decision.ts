import { extraDecisionScenarios } from '../data/extraDecisionScenarios';
import { scenarioTemplate } from '../data/decisionScenarios';
import type { DecisionAction, DecisionCriterion, DecisionKind, DecisionScenario, DecisionSession } from '../types/decision';
import { randomInt } from './choiceReaction';
const criteria:DecisionCriterion[]=['problem','limits','choice','consequences'];
type Random=(max:number)=>number;
function shuffle<T>(items:T[],random:Random):T[]{const arr=[...items];for(let i=arr.length-1;i>0;i--){const j=random(i+1);[arr[i],arr[j]]=[arr[j],arr[i]];}return arr;}
export function scoreAction(action:DecisionAction){return criteria.reduce((sum,key)=>sum+action.ratings[key].points,0);}
export function generateDecisionSession(random:Random=randomInt,used:DecisionScenario[]=[]):DecisionScenario[]{
 const taken=new Set(used.map(s=>s.id));const pool=(kind:DecisionKind)=>{const extras=extraDecisionScenarios.filter(s=>s.kind===kind&&!taken.has(s.id));return extras.length?extras:Array.from({length:48},(_,i)=>scenarioTemplate(kind,i)).filter(s=>!taken.has(s.id));};
 const easy:DecisionKind[]=['time','competing'],medium:DecisionKind[]=['resources','incomplete','reliability'],hard:DecisionKind[]=['change','consequences'];
 const availableMedium=shuffle(medium.filter(k=>pool(k).length>0),random),availableHard=shuffle(hard.filter(k=>pool(k).length>0),random);
 if(easy.some(k=>!pool(k).length)||availableMedium.length<2||!availableHard.length)throw new Error('Не удалось подобрать новые сценарии.');
 const kinds=[...shuffle(easy,random),...availableMedium.slice(0,2),availableHard[0]];const times=[40000,50000,60000,75000,90000];
 return kinds.map((kind,i)=>{const choices=pool(kind),chosen=choices[random(choices.length)];taken.add(chosen.id);return {...chosen,actions:shuffle(chosen.actions,random),timeLimitMs:times[i]};});
}
export function decisionStats(session:DecisionSession){
 const graded=session.attempts.flatMap(a=>{const scenario=session.scenarios.find(s=>s.id===a.scenarioId),action=scenario?.actions.find(x=>x.id===a.actionId);return !a.timedOut&&scenario&&action?[{attempt:a,scenario,action}]:[];});
 const totals=Object.fromEntries(criteria.map(key=>[key,graded.reduce((sum,x)=>sum+x.action.ratings[key].points,0)])) as Record<DecisionCriterion,number>;
 return {total:session.attempts.length,graded:graded.length,timeouts:session.attempts.filter(a=>a.timedOut).length,qualityPoints:graded.reduce((sum,x)=>sum+scoreAction(x.action),0),qualityMax:graded.length*8,averageMs:graded.length?graded.reduce((sum,x)=>sum+x.attempt.elapsedMs,0)/graded.length:null,totals};
}

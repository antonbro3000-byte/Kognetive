// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LogicalThinking } from '../src/pages/LogicalThinking';
import { storage } from '../src/services/storage';
import type { LogicClaim, LogicEvidence, LogicKind, LogicLevel, LogicSession } from '../src/types/logic';
import { booleanModels, entails, generateLogicSession, generateLogicTask, logicStats, orderingFits, permutations } from '../src/utils/logic';
const seeded=(seed:number)=>(n:number)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n;};
const makeSession=():LogicSession=>{const tasks=generateLogicSession(seeded(42));return {id:'run',startedAt:'2026-01-01',completedAt:null,tasks,attempts:[],phase:'paused',remainingMs:tasks[0].timeLimitMs,runningSince:null,hintUsed:false};};
const mount=()=>render(<MemoryRouter><LogicalThinking/></MemoryRouter>);
beforeEach(()=>{localStorage.clear();vi.useFakeTimers();});afterEach(()=>{cleanup();vi.restoreAllMocks();vi.useRealTimers();});
function independentEntails(e:LogicEvidence,c:LogicClaim):boolean{
 if((e.kind==='deduction'||e.kind==='conditional')&&(c.type==='implication'||c.type==='fact')){
  const possible:number[]=[];for(let mask=0;mask<2**e.properties.length;mask++){const bit=(i:number)=>!!(mask&(1<<i));if(!e.implications.every(([a,b])=>!bit(a)||bit(b)))continue;if(e.kind==='conditional'&&!e.observed.every(o=>bit(o.property)===o.value))continue;possible.push(mask);}
  expect(possible.length).toBeGreaterThan(0);return possible.every(mask=>c.type==='implication'?!(mask&(1<<c.from))||!!(mask&(1<<c.to)):Boolean(mask&(1<<c.property))===c.value);
 }
 if(e.kind==='constraints'&&c.type==='ordering')return e.constraints.every(rule=>rule.type==='at'?c.order[rule.slot-1]===rule.a:c.order.indexOf(rule.a)<c.order.indexOf(rule.b));
 if(e.kind==='causality'&&c.type==='comparison')return c.relation==='less'?e.samples[c.first].count<e.samples[c.second].count:e.samples[c.first].count>e.samples[c.second].count;
 if(e.kind==='elimination'&&c.type==='object'){const object=e.objects.find(o=>o.name===c.name);return !!object&&e.clues.every(clue=>object[clue.attribute]===clue.value);}
 return false;
}
describe('Проверяемые логические задачи',()=>{
 it('checks fixed examples for all five types',()=>{
  const deduction:LogicEvidence={kind:'deduction',properties:['A','B','C'],implications:[[0,1],[1,2]]};
  expect(entails(deduction,{type:'implication',from:0,to:2})).toBe(true);expect(entails(deduction,{type:'implication',from:2,to:0})).toBe(false);
  const conditional:LogicEvidence={kind:'conditional',properties:['X','Y'],implications:[[0,1]],observed:[{property:1,value:false}]};
  expect(entails(conditional,{type:'fact',property:0,value:false})).toBe(true);expect(entails({...conditional,observed:[{property:1,value:true}]},{type:'fact',property:0,value:true})).toBe(false);
  const constraints:LogicEvidence={kind:'constraints',objects:['A','B','C'],constraints:[{type:'at',a:'A',slot:1},{type:'before',a:'B',b:'C'}]};
  expect(permutations(constraints.objects).filter(order=>orderingFits(order,constraints.objects,constraints.constraints))).toEqual([['A','B','C']]);
  const causal:LogicEvidence={kind:'causality',samples:[{label:'1',enabled:true,count:3},{label:'2',enabled:false,count:5}]};
  expect(entails(causal,{type:'comparison',first:0,second:1,relation:'less'})).toBe(true);expect(entails(causal,{type:'unsupported'})).toBe(false);
  const elimination:LogicEvidence={kind:'elimination',objects:[{name:'A',color:'blue',material:'metal',mark:'circle'},{name:'B',color:'blue',material:'wood',mark:'square'}],clues:[{attribute:'color',value:'blue'},{attribute:'material',value:'metal'}]};
  expect(entails(elimination,{type:'object',name:'A'})).toBe(true);expect(entails(elimination,{type:'object',name:'B'})).toBe(false);
 });
 it('validates every problem type at every level across many generated examples',()=>{
  const kinds:LogicKind[]=['deduction','conditional','constraints','causality','elimination'];const levels:LogicLevel[]=['beginner','intermediate','advanced'];
  for(let seed=1;seed<=100;seed++)for(const kind of kinds)for(const level of levels){const t=generateLogicTask(kind,level,0,seeded(seed));expect(t.context.length).toBeGreaterThan(0);expect(t.hint.length).toBeGreaterThan(0);expect(t.explanation.length).toBeGreaterThan(10);const trueOptions=t.options.filter(o=>independentEntails(t.evidence,o.claim));expect(trueOptions).toHaveLength(1);expect(trueOptions[0].id).toBe(t.correctId);expect(t.options.filter(o=>entails(t.evidence,o.claim))).toHaveLength(1);if(t.evidence.kind==='constraints'){const e=t.evidence;expect(permutations(e.objects).filter(p=>orderingFits(p,e.objects,e.constraints))).toHaveLength(1);}if(t.evidence.kind==='conditional'||t.evidence.kind==='deduction')expect(booleanModels(t.evidence).length).toBeGreaterThan(0);}
 });
 it('never infers an inverse or causal conclusion without supporting evidence',()=>{const t=generateLogicTask('causality','advanced',0,seeded(23));expect(t.options.filter(o=>o.claim.type==='unsupported').every(o=>!entails(t.evidence,o.claim))).toBe(true);const e:LogicEvidence={kind:'deduction',properties:['А','Б','В'],implications:[[0,1],[1,2]]};expect(entails(e,{type:'implication',from:0,to:2})).toBe(true);expect(entails(e,{type:'implication',from:2,to:0})).toBe(false);});
 it('creates 10 tasks with 3/3/4 progression and two of every type',()=>{for(let seed=1;seed<=60;seed++){const tasks=generateLogicSession(seeded(seed));expect(tasks).toHaveLength(10);expect(tasks.map(t=>t.level)).toEqual([...Array(3).fill('beginner'),...Array(3).fill('intermediate'),...Array(4).fill('advanced')]);for(const kind of ['deduction','conditional','constraints','causality','elimination'])expect(tasks.filter(t=>t.kind===kind)).toHaveLength(2);}});
});
describe('Логическое мышление: сессия',()=>{
 it('saves hint and correct answer once with explanation',()=>{const s=makeSession();storage.saveLogic({active:s,sessions:[]});mount();fireEvent.click(screen.getByText('Продолжить'));act(()=>vi.advanceTimersByTime(1500));fireEvent.click(screen.getByText('Подсказка'));const answer=s.tasks[0].options.find(o=>o.id===s.tasks[0].correctId)!;const button=screen.getByRole('button',{name:new RegExp(answer.label.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'))});act(()=>{button.click();button.click();});expect(storage.getLogic().active!.attempts).toHaveLength(1);expect(storage.getLogic().active!.attempts[0]).toMatchObject({correct:true,hintUsed:true,timedOut:false,elapsedMs:1500});expect(screen.getByText(s.tasks[0].explanation)).toBeTruthy();});
 it('records a timeout without inventing a response',()=>{const s=makeSession();storage.saveLogic({active:s,sessions:[]});mount();fireEvent.click(screen.getByText('Продолжить'));act(()=>vi.advanceTimersByTime(s.tasks[0].timeLimitMs+200));expect(storage.getLogic().active!.attempts[0]).toMatchObject({correct:false,timedOut:true,selectedId:null});expect(screen.getByText('Время вышло',{selector:'strong'})).toBeTruthy();});
 it('pauses on blur and restores the remaining time after reload',()=>{const s=makeSession();storage.saveLogic({active:s,sessions:[]});const view=mount();fireEvent.click(screen.getByText('Продолжить'));act(()=>vi.advanceTimersByTime(2000));fireEvent.blur(window);expect(storage.getLogic().active!.remainingMs).toBe(s.remainingMs-2000);view.unmount();act(()=>vi.advanceTimersByTime(50000));mount();expect(screen.getByText('Пауза')).toBeTruthy();expect(storage.getLogic().active!.remainingMs).toBe(s.remainingMs-2000);});
 it('saves the completed 10-task session and computes metrics',()=>{const s=makeSession();s.attempts=s.tasks.slice(0,9).map(t=>({taskId:t.id,selectedId:t.correctId,correct:true,timedOut:false,elapsedMs:1000,hintUsed:false,completedAt:'2026-01-01'}));s.remainingMs=s.tasks[9].timeLimitMs;storage.saveLogic({active:s,sessions:[]});mount();fireEvent.click(screen.getByText('Продолжить'));const task=s.tasks[9];const option=task.options.find(o=>o.id===task.correctId)!;fireEvent.click(screen.getByText(option.label));fireEvent.click(screen.getByText('Посмотреть итоги'));expect(storage.getLogic().active).toBeNull();expect(storage.getLogic().sessions).toHaveLength(1);expect(logicStats(storage.getLogic().sessions[0])).toMatchObject({total:10,correct:10,errors:0,timeouts:0});});
 it('pauses on storage failure and permits retry',()=>{const s=makeSession();storage.saveLogic({active:s,sessions:[]});mount();fireEvent.click(screen.getByText('Продолжить'));const write=vi.spyOn(storage,'saveLogic').mockReturnValueOnce(false);fireEvent.click(screen.getByText('Подсказка'));expect(screen.getByText('Пауза')).toBeTruthy();write.mockRestore();fireEvent.click(screen.getByText('Повторить сохранение'));expect(storage.getLogic().active).toMatchObject({phase:'paused',hintUsed:true});});
});

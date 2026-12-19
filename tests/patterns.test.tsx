// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { PatternSearch } from '../src/pages/PatternSearch';
import { storage } from '../src/services/storage';
import { generatePatternSession, optionLabel, patternStats, patternFingerprint } from '../src/utils/patterns';
import type { PatternFigure, PatternSession } from '../src/types';
const seeded=(seed:number)=>(n:number)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n;};
const makeSession=():PatternSession=>{const tasks=generatePatternSession(seeded(42));return {id:'run',startedAt:'2026-01-01',completedAt:null,tasks,attempts:[],phase:'paused',remainingMs:tasks[0].timeLimitMs,runningSince:null,hintUsed:false};};
const mount=()=>render(<MemoryRouter><PatternSearch/></MemoryRouter>);
beforeEach(()=>{localStorage.clear();vi.useFakeTimers();});
afterEach(()=>{cleanup();vi.restoreAllMocks();vi.useRealTimers();});
describe('Генератор закономерностей',()=>{
 it('produces at least 100 unique problems per kind and difficulty across successive sessions',()=>{
  const random=seeded(9876);const used:ReturnType<typeof generatePatternSession>=[];const fingerprints=new Set<string>();
  for(let i=0;i<110;i++){const next=generatePatternSession(random,used);for(const task of next){const key=patternFingerprint(task);expect(fingerprints.has(key)).toBe(false);fingerprints.add(key);}used.push(...next);}
  for(const difficulty of ['simple','medium','hard'])for(const kind of ['number','arithmetic','letters','visual','combined'])expect(used.filter(t=>t.kind===kind&&t.difficulty===difficulty)).toHaveLength(110);
 });
 it('does not reuse visible numeric sequences across the two numeric categories',()=>{
  const used:ReturnType<typeof generatePatternSession>=[], seen=new Set<string>(),rand=seeded(2026);for(let i=0;i<110;i++){const batch=generatePatternSession(rand,used);for(const task of batch.filter(t=>t.kind==='number'||t.kind==='arithmetic')){const visible=JSON.stringify(task.sequence);expect(seen.has(visible)).toBe(false);seen.add(visible);}used.push(...batch);}expect(seen.size).toBe(660);
 });
 it('recognises that distinct numeric sequences can still use the same multiplier',()=>{
  const rand=seeded(923),used:ReturnType<typeof generatePatternSession>=[],multipliers:number[]=[];for(let i=0;i<3;i++){const batch=generatePatternSession(rand,used),t=batch.find(t=>t.kind==='number'&&t.difficulty==='simple')!;const values=t.sequence.map(Number);multipliers.push(values[1]/values[0]);used.push(...batch);}expect(new Set(multipliers).size).toBeLessThan(3);expect(new Set(used.filter(t=>t.kind==='number'&&t.difficulty==='simple').map(t=>JSON.stringify(t.sequence))).size).toBe(3);
 });
 it('avoids old tasks even when the random source always returns the same value',()=>{
  const random=()=>0;const first=generatePatternSession(random);const second=generatePatternSession(random,first);const seen=new Set(first.map(patternFingerprint));expect(second.every(t=>!seen.has(patternFingerprint(t)))).toBe(true);
 });
 it('creates 15 problems in five-per-level order and validates unique answers and options across seeds',()=>{
  for(let seed=1;seed<=150;seed++){const tasks=generatePatternSession(seeded(seed));expect(tasks).toHaveLength(15);
   for(const [idx,difficulty] of ['simple','medium','hard'].entries()) {const group=tasks.slice(idx*5,idx*5+5);expect(group.every(t=>t.difficulty===difficulty)).toBe(true);expect(new Set(group.map(t=>t.kind)).size).toBe(5);}
   for(const task of tasks){const labels=task.options.map(optionLabel);expect(labels.length).toBeGreaterThanOrEqual(3);expect(labels.length).toBeLessThanOrEqual(4);expect(new Set(labels).size).toBe(labels.length);expect(task.options.filter(o=>o.id===task.correctId)).toHaveLength(1);expect(task.explanation.length).toBeGreaterThan(10);
    const correct=task.options.find(o=>o.id===task.correctId)!;
    if(task.kind==='number'){const n=task.sequence.map(Number);const ratios=n.slice(1).map((v,i)=>v/n[i]);const expected=task.difficulty==='hard'?ratios[ratios.length-2]:ratios[0];expect(Number(correct.text)).toBe(n[n.length-1]*expected);}
    if(task.kind==='arithmetic'){const n=task.sequence.map(Number);const diffs=n.slice(1).map((v,i)=>v-n[i]);const change=diffs[1]-diffs[0];expect(Number(correct.text)).toBe(n[n.length-1]+diffs[diffs.length-1]+change);}
    if(task.kind==='letters'){const n=(task.sequence as string[]).map(s=>s.charCodeAt(0));const diffs=n.slice(1).map((v,i)=>v-n[i]);const step=task.difficulty==='hard'?diffs[diffs.length-2]:diffs[0];expect(correct.text!.charCodeAt(0)).toBe(n[n.length-1]+step);}
    if(task.kind==='visual'||task.kind==='combined'){const seq=task.sequence as PatternFigure[];const f=correct.figure!;if(task.kind==='visual'){const axis=task.difficulty==='simple'?'shape':task.difficulty==='medium'?'color':'position';expect(f[axis]).toBe(seq[seq.length-3][axis]);}else {const shapePeriod=task.difficulty==='simple'?2:3;const colorPeriod=task.difficulty==='simple'?3:task.difficulty==='medium'?2:4;expect(f.shape).toBe(seq[seq.length-shapePeriod].shape);expect(f.color).toBe(seq[seq.length-colorPeriod].color);if(task.difficulty==='hard')expect(f.size).toBe(seq[seq.length-2].size);}}
   }
  }
 });
});
describe('Сессия закономерностей',()=>{
 it('uses persisted session history to avoid repeats after reopening',()=>{
  const previous=makeSession();previous.completedAt='2026-01-02';storage.savePatterns({active:null,sessions:[previous]});mount();fireEvent.click(screen.getByText('Начать'));
  const current=storage.getPatterns().active!;const old=new Set(previous.tasks.map(patternFingerprint));expect(current.tasks).toHaveLength(15);expect(current.tasks.every(t=>!old.has(patternFingerprint(t)))).toBe(true);
 });
 it('keeps issued sequences after restart, including when the active session predates the ledger',()=>{
  const previous=makeSession();storage.savePatterns({active:previous,sessions:[]});const view=mount();fireEvent.click(screen.getByRole('button',{name:'Начать заново'}));fireEvent.click(screen.getByRole('button',{name:'Да, начать заново'}));const saved=storage.getPatterns();expect(saved.active).toBeNull();expect(saved.seen).toEqual(expect.arrayContaining(previous.tasks.map(patternFingerprint)));view.unmount();mount();fireEvent.click(screen.getByText('Начать'));const next=storage.getPatterns().active!;const oldNumbers=new Set(previous.tasks.filter(t=>t.kind==='number'||t.kind==='arithmetic').map(t=>JSON.stringify(t.sequence)));expect(next.tasks.filter(t=>t.kind==='number'||t.kind==='arithmetic').every(t=>!oldNumbers.has(JSON.stringify(t.sequence)))).toBe(true);
 });
 it('preserves the issued-sequence ledger after a completed session',()=>{
  const s=makeSession(),seen=s.tasks.map(patternFingerprint);s.attempts=s.tasks.map(t=>({taskId:t.id,selectedId:t.correctId,correct:true,timedOut:false,elapsedMs:1,hintUsed:false,completedAt:'2026-01-01'}));s.phase='feedback';storage.savePatterns({active:s,sessions:[],seen});mount();fireEvent.click(screen.getByText('Посмотреть итоги'));expect(storage.getPatterns().seen).toEqual(seen);
 });
 it('persists hint and answer exactly once and shows the explanation',()=>{
  const s=makeSession();storage.savePatterns({active:s,sessions:[]});mount();fireEvent.click(screen.getByText('Продолжить'));
  act(()=>vi.advanceTimersByTime(1200));fireEvent.click(screen.getByText('Подсказка'));expect(storage.getPatterns().active?.hintUsed).toBe(true);
  const correct=s.tasks[0].options.find(o=>o.id===s.tasks[0].correctId)!;const button=screen.getByRole('button',{name:new RegExp(`Вариант .*${optionLabel(correct)}`)});
  act(()=>{button.click();button.click();});const saved=storage.getPatterns().active!;expect(saved.attempts).toHaveLength(1);expect(saved.attempts[0]).toMatchObject({correct:true,hintUsed:true,timedOut:false});expect(screen.getByText(s.tasks[0].explanation)).toBeTruthy();
 });
 it('records a timeout and shows the correct answer, with no phantom answer',()=>{
  const s=makeSession();storage.savePatterns({active:s,sessions:[]});mount();fireEvent.click(screen.getByText('Продолжить'));act(()=>vi.advanceTimersByTime(s.tasks[0].timeLimitMs+200));const result=storage.getPatterns().active!.attempts[0];expect(result).toMatchObject({correct:false,timedOut:true,selectedId:null});expect(screen.getByText('Время вышло',{selector:'strong'})).toBeTruthy();
 });
 it('pauses on focus loss, restores remaining time and does not count time while paused',()=>{
  const s=makeSession();storage.savePatterns({active:s,sessions:[]});const view=mount();fireEvent.click(screen.getByText('Продолжить'));act(()=>vi.advanceTimersByTime(2000));fireEvent.blur(window);const left=storage.getPatterns().active!.remainingMs;expect(left).toBe(s.tasks[0].timeLimitMs-2000);view.unmount();act(()=>vi.advanceTimersByTime(50000));mount();expect(screen.getByText('Пауза')).toBeTruthy();expect(storage.getPatterns().active!.remainingMs).toBe(left);fireEvent.click(screen.getByText('Продолжить'));expect(storage.getPatterns().active!.phase).toBe('question');
 });
 it('saves the last answer and final session across remounts',()=>{
  const s=makeSession();s.attempts=s.tasks.slice(0,14).map(t=>({taskId:t.id,selectedId:t.correctId,correct:true,timedOut:false,elapsedMs:1000,hintUsed:false,completedAt:'2026-01-01'}));s.remainingMs=s.tasks[14].timeLimitMs;storage.savePatterns({active:s,sessions:[]});mount();fireEvent.click(screen.getByText('Продолжить'));
  const task=s.tasks[14];const option=task.options.find(o=>o.id===task.correctId)!;fireEvent.click(screen.getByRole('button',{name:new RegExp(`Вариант .*${optionLabel(option)}`)}));
  expect(storage.getPatterns().active?.attempts).toHaveLength(15);fireEvent.click(screen.getByText('Посмотреть итоги'));expect(storage.getPatterns().active).toBeNull();expect(storage.getPatterns().sessions).toHaveLength(1);expect(screen.getByText('Итоговая аналитика')).toBeTruthy();
 });
 it('pauses the clock if saving a hint fails, and can retry without losing it',()=>{
  const s=makeSession();storage.savePatterns({active:s,sessions:[]});mount();fireEvent.click(screen.getByText('Продолжить'));
  const write=vi.spyOn(storage,'savePatterns').mockReturnValueOnce(false);fireEvent.click(screen.getByText('Подсказка'));
  expect(screen.getByText('Пауза')).toBeTruthy();expect(screen.getByRole('alert')).toBeTruthy();
  write.mockRestore();fireEvent.click(screen.getByText('Повторить сохранение'));expect(storage.getPatterns().active?.hintUsed).toBe(true);expect(storage.getPatterns().active?.phase).toBe('paused');
 });
 it('calculates errors, timeouts, hints and per-type accuracy independently',()=>{
  const s=makeSession();s.attempts=[{taskId:s.tasks[0].id,selectedId:'a',correct:true,timedOut:false,elapsedMs:2000,hintUsed:true,completedAt:''},{taskId:s.tasks[1].id,selectedId:'b',correct:false,timedOut:false,elapsedMs:1000,hintUsed:false,completedAt:''},{taskId:s.tasks[2].id,selectedId:null,correct:false,timedOut:true,elapsedMs:45000,hintUsed:false,completedAt:''}];const stats=patternStats(s);expect(stats).toMatchObject({correct:1,total:3,errors:1,timeouts:1,hints:1,totalMs:48000});expect(stats.byKind[s.tasks[0].kind]).toEqual({correct:1,total:1});
 });
});

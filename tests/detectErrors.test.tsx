// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { DetectErrors } from '../src/pages/DetectErrors';
import { storage } from '../src/services/storage';
import { detectStats, evaluateDetect, generateDetectSession, detectFingerprint, generateDetectTask } from '../src/utils/detectErrors';
import type { DetectSession, DetectTask } from '../src/types';
const seeded=(seed:number)=>(n:number)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n;};
const session=():DetectSession=>{const tasks=generateDetectSession(seeded(42));return {id:'run',startedAt:'2026-01-01',completedAt:null,tasks,attempts:[],phase:'paused',remainingMs:tasks[0].timeLimitMs,runningSince:null,selectedIds:[]};};
const mount=()=>render(<MemoryRouter><DetectErrors/></MemoryRouter>);
beforeEach(()=>{localStorage.clear();vi.useFakeTimers();});afterEach(()=>{cleanup();vi.restoreAllMocks();vi.useRealTimers();});
describe('Генератор задач',()=>{
 it('varies the rule families, not just the ordering',()=>{
  const kinds=[1,2,3] as const;
  for(const level of kinds){const prompts=new Set(Array.from({length:150},(_,i)=>generateDetectTask('odd',level,0,seeded(i+1)).prompt.replace(/на \d+ без остатка/,'на N без остатка').replace(/форму: [^.]+/,'форму: X').replace(/цвета: [^.]+/,'цвета: X').replace(/(маленькие|большие)/,'РАЗМЕР')));expect(prompts.size).toBeGreaterThanOrEqual(3);}
 });
 it('avoids repeated task content over 100 successive sessions',()=>{
  const used:DetectTask[]=[];const seen=new Set<string>();const random=seeded(987654);
  for(let i=0;i<100;i++){const batch=generateDetectSession(random,used);for(const task of batch){const fp=detectFingerprint(task);expect(seen.has(fp)).toBe(false);seen.add(fp);}used.push(...batch);}
  for(const mode of ['odd','error','contradiction','filter'])for(const level of [1,2,3])expect(used.filter(t=>t.mode===mode&&t.level===level)).toHaveLength(100);
 });
 it('ignores option and statement ordering when detecting duplicates',()=>{
  const tasks=generateDetectSession(seeded(18));const regular=tasks.find(t=>t.mode==='odd')!;expect(detectFingerprint({...regular,prompt:'Другая формулировка',options:[...regular.options].reverse()})).toBe(detectFingerprint(regular));
  const contradiction=tasks.find(t=>t.mode==='contradiction')!;const reordered=contradiction.context.map(s=>s.replace(/^\d+\. /,'')).reverse().map((s,i)=>`${i+1}. ${s}`);expect(detectFingerprint({...contradiction,context:reordered})).toBe(detectFingerprint(contradiction));
 });
 it('finds alternatives even when the random source repeats',()=>{const first=generateDetectSession(()=>0);const next=generateDetectSession(()=>0,first);const seen=new Set(first.map(detectFingerprint));expect(next.every(t=>!seen.has(detectFingerprint(t)))).toBe(true);});
 it('generates 12 tasks with three levels and one of each mode per level',()=>{
  for(let seed=1;seed<=300;seed++){const tasks=generateDetectSession(seeded(seed));expect(tasks).toHaveLength(12);for(let level=1;level<=3;level++){const group=tasks.filter(t=>t.level===level);expect(group).toHaveLength(4);expect(new Set(group.map(t=>t.mode)).size).toBe(4);}
   for(const task of tasks){expect(new Set(task.options.map(o=>o.id)).size).toBe(task.options.length);expect(task.options.filter(o=>task.correctIds.includes(o.id))).toHaveLength(task.correctIds.length);expect(task.correctIds.length).toBeGreaterThan(0);expect(task.explanation.length).toBeGreaterThan(10);
    if(task.mode==='odd'&&task.level===1){const divisor=Number(task.prompt.match(/на (\d+)/)?.[1]);const odd=task.options.filter(o=>{const n=Number(o.label);return task.prompt.includes('делятся')?n%divisor!==0:task.prompt.includes('квадратами')?!Number.isInteger(Math.sqrt(n)):n%2===0;});expect(odd.map(o=>o.id)).toEqual(task.correctIds);}
    if(task.mode==='odd'&&task.level===3){const correct=task.options.find(o=>task.correctIds.includes(o.id))!;const axis=task.prompt.includes('форму')?'shape':task.prompt.includes('цвета')?'color':'size';expect(task.options.filter(o=>o.figure?.[axis]===correct.figure?.[axis]).map(o=>o.id)).toEqual(task.correctIds);}
    if(task.mode==='error'&&task.level===1){const incorrect=task.options.filter(o=>{const match=o.label.match(/(\d+) \+ (\d+) = (\d+)/)!;return Number(match[1])+Number(match[2])!==Number(match[3]);});expect(incorrect.map(o=>o.id)).toEqual(task.correctIds);}
    if(task.mode==='error'&&task.level===3){const incorrect=task.options.filter(o=>{const m=o.label.match(/(\d+) шт\. × (\d+) ₽ = (\d+) ₽/)!;return Number(m[1])*Number(m[2])!==Number(m[3]);});expect(incorrect.map(o=>o.id)).toEqual(task.correctIds);}
    if(task.mode==='contradiction'){const correct=task.options.find(o=>task.correctIds.includes(o.id))!;const [a,b]=correct.label.match(/\d+/g)!.map(Number);const first=task.context[a-1].replace(/^\d+\. /,'');const second=task.context[b-1].replace(/^\d+\. /,'');expect(first.replace(' не ',' ')).toBe(second.replace(' не ',' '));expect(first.includes(' не ')).not.toBe(second.includes(' не '));}
    if(task.mode==='filter'){const needed=task.options.filter(o=>/^(Количество единиц|Цена одной единицы|Стоимость доставки|Скидка на заказ):/.test(o.label));expect(needed.map(o=>o.id).sort()).toEqual([...task.correctIds].sort());expect(task.multiple).toBe(true);}
   }
  }
 });
});
describe('Оценка и сессия',()=>{
 it('respects persisted history when starting a new series',()=>{const previous=session();previous.completedAt='2026-01-02';storage.saveDetect({active:null,sessions:[previous]});mount();fireEvent.click(screen.getByText('Начать'));const active=storage.getDetect().active!;const seen=new Set(previous.tasks.map(detectFingerprint));expect(active.tasks.every(t=>!seen.has(detectFingerprint(t)))).toBe(true);});
 it('counts false positives, missing required facts, skips and correctness independently',()=>{
  const task=generateDetectSession(seeded(12)).find(t=>t.mode==='filter')!;const bad=task.options.find(o=>!task.correctIds.includes(o.id))!.id;
  expect(evaluateDetect(task,task.correctIds,'answered',5000)).toMatchObject({correct:true,falsePositives:0,missedRelevant:0,skipped:false});
  expect(evaluateDetect(task,[task.correctIds[0],bad],'answered',5000)).toMatchObject({correct:false,falsePositives:1,missedRelevant:task.correctIds.length-1,skipped:false});
  expect(evaluateDetect(task,[bad],'timeout',task.timeLimitMs)).toMatchObject({correct:false,falsePositives:0,missedRelevant:task.correctIds.length,skipped:true,timedOut:true,selectedIds:[]});
  expect(evaluateDetect(task,[],'skip',2000)).toMatchObject({skipped:true,timedOut:false});
 });
 it('persists selections, submits once and shows explanation for a wrong answer',()=>{
  const s=session();storage.saveDetect({active:s,sessions:[]});mount();fireEvent.click(screen.getByText('Продолжить'));
  const task=s.tasks[0],bad=task.options.find(o=>!task.correctIds.includes(o.id))!;const button=screen.getByRole('button',{name:bad.label});fireEvent.click(button);expect(storage.getDetect().active?.selectedIds).toEqual([bad.id]);act(()=>vi.advanceTimersByTime(1200));const submit=screen.getByText('Проверить');act(()=>{submit.click();submit.click();});const saved=storage.getDetect().active!;expect(saved.attempts).toHaveLength(1);expect(saved.attempts[0]).toMatchObject({correct:false,falsePositives:1,skipped:false});expect(screen.getByText(task.explanation)).toBeTruthy();
 });
 it('allows multiple facts and counts only confirmed false selections',()=>{
  const s=session();const filter=s.tasks.find(t=>t.mode==='filter')!;s.tasks=[filter,...s.tasks.filter(t=>t.id!==filter.id)];s.remainingMs=filter.timeLimitMs;storage.saveDetect({active:s,sessions:[]});mount();fireEvent.click(screen.getByText('Продолжить'));
  const bad=filter.options.find(o=>!filter.correctIds.includes(o.id))!;fireEvent.click(screen.getByRole('button',{name:bad.label}));fireEvent.click(screen.getByRole('button',{name:bad.label}));
  for(const id of filter.correctIds)fireEvent.click(screen.getByRole('button',{name:filter.options.find(o=>o.id===id)!.label}));
  fireEvent.click(screen.getByText('Проверить'));expect(storage.getDetect().active!.attempts[0]).toMatchObject({correct:true,falsePositives:0,missedRelevant:0});
 });
 it('pauses after a storage failure and restores the pending choice on retry',()=>{
  const s=session();storage.saveDetect({active:s,sessions:[]});mount();fireEvent.click(screen.getByText('Продолжить'));
  const write=vi.spyOn(storage,'saveDetect').mockReturnValueOnce(false);fireEvent.click(screen.getByRole('button',{name:s.tasks[0].options[0].label}));expect(screen.getByText('Пауза')).toBeTruthy();
  write.mockRestore();fireEvent.click(screen.getByText('Повторить сохранение'));expect(storage.getDetect().active?.selectedIds).toEqual([s.tasks[0].options[0].id]);expect(storage.getDetect().active?.phase).toBe('paused');
 });
 it('times out once, ignores provisional choices and saves skipped state',()=>{
  const s=session();storage.saveDetect({active:s,sessions:[]});mount();fireEvent.click(screen.getByText('Продолжить'));const task=s.tasks[0];fireEvent.click(screen.getByRole('button',{name:task.options[0].label}));act(()=>vi.advanceTimersByTime(task.timeLimitMs+200));expect(storage.getDetect().active!.attempts[0]).toMatchObject({timedOut:true,skipped:true,selectedIds:[],falsePositives:0});expect(screen.getByText('Время вышло')).toBeTruthy();
 });
 it('preserves partial selection and time through pause and reload',()=>{
  const s=session();storage.saveDetect({active:s,sessions:[]});const view=mount();fireEvent.click(screen.getByText('Продолжить'));fireEvent.click(screen.getByRole('button',{name:s.tasks[0].options[0].label}));act(()=>vi.advanceTimersByTime(2000));fireEvent.blur(window);const saved=storage.getDetect().active!;expect(saved.remainingMs).toBe(s.tasks[0].timeLimitMs-2000);expect(saved.selectedIds).toHaveLength(1);view.unmount();act(()=>vi.advanceTimersByTime(50000));mount();expect(screen.getByText('Пауза')).toBeTruthy();expect(storage.getDetect().active?.remainingMs).toBe(saved.remainingMs);
 });
 it('reports separate mode statistics and includes skips in contradiction accuracy',()=>{
  const s=session();const contradiction=s.tasks.filter(t=>t.mode==='contradiction');const filter=s.tasks.find(t=>t.mode==='filter')!;const bad=filter.options.find(o=>!filter.correctIds.includes(o.id))!.id;
  s.attempts=[evaluateDetect(contradiction[0],contradiction[0].correctIds,'answered',1000),evaluateDetect(contradiction[1],[],'skip',3000),evaluateDetect(filter,[bad],'answered',5000)];const stats=detectStats(s);expect(stats.byMode.contradiction).toMatchObject({total:2,correct:1,accuracy:50,skips:1,meanMs:2000});expect(stats.byMode.filter).toMatchObject({falsePositives:1,missedRelevant:filter.correctIds.length});expect(stats).toMatchObject({total:3,correct:1,skips:1,falsePositives:1});
 });
 it('stores the final result and session',()=>{
  const s=session();s.attempts=s.tasks.slice(0,11).map((t:DetectTask)=>evaluateDetect(t,t.correctIds,'answered',1000));s.remainingMs=s.tasks[11].timeLimitMs;storage.saveDetect({active:s,sessions:[]});mount();fireEvent.click(screen.getByText('Продолжить'));fireEvent.click(screen.getByText('Пропустить'));expect(storage.getDetect().active!.attempts).toHaveLength(12);fireEvent.click(screen.getByText('Посмотреть итоги'));expect(storage.getDetect().active).toBeNull();expect(storage.getDetect().sessions).toHaveLength(1);expect(screen.getByText('Итоговая аналитика')).toBeTruthy();
 });
});

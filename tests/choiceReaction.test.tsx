// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ChoiceReaction } from '../src/pages/ChoiceReaction';
import { storage } from '../src/services/storage';
import type { ChoiceAction, ChoiceAttempt, ChoiceSession, ChoiceSignal, Difficulty } from '../src/types';
import { choiceStats, judge, unlocked, nextChoice, randomInt } from '../src/utils/choiceReaction';

const signals: ChoiceSignal[]=['red','green','blue','yellow'];
const actions: ChoiceAction[]=['left','right','center','extra'];
const actionNames=['Левая','Правая','Центральная','Дополнительная'];
const labels=['Красный','Зелёный','Синий','Жёлтый'];
const makeAttempt=(outcome:ChoiceAttempt['outcome'],number=1):ChoiceAttempt=>({id:`a${number}`,stage:'main',number,signal:'red',action:outcome==='missed'?null:'left',outcome,reactionMs:outcome==='correct'?200:null,completedAt:'2026-01-01T00:00:00Z'});
const complete=(difficulty:Difficulty, correct:number, id:string):ChoiceSession=>({id,difficulty,startedAt:'2026-01-01',completedAt:'2026-01-02',practice:[],attempts:Array.from({length:30},(_,i)=>makeAttempt(i<correct?'correct':'incorrect',i+1))});
const renderPage=()=>render(<MemoryRouter><ChoiceReaction/></MemoryRouter>);
const advance=(ms:number)=>act(()=>vi.advanceTimersByTime(ms));
const mockRandom=(...values:number[])=>{ let index=0; return vi.spyOn(crypto,'getRandomValues').mockImplementation((array)=>{ (array as Uint32Array)[0]=values[index++ % values.length]; return array; }); };
beforeEach(()=>{localStorage.clear();vi.useFakeTimers();});
afterEach(()=>{cleanup();vi.restoreAllMocks();vi.useRealTimers();});

describe('Реакция с выбором',()=>{
 it('selects independent colors and both delay boundaries without forced alternation',()=>{
  mockRandom(0,0,0,8500,1,0,1,8500);
  expect(nextChoice('beginner')).toEqual({signal:'red',delayMs:1500});
  expect(nextChoice('beginner')).toEqual({signal:'red',delayMs:10000});
  expect(nextChoice('beginner')).toEqual({signal:'green',delayMs:1500});
  expect(nextChoice('beginner')).toEqual({signal:'green',delayMs:10000});
 });
 it('rejects biased random samples instead of applying modulo to the incomplete range',()=>{
  mockRandom(0xffffffff,2);expect(randomInt(3)).toBe(2);
 });
 it('does not show the signal before a ten-second delay',()=>{
  mockRandom(1,8500);renderPage();fireEvent.click(screen.getByText('Начать'));
  advance(9999);expect(screen.getByText('Жди сигнал')).toBeTruthy();
  expect(screen.queryByText('Зелёный',{selector:'.choice-signal'})).toBeNull();
  advance(20);expect(screen.getByText('Зелёный',{selector:'.choice-signal'})).toBeTruthy();
 });
 it('requires two consecutive accurate series on each previous level',()=>{
  const b=(n:number,id:string)=>complete('beginner',n,id);const m=(n:number,id:string)=>complete('intermediate',n,id);
  expect(unlocked('beginner',[])).toBe(true);expect(unlocked('intermediate',[b(24,'1')])).toBe(false);
  expect(unlocked('intermediate',[b(24,'1'),b(23,'2'),b(24,'3')])).toBe(false);
  expect(unlocked('intermediate',[b(24,'1'),b(24,'2'),b(1,'3')])).toBe(true);
  expect(unlocked('advanced',[b(30,'1'),b(30,'2'),m(24,'3'),m(24,'4')])).toBe(true);
 });
 it('keeps three practice attempts out of the main statistics',()=>{
  mockRandom(0);renderPage();fireEvent.click(screen.getByText('Начать'));
  for(let i=0;i<3;i++){advance(1516);fireEvent.click(screen.getByText('Левая'));expect(screen.getByText('Верно')).toBeTruthy();fireEvent.click(screen.getByText('Следующая попытка'));}
  const session=storage.getChoice().active!;expect(session.practice).toHaveLength(3);expect(session.attempts).toHaveLength(0);expect(choiceStats(session.attempts).accuracy).toBeNull();
  expect(screen.getByText('ОСНОВНАЯ 1 / 30')).toBeTruthy();
 });
 it('registers timeout, early action, double clicks, and persists a paused session',()=>{
  mockRandom(0);const view=renderPage();fireEvent.click(screen.getByText('Начать'));
  const left=screen.getByText('Левая');act(()=>{left.click();left.click();});expect(storage.getChoice().active?.practice).toHaveLength(1);expect(storage.getChoice().active?.practice[0].outcome).toBe('early');
  fireEvent.click(screen.getByText('Следующая попытка'));advance(1516+4000);expect(storage.getChoice().active?.practice[1].outcome).toBe('missed');
  fireEvent.click(screen.getByText('Следующая попытка'));fireEvent.blur(window);advance(10000);expect(storage.getChoice().active?.practice).toHaveLength(2);
  view.unmount();renderPage();expect(screen.getByText('Пауза')).toBeTruthy();fireEvent.click(screen.getByText('Продолжить'));expect(screen.getByText('Жди сигнал')).toBeTruthy();
 });
 it('finishes and saves the main series once without including practice',()=>{
  mockRandom(0);const practice=Array.from({length:3},(_,i)=>({...makeAttempt('correct',i+1),stage:'practice' as const}));
  storage.saveChoice({active:{id:'run',difficulty:'beginner',startedAt:'2026-01-01',completedAt:null,practice,attempts:Array.from({length:29},(_,i)=>makeAttempt('correct',i+1))},sessions:[]});
  renderPage();fireEvent.click(screen.getByText('Продолжить'));advance(1516);fireEvent.click(screen.getByText('Левая'));
  expect(storage.getChoice().sessions).toHaveLength(1);expect(storage.getChoice().sessions[0].attempts).toHaveLength(30);expect(storage.getChoice().active).toBeNull();
  fireEvent.click(screen.getByText('Посмотреть итоги'));expect(screen.getByText('Итоговая аналитика')).toBeTruthy();expect(choiceStats(storage.getChoice().sessions[0].attempts).accuracy).toBe(100);
 });
 it.each(signals.flatMap((signal,i)=>actions.map((action,j)=>({signal,action,i,j}))))('evaluates $signal and $action correctly in UI',({signal,action,i,j})=>{
  const practice=Array.from({length:3},(_,k)=>({...makeAttempt('correct',k+1),stage:'practice' as const}));
  storage.saveChoice({active:{id:'run',difficulty:'advanced',startedAt:'2026-01-01',completedAt:null,practice,attempts:[]},sessions:[]});
  mockRandom(i,0);renderPage();fireEvent.click(screen.getByText('Продолжить'));
  // Delay is mocked to the lower boundary, then a frame renders the cue.
  advance(1516);expect(screen.getByText(labels[i])).toBeTruthy();fireEvent.click(screen.getByText(actionNames[j]));
  const attempt=storage.getChoice().active!.attempts[0];expect(attempt.signal).toBe(signal);expect(attempt.action).toBe(action);expect(attempt.outcome).toBe(judge(signal,action,100));
 });
});

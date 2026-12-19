// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ImpulseControl } from '../src/pages/ImpulseControl';
import { storage } from '../src/services/storage';
import type { ImpulseAttempt, ImpulseLevel, ImpulseSession } from '../src/types';
import { goCounts, impulseOutcome, impulseStats, makePlan } from '../src/utils/impulse';

const attempt=(go:boolean,pressed:boolean,i:number,stage:'practice'|'main'='main'):ImpulseAttempt=>({id:String(i),stage,number:i+1,color:go?'green':'red',go,outcome:impulseOutcome(go,pressed),reactionMs:pressed?200:null,completedAt:'2026-01-01',reversed:false});
const session=(go:boolean, options:Partial<ImpulseSession>={}):ImpulseSession=>({id:'run',level:1,reverseMode:false,switchAcknowledged:false,startedAt:'2026-01-01',completedAt:null,practicePlan:[true,true,true,true,false],mainPlan:Array(40).fill(go),practice:Array.from({length:5},(_,i)=>attempt(true,true,i,'practice')),attempts:[],...options});
const mount=(s:ImpulseSession)=>{storage.saveImpulse({active:s,sessions:[]});return render(<MemoryRouter><ImpulseControl/></MemoryRouter>);};
const advance=(ms:number)=>act(()=>vi.advanceTimersByTime(ms));
beforeEach(()=>{localStorage.clear();vi.useFakeTimers();vi.spyOn(crypto,'getRandomValues').mockImplementation(array=>{(array as Uint32Array)[0]=0;return array;});});
afterEach(()=>{cleanup();vi.restoreAllMocks();vi.useRealTimers();});
describe('Контроль импульсов',()=>{
 it.each([[true,true,'hit'],[true,false,'omission'],[false,true,'commission'],[false,false,'inhibition']] as const)('classifies Go=%s pressed=%s as %s',(go,pressed,outcome)=>{expect(impulseOutcome(go,pressed)).toBe(outcome);});
 it('generates exactly the level proportions with shuffled order',()=>{for(const level of [1,2,3,4] as ImpulseLevel[]){const p=makePlan(40,goCounts[level],n=>n-1);expect(p.filter(Boolean)).toHaveLength(goCounts[level]);expect(p).toHaveLength(40);} expect(makePlan(5,4,()=>0)).toEqual([true,true,true,false,true]);});
 it('counts inhibition accuracy and times from correct Go only',()=>{const trials=[attempt(true,true,1),attempt(true,false,2),attempt(false,true,3),attempt(false,false,4)];expect(impulseStats(trials)).toMatchObject({hits:1,omissions:1,commissions:1,inhibited:1,noGo:2,inhibitionAccuracy:50,averageMs:200,completed:4});expect(impulseStats([]).inhibitionAccuracy).toBeNull();});
 it('records a correct inhibition when no response occurs, excluding practice',()=>{mount(session(false));fireEvent.click(screen.getByText('Продолжить'));advance(520);expect(screen.getByLabelText('Красный круг')).toBeTruthy();advance(1200);expect(storage.getImpulse().active?.attempts[0].outcome).toBe('inhibition');expect(impulseStats(storage.getImpulse().active!.attempts)).toMatchObject({inhibited:1,commissions:0,inhibitionAccuracy:100});});
 it('records only one commission on repeated red clicks',()=>{mount(session(false));fireEvent.click(screen.getByText('Продолжить'));advance(520);const button=screen.getByText('Нажать');act(()=>{button.click();button.click();});expect(storage.getImpulse().active?.attempts).toHaveLength(1);expect(storage.getImpulse().active?.attempts[0].outcome).toBe('commission');});
 it('records a hit and a missed green correctly',()=>{mount(session(true));fireEvent.click(screen.getByText('Продолжить'));advance(520);fireEvent.click(screen.getByText('Нажать'));expect(storage.getImpulse().active?.attempts[0].outcome).toBe('hit');advance(450+520+1200);expect(storage.getImpulse().active?.attempts[1].outcome).toBe('omission');});
 it('does not score an interrupted signal and restores after reload',()=>{const view=mount(session(false));fireEvent.click(screen.getByText('Продолжить'));advance(520);fireEvent.blur(window);advance(3000);expect(storage.getImpulse().active?.attempts).toHaveLength(0);view.unmount();render(<MemoryRouter><ImpulseControl/></MemoryRouter>);expect(screen.getByText('Пауза')).toBeTruthy();fireEvent.click(screen.getByText('Продолжить'));advance(520+1200);expect(storage.getImpulse().active?.attempts[0].outcome).toBe('inhibition');});
 it('warns and waits for confirmation before reversing the rule at midpoint',()=>{mount(session(true,{reverseMode:true,attempts:Array.from({length:20},(_,i)=>attempt(true,true,i))}));fireEvent.click(screen.getByText('Продолжить'));expect(screen.getByText('Правило изменилось')).toBeTruthy();advance(5000);expect(storage.getImpulse().active?.attempts).toHaveLength(20);fireEvent.click(screen.getByText('Понятно, продолжить'));advance(520);expect(screen.getByLabelText('Красный круг')).toBeTruthy();fireEvent.click(screen.getByText('Нажать'));const a=storage.getImpulse().active!.attempts[20];expect(a).toMatchObject({color:'red',go:true,reversed:true,outcome:'hit'});});
 it('treats green as No-Go after the rule change and records successful restraint',()=>{
  mount(session(false,{reverseMode:true,switchAcknowledged:true,attempts:Array.from({length:20},(_,i)=>attempt(true,true,i))}));
  fireEvent.click(screen.getByText('Продолжить'));advance(520);expect(screen.getByLabelText('Зелёный круг')).toBeTruthy();advance(1200);
  expect(storage.getImpulse().active!.attempts[20]).toMatchObject({color:'green',go:false,reversed:true,outcome:'inhibition'});
 });
 it('stores practice separately and excludes it from measured results',()=>{
  mount(session(true,{practice:[],practicePlan:[true,true,true,true,false]}));fireEvent.click(screen.getByText('Продолжить'));advance(520);fireEvent.click(screen.getByText('Нажать'));
  expect(storage.getImpulse().active?.practice).toHaveLength(1);expect(storage.getImpulse().active?.attempts).toHaveLength(0);expect(impulseStats(storage.getImpulse().active!.attempts).completed).toBe(0);
 });
 it('uses a shorter response window on level four',()=>{mount(session(false,{level:4}));fireEvent.click(screen.getByText('Продолжить'));advance(272);expect(screen.getByLabelText('Красный круг')).toBeTruthy();advance(800);expect(storage.getImpulse().active?.attempts[0].outcome).toBe('inhibition');});
 it('saves the last trial and final series exactly once',()=>{mount(session(false,{attempts:Array.from({length:39},(_,i)=>attempt(true,true,i))}));fireEvent.click(screen.getByText('Продолжить'));advance(520+1200);expect(storage.getImpulse().active).toBeNull();expect(storage.getImpulse().sessions).toHaveLength(1);expect(storage.getImpulse().sessions[0].attempts).toHaveLength(40);advance(450);expect(screen.getByText('Итоговая аналитика')).toBeTruthy();});
});

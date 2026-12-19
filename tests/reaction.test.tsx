// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Reaction } from '../src/pages/Reaction';
import { storage } from '../src/services/storage';
import { reactionStats } from '../src/utils/reaction';

const renderPage=()=>render(<MemoryRouter><Reaction/></MemoryRouter>);
beforeEach(()=>{localStorage.clear();vi.useFakeTimers();vi.spyOn(Math,'random').mockReturnValue(0);});
afterEach(()=>{cleanup();vi.restoreAllMocks();vi.useRealTimers();});
function startBeginner(){fireEvent.click(screen.getByLabelText(/Начальный/));fireEvent.click(screen.getByText('Начать'));}
function advance(ms:number){act(()=>vi.advanceTimersByTime(ms));}
describe('Простая реакция',()=>{
 it('records an early click only once, preserves it on reload and pauses the unfinished attempt',()=>{
  const view=renderPage();startBeginner();
  const target=screen.getByRole('button',{name:/Приготовься —/});
  act(()=>{target.click();target.click();});
  expect(storage.getReaction().active?.attempts).toHaveLength(1);
  expect(storage.getReaction().active?.attempts[0].falseStart).toBe(true);
  fireEvent.click(screen.getByText('Следующая попытка'));
  view.unmount();renderPage();
  expect(screen.getByText('Пауза')).toBeTruthy();
  expect(storage.getReaction().active?.attempts).toHaveLength(1);
  fireEvent.click(screen.getByText('Продолжить'));
  expect(screen.getByText('Приготовься')).toBeTruthy();
 });
 it('measures only after the signal and saves the completed series once',()=>{
  renderPage();startBeginner();advance(1516);
  expect(screen.getByText('НАЖМИ СЕЙЧАС')).toBeTruthy();advance(250);
  const target=screen.getByText('НАЖМИ СЕЙЧАС');act(()=>{target.click();target.click();});
  expect(storage.getReaction().active?.attempts).toHaveLength(1);
  expect(storage.getReaction().active?.attempts[0].reactionMs).toBe(262);
  for(let i=1;i<10;i++){fireEvent.click(screen.getByText('Следующая попытка'));fireEvent.click(screen.getByRole('button',{name:/Приготовься —/}));}
  const data=storage.getReaction();expect(data.active).toBeNull();expect(data.sessions).toHaveLength(1);expect(data.sessions[0].attempts).toHaveLength(10);
  expect(reactionStats(data.sessions[0].attempts)).toMatchObject({completed:10,falseStarts:9,average:262,median:262,best:262,worst:262});
  fireEvent.click(screen.getByText('Посмотреть итоги'));
  expect(screen.getByText('9')).toBeTruthy();expect(screen.getByText('10 / 10')).toBeTruthy();
 });
 it('discards the interrupted trial on blur, including after a signal',()=>{
  renderPage();startBeginner();advance(1516);expect(screen.getByText('НАЖМИ СЕЙЧАС')).toBeTruthy();
  fireEvent.blur(window);expect(screen.getByText('Пауза')).toBeTruthy();
  advance(10000);expect(storage.getReaction().active?.attempts).toHaveLength(0);
  fireEvent.click(screen.getByText('Продолжить'));expect(screen.getByText('Приготовься')).toBeTruthy();
 });
 it('uses the selected level and keeps the signal hidden throughout the random delay',()=>{
  vi.mocked(Math.random).mockReturnValue(0.999999);renderPage();fireEvent.click(screen.getByLabelText(/Продвинутый/));fireEvent.click(screen.getByText('Начать'));
  expect(storage.getReaction().active?.target).toBe(30);advance(4990);expect(screen.queryByText('НАЖМИ СЕЙЧАС')).toBeNull();advance(30);expect(screen.getByText('НАЖМИ СЕЙЧАС')).toBeTruthy();
 });
 it.each([375, 1440])('accepts a pointer-generated click at viewport width %i', (width)=>{
  Object.defineProperty(window,'innerWidth',{configurable:true,value:width});
  renderPage();startBeginner();advance(1516);
  const button=screen.getByRole('button',{name:'Сигнал — нажми сейчас'});
  fireEvent.pointerDown(button,{pointerType:width===375?'touch':'mouse'});
  fireEvent.pointerUp(button,{pointerType:width===375?'touch':'mouse'});
  fireEvent.click(button);
  expect(storage.getReaction().active?.attempts).toHaveLength(1);
 });
 it('pauses when the document becomes hidden',()=>{
  renderPage();startBeginner();
  Object.defineProperty(document,'hidden',{configurable:true,value:true});
  fireEvent(document,new Event('visibilitychange'));
  expect(screen.getByText('Пауза')).toBeTruthy();
  expect(storage.getReaction().active?.attempts).toHaveLength(0);
  Object.defineProperty(document,'hidden',{configurable:true,value:false});
 });
 it('calculates median correctly and excludes false starts',()=>{
  const attempts=[100,400,200,300,null].map((ms,i)=>({id:String(i),number:i+1,completedAt:'',reactionMs:ms,falseStart:ms===null}));
  expect(reactionStats(attempts)).toMatchObject({average:250,median:250,best:100,worst:400,falseStarts:1,completed:5});
 });
});

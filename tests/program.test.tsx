// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { Program } from '../src/pages/Program';
import { Session } from '../src/pages/Session';
import { storage } from '../src/services/storage';
import { localDate, monday } from '../src/utils/program';

function app(initial = '/program') { return render(<MemoryRouter initialEntries={[initial]}><Routes><Route path="/program" element={<Program/>}/><Route path="/session" element={<Session/>}/></Routes></MemoryRouter>); }
beforeEach(()=>{localStorage.clear();});
afterEach(()=>{cleanup(); vi.useRealTimers();});
describe('programme persistence',()=>{
 it('persists start, rescheduled date and manual completion across remount',()=>{
  const view=app(); fireEvent.click(screen.getByText('Начать программу'));
  expect(storage.getProgram().startDate).toBe(monday());
  fireEvent.click(screen.getAllByText('Перенести')[0]);
  const date=screen.getByLabelText('Новая дата') as HTMLInputElement;
  fireEvent.change(date,{target:{value:'2030-05-01'}}); fireEvent.click(screen.getByText('Сохранить'));
  fireEvent.click(screen.getAllByText('Отметить')[0]);
  expect(storage.getProgram().moved['1-0']).toBe('2030-05-01');
  expect(storage.getProgram().sessions).toHaveLength(1);
  view.unmount(); app();
  expect(screen.getByText(/Перенесено с/)).toBeTruthy();
  expect(screen.getByText('1 / 48')).toBeTruthy();
  expect(screen.getByText('отмечено вручную', {exact:false})).toBeTruthy();
 });
 it('restores a paused timer after remount and records actual elapsed time once',()=>{
  vi.useFakeTimers(); vi.setSystemTime(new Date(2026,11,14,10));
  storage.saveProgram({startDate:monday(localDate()),moved:{},sessions:[],active:null});
  const view=app(); fireEvent.click(screen.getAllByText('Начать')[0]);
  act(()=>vi.advanceTimersByTime(125000)); fireEvent.click(screen.getByText('Пауза'));
  expect(storage.getProgram().active?.elapsedSeconds).toBe(125);
  view.unmount(); act(()=>vi.advanceTimersByTime(60000)); app('/session');
  expect(screen.getByLabelText('Осталось 27:55')).toBeTruthy();
  fireEvent.click(screen.getByText('Продолжить')); act(()=>vi.advanceTimersByTime(5000));
  fireEvent.click(screen.getByText('Завершить занятие'));
  expect(storage.getProgram().active).toBeNull();
  expect(storage.getProgram().sessions).toHaveLength(1);
  expect(storage.getProgram().sessions[0].elapsedSeconds).toBe(130);
  expect(storage.getProgram().sessions[0].planId).toBe('1-0');
 });
});

describe('reaction exercise',()=>{
 it('saves a real attempt and restores its history after remount', async()=>{
  const { Reaction } = await import('../src/pages/Reaction');
  vi.useFakeTimers(); vi.spyOn(Math,'random').mockReturnValue(0);
  const view=render(<MemoryRouter><Reaction/></MemoryRouter>);
  fireEvent.click(screen.getByText('Начать попытку'));
  act(()=>vi.advanceTimersByTime(2000));
  act(()=>vi.advanceTimersByTime(250));
  fireEvent.click(screen.getByText('НАЖМИ СЕЙЧАС'));
  expect(storage.getResults()).toHaveLength(1);
  expect(storage.getResults()[0].score).toBe(250);
  view.unmount(); render(<MemoryRouter><Reaction/></MemoryRouter>);
  expect(screen.getByText('250 мс')).toBeTruthy();
  vi.restoreAllMocks();
 });
});

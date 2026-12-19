// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Reaction } from '../src/pages/Reaction';
import { ChoiceReaction } from '../src/pages/ChoiceReaction';
import { ImpulseControl } from '../src/pages/ImpulseControl';
import { PatternSearch } from '../src/pages/PatternSearch';
import { DetectErrors } from '../src/pages/DetectErrors';
import { LogicalThinking } from '../src/pages/LogicalThinking';
import { DecisionsPressure } from '../src/pages/DecisionsPressure';
import { SwitchingThinking } from '../src/pages/SwitchingThinking';
import { WorkingMemory } from '../src/pages/WorkingMemory';
import { storage } from '../src/services/storage';

const examples=[
 ['Простая реакция',Reaction,storage.getReaction,storage.saveReaction,'Начать'],
 ['Реакция с выбором',ChoiceReaction,storage.getChoice,storage.saveChoice,'Начать'],
 ['Контроль импульсов',ImpulseControl,storage.getImpulse,storage.saveImpulse,'Начать'],
 ['Поиск закономерностей',PatternSearch,storage.getPatterns,storage.savePatterns,'Начать'],
 ['Поиск ошибок',DetectErrors,storage.getDetect,storage.saveDetect,'Начать'],
 ['Логическое мышление',LogicalThinking,storage.getLogic,storage.saveLogic,'Начать'],
 ['Решения под давлением',DecisionsPressure,storage.getDecisions,storage.saveDecisions,'Начать'],
 ['Переключение мышления',SwitchingThinking,storage.getSwitching,storage.saveSwitching,'Начать тренировку'],
 ['Рабочая память',WorkingMemory,storage.getMemory,storage.saveMemory,'К тренировочному примеру'],
] as const;
beforeEach(()=>{localStorage.clear();vi.useFakeTimers();});afterEach(()=>{cleanup();vi.restoreAllMocks();vi.useRealTimers();});

describe('Перезапуск тренажёров',()=>{
 it.each(examples)('%s: отмена сохраняет прогресс, подтверждение очищает только активную серию',(_name,Component,get,save,start)=>{
  let view=render(<MemoryRouter><Component/></MemoryRouter>);fireEvent.click(screen.getByRole('button',{name:start}));expect(get().active).toBeTruthy();view.unmount();
  const snapshot=get();const history={...snapshot.active!,id:'saved-history',completedAt:'2026-01-01T00:00:00Z'};expect((save as (d:unknown)=>boolean)({...snapshot,sessions:[history]})).toBe(true);
  view=render(<MemoryRouter><Component/></MemoryRouter>);const before=get().active;fireEvent.click(screen.getByRole('button',{name:'Начать заново'}));expect(screen.getByRole('dialog',{name:'Начать тренировку заново?'})).toBeTruthy();fireEvent.click(within(screen.getByRole('dialog')).getByRole('button',{name:'Отмена'}));expect(get().active?.id).toBe(before?.id);expect(get().sessions).toHaveLength(1);
  fireEvent.click(screen.getByRole('button',{name:'Начать заново'}));fireEvent.click(within(screen.getByRole('dialog')).getByRole('button',{name:'Да, начать заново'}));expect(get().active).toBeNull();expect(get().sessions).toHaveLength(1);expect(get().sessions[0].id).toBe('saved-history');act(()=>vi.advanceTimersByTime(20000));expect(get().active).toBeNull();expect(screen.getByRole('button',{name:start})).toBeTruthy();view.unmount();
 });
 it('pauses running countdown during confirmation and cancel leaves it paused',()=>{render(<MemoryRouter><DecisionsPressure/></MemoryRouter>);fireEvent.click(screen.getByRole('button',{name:'Начать'}));act(()=>vi.advanceTimersByTime(1000));fireEvent.click(screen.getByRole('button',{name:'Начать заново'}));const paused=storage.getDecisions().active!;expect(paused.phase).toBe('paused');act(()=>vi.advanceTimersByTime(100000));expect(storage.getDecisions().active?.remainingMs).toBe(paused.remainingMs);fireEvent.click(screen.getByRole('button',{name:'Отмена'}));expect(storage.getDecisions().active?.phase).toBe('paused');expect(storage.getDecisions().active?.attempts).toHaveLength(0);});
 it('does not discard progress if the reset cannot be saved, and supports retry',()=>{render(<MemoryRouter><DecisionsPressure/></MemoryRouter>);fireEvent.click(screen.getByRole('button',{name:'Начать'}));fireEvent.click(screen.getByRole('button',{name:'Начать заново'}));const id=storage.getDecisions().active!.id;const write=vi.spyOn(storage,'saveDecisions').mockReturnValueOnce(false);fireEvent.click(screen.getByRole('button',{name:'Да, начать заново'}));expect(screen.getByRole('alert').textContent).toContain('Прогресс не удалён');expect(storage.getDecisions().active?.id).toBe(id);write.mockRestore();fireEvent.click(screen.getByRole('button',{name:'Да, начать заново'}));expect(storage.getDecisions().active).toBeNull();});
 it('Escape cancels without resetting',()=>{render(<MemoryRouter><Reaction/></MemoryRouter>);fireEvent.click(screen.getByRole('button',{name:'Начать'}));fireEvent.click(screen.getByRole('button',{name:'Начать заново'}));fireEvent.keyDown(document,{key:'Escape'});expect(screen.queryByRole('dialog')).toBeNull();expect(storage.getReaction().active).toBeTruthy();});
});

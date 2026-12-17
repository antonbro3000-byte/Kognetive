// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ArithmeticStats } from '../src/pages/ArithmeticStats';
import { storage } from '../src/services/storage';
import type { ArithmeticSession } from '../src/utils/arithmetic';
beforeEach(()=>localStorage.clear());afterEach(cleanup);
const sample=(id:string,level:ArithmeticSession['level'],elapsedMs:number,wrong=false):ArithmeticSession=>({id,level,startedAt:'2026-01-01T00:00:00Z',completedAt:`2026-01-0${id}T00:02:00Z`,elapsedMs,tasks:[{a:7,b:3,op:'÷',answer:2,remainder:1},{a:2,b:3,op:'+',answer:5,remainder:null}],answers:[{value:'2',remainder:wrong?'0':'1'},{value:'5',remainder:''}]});
function view(){return render(<MemoryRouter><ArithmeticStats/></MemoryRouter>);}
it('shows empty state without inventing a chart',()=>{view();expect(screen.getByText('На этом уровне пока нет завершённых серий.')).toBeTruthy();expect(screen.queryByRole('img')).toBeNull();});
it('filters completed sessions by level, preserves time and counts full remainder errors',()=>{storage.saveArithmetic({active:{...sample('3','beginner',15000),completedAt:null},sessions:[sample('1','beginner',90000,true),sample('2','beginner',60000),sample('3','advanced',30000)]});view();expect(screen.getByText('75.0%')).toBeTruthy();expect(screen.getAllByText('1:00').length).toBeGreaterThan(0);expect(screen.getByRole('img')).toBeTruthy();expect(screen.getByText(/Незавершённая серия не включена/)).toBeTruthy();const history=screen.getByRole('heading',{name:'Каждая серия'}).closest('section')!;expect(within(history).getAllByText('Начинающий · 2 примеров')).toHaveLength(2);fireEvent.click(within(history).getAllByRole('group')[1].querySelector('summary')!);expect(within(history).getByText(/ошибка; правильно: 2 ост. 1/)).toBeTruthy();fireEvent.change(screen.getByLabelText('Уровень сложности'),{target:{value:'advanced'}});expect(screen.getAllByText('100.0%').length).toBeGreaterThan(0);expect(screen.queryByRole('img')).toBeNull();expect(screen.getAllByText('0:30').length).toBeGreaterThan(0);expect(screen.queryByText(/Незавершённая серия не включена/)).toBeNull();});

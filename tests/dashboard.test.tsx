// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { Dashboard } from '../src/pages/Dashboard';
import { Layout } from '../src/components/Layout';
import { storage } from '../src/services/storage';
import type { ArithmeticSession } from '../src/utils/arithmetic';
beforeEach(()=>localStorage.clear());afterEach(cleanup);
function app(path='/'){return render(<MemoryRouter initialEntries={[path]}><Routes><Route element={<Layout/>}><Route index element={<Dashboard/>}/><Route path="training/arithmetic" element={<div>Упражнение</div>}/><Route path="program" element={<div>Программа</div>}/></Route></Routes></MemoryRouter>);}
it('shows honest empty state and direct route to arithmetic',()=>{app();expect(screen.getByText('Первый результат появится здесь')).toBeTruthy();expect(screen.getByRole('link',{name:'Начать счёт на время'}).getAttribute('href')).toBe('/training/arithmetic');const nav=screen.getByRole('navigation',{name:'Основная навигация'});expect(within(nav).getAllByRole('link')).toHaveLength(4);});
it('shows actual arithmetic results and unfinished session',()=>{const session:ArithmeticSession={id:'a',level:'beginner',startedAt:'2026-01-01T00:00:00Z',completedAt:'2026-01-01T00:01:25Z',elapsedMs:85000,tasks:[{a:2,b:3,op:'+',answer:5,remainder:null}],answers:[{value:'5',remainder:''}]};storage.saveArithmetic({active:{...session,id:'b',completedAt:null,elapsedMs:null},sessions:[session]});app();expect(screen.getByText('1:25')).toBeTruthy();expect(screen.getByText('Начинающий · 1 / 1 верно')).toBeTruthy();expect(screen.getByRole('link',{name:'Продолжить счёт на время'})).toBeTruthy();});
it('mobile menu closes with escape and navigation is not shown inside exercises',()=>{const view=app();fireEvent.click(screen.getByRole('button',{name:'Открыть меню'}));expect(screen.getByRole('button',{name:'Закрыть меню',expanded:true})).toBeTruthy();fireEvent.keyDown(window,{key:'Escape'});expect(screen.getByRole('button',{name:'Открыть меню',expanded:false})).toBeTruthy();view.unmount();app('/training/arithmetic');expect(screen.queryByRole('navigation',{name:'Основная навигация'})).toBeNull();});

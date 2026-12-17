import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { Profile, Program, Stats, Testing, Training } from './pages/Pages';
import './style.css';
ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><BrowserRouter><Routes><Route element={<Layout/>}><Route index element={<Dashboard/>}/><Route path="training" element={<Training/>}/><Route path="program" element={<Program/>}/><Route path="stats" element={<Stats/>}/><Route path="testing" element={<Testing/>}/><Route path="profile" element={<Profile/>}/><Route path="*" element={<Dashboard/>}/></Route></Routes></BrowserRouter></React.StrictMode>);

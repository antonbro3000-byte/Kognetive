import { useCallback, useEffect, useState } from 'react';
import { storage } from '../services/storage';
import type { ProgramState } from '../types';
const eventName = 'mind-performance:program-change';
export function useProgram() {
  const [program, setProgram] = useState(storage.getProgram);
  const [error, setError] = useState('');
  useEffect(() => { const sync = () => setProgram(storage.getProgram()); window.addEventListener(eventName, sync); window.addEventListener('storage', sync); return () => { window.removeEventListener(eventName, sync); window.removeEventListener('storage', sync); }; }, []);
  const update = useCallback((change: (state: ProgramState) => ProgramState) => {
    const next = change(storage.getProgram());
    if (!storage.saveProgram(next)) { setError('Не удалось сохранить данные. Проверь настройки хранилища браузера.'); return false; }
    setError(''); setProgram(next); window.dispatchEvent(new Event(eventName)); return true;
  }, []);
  return { program, update, error };
}

import { storage } from '../services/storage';
import type { ExerciseModule } from '../types';
export const exercises: ExerciseModule[] = [{
 id:'reaction-signal', title:'Реакция на сигнал', description:'Нажми как можно быстрее, когда появится сигнал.', skill:'reaction',
 instructions:['Начни попытку и дождись сигнала.','Нажми на область сигнала, как только она изменит цвет.','Если нажать раньше, попытка не засчитывается.'],
 difficulties:['beginner'], parameters:{minDelayMs:2000,maxDelayMs:5000},
 scoring:{description:'Время от появления сигнала до нажатия в миллисекундах. Меньше — быстрее.',calculate:(input)=>Number(input)},
 getHistory:()=>storage.getResults().filter(r=>r.exerciseId==='reaction-signal'),
}];

import { storage } from '../services/storage';
import type { ExerciseModule } from '../types';
export const exercises: ExerciseModule[] = [{
 id:'reaction-signal', title:'Простая реакция', description:'Нажми как можно быстрее, когда появится сигнал.', skill:'reaction',
 instructions:['Начни попытку и дождись сигнала.','Нажми на область сигнала, как только она изменит цвет.','Раннее нажатие считается фальстартом и занимает одну попытку.'],
 difficulties:['beginner','intermediate','advanced'], parameters:{minDelayMs:1500,maxDelayMs:5000,beginnerAttempts:10,intermediateAttempts:20,advancedAttempts:30},
 scoring:{description:'Время от появления сигнала до нажатия в миллисекундах. Меньше — быстрее.',calculate:(input)=>Number(input)},
 getHistory:()=>storage.getResults().filter(r=>r.exerciseId==='reaction-signal'),
}];

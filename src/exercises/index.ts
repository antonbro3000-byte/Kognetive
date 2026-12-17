import { storage } from '../services/storage';
import type { ExerciseModule } from '../types';
export const exercises: ExerciseModule[] = [{
 id:'reaction-signal', title:'Простая реакция', description:'Нажми как можно быстрее, когда появится сигнал.', skill:'reaction',
 instructions:['Начни попытку и дождись сигнала.','Нажми на область сигнала, как только она изменит цвет.','Раннее нажатие считается фальстартом и занимает одну попытку.'],
 difficulties:['beginner','intermediate','advanced'], parameters:{minDelayMs:1500,maxDelayMs:5000,beginnerAttempts:10,intermediateAttempts:20,advancedAttempts:30},
 scoring:{description:'Время от появления сигнала до нажатия в миллисекундах. Меньше — быстрее.',calculate:(input)=>Number(input)},
 getHistory:()=>storage.getResults().filter(r=>r.exerciseId==='reaction-signal'),
}, {
 id:'choice-reaction', title:'Реакция с выбором', description:'Распознай сигнал и выбери соответствующее действие.', skill:'reaction',
 instructions:['Запомни соответствие сигналов и кнопок.','Дождись сигнала и выбери действие.','Выполни три ознакомительные и тридцать основных попыток.'],
 difficulties:['beginner','intermediate','advanced'], parameters:{practiceAttempts:3,mainAttempts:30,responseLimitMs:4000,minDelayMs:1500,maxDelayMs:10000},
 scoring:{description:'Точность и медианное время правильных ответов.',calculate:(input)=>Number(input)},
 getHistory:()=>storage.getResults().filter(r=>r.exerciseId==='choice-reaction'),
}];

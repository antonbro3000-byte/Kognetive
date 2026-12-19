import { storage } from '../services/storage';
import type { ExerciseModule } from '../types';
export const exercises: ExerciseModule[] = [{
 id:'arithmetic',title:'Счёт на время',description:'Обязательное ведущее упражнение: реши все примеры без ограничения времени.',skill:'analysis',
 instructions:['Выбери уровень и начни серию.','Реши все примеры, указывая остаток при делении.','Заверши серию и посмотри время и ошибки.'],
 difficulties:['beginner','intermediate','advanced','hard'],parameters:{beginnerTasks:50,intermediateTasks:70,advancedTasks:100,hardTasks:30},
 scoring:{description:'Время прохождения и точность.',calculate:(input)=>Number(input)},getHistory:()=>[],
}, {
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
}, {
 id:'impulse-control', title:'Контроль импульсов', description:'Реагируй на разрешённый сигнал и сдерживай ответ на запрещённый.', skill:'focus',
 instructions:['Нажимай на зелёный круг.','Не нажимай на красный круг.','В режиме смены правила дождись сообщения об изменении.'],
 difficulties:['beginner','intermediate','advanced'], parameters:{practiceSignals:5,mainSignals:40},
 scoring:{description:'Правильные реакции, пропуски и точность торможения.',calculate:(input)=>Number(input)},
 getHistory:()=>storage.getResults().filter(r=>r.exerciseId==='impulse-control'),
}, {
 id:'pattern-search', title:'Поиск закономерностей', description:'Находи правила в числах, буквах и фигурах.', skill:'analysis',
 instructions:['Определи правило по условию и ряду.','Выбери следующий элемент до истечения времени.','После ответа изучи объяснение.'],
 difficulties:['beginner','intermediate','advanced'], parameters:{tasks:15,questionsPerLevel:5},
 scoring:{description:'Точность, время решения, подсказки и ошибки.',calculate:(input)=>Number(input)},
 getHistory:()=>storage.getResults().filter(r=>r.exerciseId==='pattern-search'),
}, {
 id:'detect-errors', title:'Поиск ошибок и противоречий', description:'Выявляй лишнее, ошибки, противоречия и нужную информацию.', skill:'analysis',
 instructions:['Изучи условие и предложенные данные.','Выбери ответ или все необходимые пункты.','После решения ознакомься с объяснением.'],
 difficulties:['beginner','intermediate','advanced'], parameters:{tasks:12,perMode:3},
 scoring:{description:'Точность, время, пропуски, ложные срабатывания и результаты по режимам.',calculate:(input)=>Number(input)},
 getHistory:()=>storage.getResults().filter(r=>r.exerciseId==='detect-errors'),
}, {
 id:'logical-thinking', title:'Логическое мышление', description:'Строй выводы и проверяй условия и ограничения.', skill:'logic',
 instructions:['Прочитай условия задачи.','Выбери вывод, который обязательно следует, или допустимое решение.','После ответа изучи подробное объяснение.'],
 difficulties:['beginner','intermediate','advanced'], parameters:{tasks:10},
 scoring:{description:'Точность, время решения, ошибки и подсказки.',calculate:(input)=>Number(input)},
 getHistory:()=>storage.getResults().filter(r=>r.exerciseId==='logical-thinking'),
}, {
 id:'decisions-pressure', title:'Решения под давлением', description:'Анализируй ситуацию и выбирай действие при ограниченном времени.', skill:'decision',
 instructions:['Изучи ситуацию, факты и ограничения.','Выбери действие и при желании объясни приоритеты.','Сравни последствия и оценку по критериям.'],
 difficulties:['beginner','intermediate','advanced'], parameters:{scenarios:5,minSeconds:30,maxSeconds:90},
 scoring:{description:'Четыре критерия по 0–2 балла; скорость решения учитывается отдельно.',calculate:(input)=>Number(input)},
 getHistory:()=>storage.getResults().filter(r=>r.exerciseId==='decisions-pressure'),
}, {
 id:'switching-thinking', title:'Переключение мышления', description:'Меняй правило и адаптируйся к новым условиям.', skill:'focus',
 instructions:['Запомни правило и выбирай левый или правый ответ.','Подтверди каждое уведомление о смене правила.','Сравни точность и время до и после переключения.'],
 difficulties:['beginner','intermediate','advanced'], parameters:{tasks:24,blocks:4},
 scoring:{description:'Точность, ошибки переключения и разница времени первого и обычных ответов.',calculate:(input)=>Number(input)},
 getHistory:()=>storage.getResults().filter(r=>r.exerciseId==='switching-thinking'),
}, {
 id:'working-memory',title:'Рабочая память',description:'Удерживай и обновляй последовательности, символы и позиции.',skill:'memory',
 instructions:['Выбери режим и уровень.','Пройди тренировочный пример.','Выполни основную серию и изучи результаты.'],
 difficulties:['beginner','intermediate','advanced'],parameters:{displayMs:1400,mainSequences:6,nbackResponses:12},
 scoring:{description:'Точные ответы, правильные элементы, ошибки и время ответа по режимам.',calculate:(input)=>Number(input)},
 getHistory:()=>storage.getResults().filter(r=>r.exerciseId==='working-memory'),
}, {
 id:'complex-challenges',title:'Комплексные испытания',description:'Пройди семь связанных этапов и сравни результаты одного сценария.',skill:'analysis',
 instructions:['Выбери фиксированный сценарий и ознакомься с правилами.','Последовательно пройди семь этапов.','Изучи отдельные показатели и при желании повтори тот же сценарий.'],
 difficulties:['beginner','intermediate','advanced'],parameters:{stages:7,scenarios:3},
 scoring:{description:'Раздельные показатели по шести навыкам и финальному заданию.',calculate:(input)=>Number(input)},
 getHistory:()=>storage.getResults().filter(r=>r.exerciseId==='complex-challenges'),
}];

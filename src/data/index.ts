import type { Skill } from '../types';
export const skills: { id: Skill; name: string; description: string; number: string }[] = [
  { id: 'reaction', name: 'Скорость реакции', description: 'Быстрее реагировать на изменения', number: '01' },
  { id: 'focus', name: 'Концентрация', description: 'Удерживать внимание на важном', number: '02' },
  { id: 'logic', name: 'Логическое мышление', description: 'Находить связи и закономерности', number: '03' },
  { id: 'memory', name: 'Рабочая память', description: 'Работать с информацией в моменте', number: '04' },
  { id: 'analysis', name: 'Анализ информации', description: 'Видеть главное в потоке данных', number: '05' },
  { id: 'decision', name: 'Принятие решений', description: 'Действовать точно в условиях времени', number: '06' },
];

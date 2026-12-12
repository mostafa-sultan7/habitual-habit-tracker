import type { SQLiteDatabase } from 'expo-sqlite';

import { saveHabit, setCompletion } from '@/db/repositories';
import { isScheduled } from '@/features/habits';
import { addDays, todayKey } from '@/lib/date';

export async function loadSampleHabits(db: SQLiteDatabase): Promise<void> {
  const t = todayKey();
  const start = addDays(t, -20);
  const habits = [
    { title: 'Read', icon: 'book', color: '#8B5CF6', target: 10, unit: 'pages', frequency: { type: 'daily' as const, weekdays: [], intervalDays: 1 }, skip: [4, 11] },
    { title: 'Drink water', icon: 'water', color: '#0EA5E9', target: 8, unit: 'glasses', frequency: { type: 'daily' as const, weekdays: [], intervalDays: 1 }, skip: [2, 3, 15] },
    { title: 'Exercise', icon: 'barbell', color: '#EF4444', target: 1, unit: '', frequency: { type: 'weekdays' as const, weekdays: [1, 3, 5], intervalDays: 1 }, skip: [7] },
  ];
  for (const h of habits) {
    const id = await saveHabit(db, { title: h.title, description: '', icon: h.icon, color: h.color, frequency: h.frequency, targetValue: h.target, unit: h.unit, reminderTime: null, startDate: start });
    for (let i = 20; i >= 1; i--) {
      const d = addDays(t, -i);
      if (!isScheduled({ frequency: h.frequency, startDate: start }, d) || h.skip.includes(i)) continue;
      await setCompletion(db, id, d, h.target > 1 ? h.target + (i % 3) : 1, h.target);
    }
  }
}

import type { SQLiteDatabase } from 'expo-sqlite';

import { isDone, type Frequency } from '@/features/habits';
import { createId, nowISO } from '@/lib/id';
import type { Habit, HabitCompletion } from '@/types/models';

interface HabitRow {
  id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
  frequency: string;
  target_value: number;
  unit: string;
  reminder_time: string | null;
  notification_ids: string;
  start_date: string;
  created_at: string;
  is_active: number;
}

interface CompletionRow {
  id: string;
  habit_id: string;
  date: string;
  completed_value: number;
  is_completed: number;
}

function parseJSON<T>(s: string, fallback: T): T {
  try {
    return JSON.parse(s) as T;
  } catch {
    return fallback;
  }
}

const toHabit = (r: HabitRow): Habit => ({
  id: r.id,
  title: r.title,
  description: r.description,
  icon: r.icon,
  color: r.color,
  frequency: parseJSON<Frequency>(r.frequency, { type: 'daily', weekdays: [], intervalDays: 1 }),
  targetValue: r.target_value,
  unit: r.unit,
  reminderTime: r.reminder_time,
  notificationIds: parseJSON<string[]>(r.notification_ids, []),
  startDate: r.start_date,
  createdAt: r.created_at,
  isActive: r.is_active === 1,
});

const toCompletion = (r: CompletionRow): HabitCompletion => ({ id: r.id, habitId: r.habit_id, date: r.date, completedValue: r.completed_value, isCompleted: r.is_completed === 1 });

export async function listHabits(db: SQLiteDatabase, includeArchived = false): Promise<Habit[]> {
  const rows = await db.getAllAsync<HabitRow>(`SELECT * FROM habits ${includeArchived ? '' : 'WHERE is_active = 1'} ORDER BY is_active DESC, sort_order, created_at`);
  return rows.map(toHabit);
}

export async function getHabit(db: SQLiteDatabase, id: string): Promise<Habit | null> {
  const r = await db.getFirstAsync<HabitRow>('SELECT * FROM habits WHERE id = ?', id);
  return r ? toHabit(r) : null;
}

export type HabitInput = Omit<Habit, 'id' | 'createdAt' | 'notificationIds' | 'isActive'> & { id?: string };

export async function saveHabit(db: SQLiteDatabase, h: HabitInput): Promise<string> {
  const freq = JSON.stringify(h.frequency);
  if (h.id) {
    await db.runAsync(
      'UPDATE habits SET title = ?, description = ?, icon = ?, color = ?, frequency = ?, target_value = ?, unit = ?, reminder_time = ?, start_date = ? WHERE id = ?',
      h.title.trim(), h.description.trim(), h.icon, h.color, freq, h.targetValue, h.unit.trim(), h.reminderTime, h.startDate, h.id,
    );
    // Re-evaluate completion flags in case the target changed.
    await db.runAsync('UPDATE habit_completions SET is_completed = CASE WHEN completed_value >= ? THEN 1 ELSE 0 END WHERE habit_id = ?', h.targetValue, h.id);
    return h.id;
  }
  const id = createId();
  await db.runAsync(
    `INSERT INTO habits (id, title, description, icon, color, frequency, target_value, unit, reminder_time, start_date, created_at, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, (SELECT COALESCE(MAX(sort_order), 0) + 1 FROM habits))`,
    id, h.title.trim(), h.description.trim(), h.icon, h.color, freq, h.targetValue, h.unit.trim(), h.reminderTime, h.startDate, nowISO(),
  );
  return id;
}

export async function setNotificationIds(db: SQLiteDatabase, id: string, ids: string[]): Promise<void> {
  await db.runAsync('UPDATE habits SET notification_ids = ? WHERE id = ?', JSON.stringify(ids), id);
}

export async function setActive(db: SQLiteDatabase, id: string, active: boolean): Promise<void> {
  await db.runAsync('UPDATE habits SET is_active = ? WHERE id = ?', active ? 1 : 0, id);
}

export async function deleteHabit(db: SQLiteDatabase, id: string): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM habit_completions WHERE habit_id = ?', id);
    await db.runAsync('DELETE FROM habits WHERE id = ?', id);
  });
}

export async function listCompletions(db: SQLiteDatabase, opts: { habitId?: string; from?: string; to?: string } = {}): Promise<HabitCompletion[]> {
  const where: string[] = [];
  const params: string[] = [];
  if (opts.habitId) {
    where.push('habit_id = ?');
    params.push(opts.habitId);
  }
  if (opts.from) {
    where.push('date >= ?');
    params.push(opts.from);
  }
  if (opts.to) {
    where.push('date <= ?');
    params.push(opts.to);
  }
  const rows = await db.getAllAsync<CompletionRow>(`SELECT * FROM habit_completions ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY date`, params);
  return rows.map(toCompletion);
}

/**
 * Sets the value for one habit on one day. A UNIQUE(habit_id, date) constraint
 * plus an upsert guarantees a single record per day; a value of 0 removes it.
 */
export async function setCompletion(db: SQLiteDatabase, habitId: string, date: string, value: number, target: number): Promise<void> {
  if (value <= 0) {
    await db.runAsync('DELETE FROM habit_completions WHERE habit_id = ? AND date = ?', habitId, date);
    return;
  }
  await db.runAsync(
    `INSERT INTO habit_completions (id, habit_id, date, completed_value, is_completed) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(habit_id, date) DO UPDATE SET completed_value = excluded.completed_value, is_completed = excluded.is_completed`,
    createId(), habitId, date, value, isDone(value, target) ? 1 : 0,
  );
}

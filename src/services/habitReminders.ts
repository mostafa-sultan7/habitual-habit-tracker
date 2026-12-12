import type { SQLiteDatabase } from 'expo-sqlite';

import { getHabit, listHabits, setNotificationIds } from '@/db/repositories';
import { upcomingDates } from '@/features/habits';
import { atTime, parseTime, todayKey } from '@/lib/date';
import { cancelNotification, ensureNotificationPermission, scheduleAt, scheduleDaily, scheduleWeekly } from '@/services/notifications';

/**
 * Daily habits use one repeating daily notification, weekday habits one
 * repeating weekly notification per selected day, and interval habits the next
 * 10 occurrences (refreshed each time the app opens).
 */
export async function syncHabitReminder(db: SQLiteDatabase, habitId: string, askPermission = false): Promise<'scheduled' | 'off' | 'denied'> {
  const h = await getHabit(db, habitId);
  if (!h) return 'off';
  for (const id of h.notificationIds) await cancelNotification(id);
  const t = h.reminderTime ? parseTime(h.reminderTime) : null;
  if (!h.isActive || !t) {
    await setNotificationIds(db, h.id, []);
    return 'off';
  }
  if (askPermission && (await ensureNotificationPermission()) !== 'granted') {
    await setNotificationIds(db, h.id, []);
    return 'denied';
  }
  const title = h.title;
  const body = h.targetValue > 1 ? `Goal today: ${h.targetValue} ${h.unit}`.trim() : 'Time to keep your streak going.';
  const ids: string[] = [];
  if (h.frequency.type === 'daily' || (h.frequency.type === 'weekdays' && h.frequency.weekdays.length === 7)) {
    const id = await scheduleDaily(t.hours, t.minutes, title, body, { habitId: h.id });
    if (id) ids.push(id);
  } else if (h.frequency.type === 'weekdays') {
    for (const wd of h.frequency.weekdays) {
      const id = await scheduleWeekly(wd + 1, t.hours, t.minutes, title, body, { habitId: h.id });
      if (id) ids.push(id);
    }
  } else {
    for (const d of upcomingDates(h, todayKey(), 10)) {
      const id = await scheduleAt(atTime(d, t.hours, t.minutes), title, body, { habitId: h.id });
      if (id) ids.push(id);
    }
  }
  await setNotificationIds(db, h.id, ids);
  return 'scheduled';
}

export async function refreshIntervalReminders(db: SQLiteDatabase): Promise<void> {
  for (const h of await listHabits(db)) {
    if (h.reminderTime && h.frequency.type === 'interval') await syncHabitReminder(db, h.id);
  }
}

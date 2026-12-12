import { addDays, diffDays, rangeKeys, weekday, type DateKey } from '@/lib/date';

export type FrequencyType = 'daily' | 'weekdays' | 'interval';

export interface Frequency {
  type: FrequencyType;
  /** 0 = Sunday … 6 = Saturday (for 'weekdays'). */
  weekdays: number[];
  /** Every N days from the start date (for 'interval'). */
  intervalDays: number;
}

export interface HabitLike {
  frequency: Frequency;
  startDate: DateKey;
  targetValue: number;
}

export interface CompletionLike {
  date: DateKey;
  completedValue: number;
}

/** Whether the habit is due on a given day. Days before the start date are never scheduled. */
export function isScheduled(h: Pick<HabitLike, 'frequency' | 'startDate'>, date: DateKey): boolean {
  if (date < h.startDate) return false;
  switch (h.frequency.type) {
    case 'daily':
      return true;
    case 'weekdays':
      return h.frequency.weekdays.includes(weekday(date));
    case 'interval': {
      const n = Math.max(1, h.frequency.intervalDays);
      return diffDays(h.startDate, date) % n === 0;
    }
  }
}

export function isDone(value: number | undefined, target: number): boolean {
  return (value ?? 0) >= Math.max(1, target);
}

/** Builds a date → value lookup. If duplicates slipped in, values for the same day are summed. */
export function valuesByDate(completions: readonly CompletionLike[]): Map<DateKey, number> {
  const m = new Map<DateKey, number>();
  for (const c of completions) m.set(c.date, (m.get(c.date) ?? 0) + c.completedValue);
  return m;
}

/**
 * Consecutive scheduled days completed, counting back from today. If today is
 * scheduled but not completed yet, the streak isn't broken: it is counted
 * from the previous scheduled day. Unscheduled days are skipped.
 */
export function currentStreak(h: HabitLike, completions: readonly CompletionLike[], today: DateKey): number {
  const values = valuesByDate(completions);
  let streak = 0;
  let d = today;
  if (isScheduled(h, d) && !isDone(values.get(d), h.targetValue)) d = addDays(d, -1);
  let guard = 0;
  while (d >= h.startDate && guard++ < 5000) {
    if (isScheduled(h, d)) {
      if (isDone(values.get(d), h.targetValue)) streak++;
      else break;
    }
    d = addDays(d, -1);
  }
  return streak;
}

export function longestStreak(h: HabitLike, completions: readonly CompletionLike[], today: DateKey): number {
  const values = valuesByDate(completions);
  let best = 0;
  let run = 0;
  for (const d of rangeKeys(h.startDate, today)) {
    if (!isScheduled(h, d)) continue;
    if (isDone(values.get(d), h.targetValue)) {
      run++;
      best = Math.max(best, run);
    } else if (d !== today) {
      run = 0;
    }
  }
  return best;
}

export interface Rate {
  scheduled: number;
  completed: number;
  rate: number;
}

/**
 * Completion rate over [from, to] (clamped to start date and today). Today is
 * only counted as scheduled once it's completed, so an unfinished today
 * doesn't drag the rate down.
 */
export function completionRate(h: HabitLike, completions: readonly CompletionLike[], from: DateKey, to: DateKey, today: DateKey): Rate {
  const values = valuesByDate(completions);
  const start = from < h.startDate ? h.startDate : from;
  const end = to > today ? today : to;
  let scheduled = 0;
  let completed = 0;
  for (const d of rangeKeys(start, end)) {
    if (!isScheduled(h, d)) continue;
    const done = isDone(values.get(d), h.targetValue);
    if (d === today && !done) continue;
    scheduled++;
    if (done) completed++;
  }
  return { scheduled, completed, rate: scheduled ? completed / scheduled : 0 };
}

/** 0..1 intensity per day for a heatmap. */
export function heatmap(h: HabitLike, completions: readonly CompletionLike[]): Record<DateKey, number> {
  const out: Record<DateKey, number> = {};
  for (const [d, v] of valuesByDate(completions)) out[d] = Math.min(1, v / Math.max(1, h.targetValue));
  return out;
}

/** Next value when the user taps "+": increments toward target; for yes/no habits it toggles. */
export function nextValue(current: number, target: number, step = 1): number {
  if (target <= 1) return current >= 1 ? 0 : 1;
  return current + step;
}

export const STREAK_MILESTONES = [3, 7, 14, 21, 30, 50, 100, 200, 365] as const;

export function milestoneReached(streak: number): number | null {
  return STREAK_MILESTONES.includes(streak as (typeof STREAK_MILESTONES)[number]) ? streak : null;
}

export function nextMilestone(streak: number): number | null {
  return STREAK_MILESTONES.find((m) => m > streak) ?? null;
}

/** Upcoming scheduled dates (for scheduling interval reminders). */
export function upcomingDates(h: Pick<HabitLike, 'frequency' | 'startDate'>, from: DateKey, count: number, horizonDays = 120): DateKey[] {
  const out: DateKey[] = [];
  for (let i = 0; i <= horizonDays && out.length < count; i++) {
    const d = addDays(from, i);
    if (isScheduled(h, d)) out.push(d);
  }
  return out;
}

export function describeFrequency(f: Frequency): string {
  if (f.type === 'daily') return 'Every day';
  if (f.type === 'interval') return f.intervalDays === 1 ? 'Every day' : `Every ${f.intervalDays} days`;
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const sorted = [...f.weekdays].sort();
  if (sorted.length === 7) return 'Every day';
  if (sorted.join() === '1,2,3,4,5') return 'Weekdays';
  if (sorted.join() === '0,6') return 'Weekends';
  return sorted.map((d) => names[d]).join(', ');
}

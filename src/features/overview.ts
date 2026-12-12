import { rangeKeys, type DateKey } from '@/lib/date';

import { isDone, isScheduled, valuesByDate, type CompletionLike, type HabitLike } from './habits';

export interface HabitWithCompletions {
  habit: HabitLike & { id: string };
  completions: readonly CompletionLike[];
}

/** For each day, the share of scheduled habits that were completed (0..1); days with nothing scheduled are omitted. */
export function dailyCompletion(items: readonly HabitWithCompletions[], from: DateKey, to: DateKey): Record<DateKey, { done: number; scheduled: number; rate: number }> {
  const maps = items.map((i) => ({ h: i.habit, v: valuesByDate(i.completions) }));
  const out: Record<DateKey, { done: number; scheduled: number; rate: number }> = {};
  for (const d of rangeKeys(from, to)) {
    let scheduled = 0;
    let done = 0;
    for (const { h, v } of maps) {
      if (!isScheduled(h, d)) continue;
      scheduled++;
      if (isDone(v.get(d), h.targetValue)) done++;
    }
    if (scheduled) out[d] = { done, scheduled, rate: done / scheduled };
  }
  return out;
}

/** Completion rate per weekday (0 = Sunday) across a range, to find the most productive days. */
export function weekdayPerformance(daily: Record<DateKey, { done: number; scheduled: number }>, weekdayOf: (d: DateKey) => number): { weekday: number; rate: number }[] {
  const acc = Array.from({ length: 7 }, () => ({ done: 0, scheduled: 0 }));
  for (const [d, v] of Object.entries(daily)) {
    const w = acc[weekdayOf(d)]!;
    w.done += v.done;
    w.scheduled += v.scheduled;
  }
  return acc.map((a, weekday) => ({ weekday, rate: a.scheduled ? a.done / a.scheduled : 0 }));
}

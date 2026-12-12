import { weekday } from '@/lib/date';

import { dailyCompletion, weekdayPerformance } from '../overview';

const daily = { id: 'a', frequency: { type: 'daily' as const, weekdays: [], intervalDays: 1 }, startDate: '2025-03-01', targetValue: 1 };
const mon = { id: 'b', frequency: { type: 'weekdays' as const, weekdays: [1], intervalDays: 1 }, startDate: '2025-03-01', targetValue: 2 };

describe('dailyCompletion', () => {
  it('computes the share of scheduled habits done each day', () => {
    const r = dailyCompletion(
      [
        { habit: daily, completions: [{ date: '2025-03-03', completedValue: 1 }] },
        { habit: mon, completions: [{ date: '2025-03-03', completedValue: 1 }] },
      ],
      '2025-03-02',
      '2025-03-03',
    );
    expect(r['2025-03-02']).toEqual({ done: 0, scheduled: 1, rate: 0 });
    expect(r['2025-03-03']).toEqual({ done: 1, scheduled: 2, rate: 0.5 });
  });
  it('omits days with nothing scheduled', () => {
    expect(dailyCompletion([{ habit: mon, completions: [] }], '2025-03-04', '2025-03-05')).toEqual({});
  });
});

describe('weekdayPerformance', () => {
  it('aggregates by weekday', () => {
    const r = weekdayPerformance({ '2025-03-03': { done: 1, scheduled: 2 }, '2025-03-10': { done: 2, scheduled: 2 } }, weekday);
    expect(r[1]!.rate).toBe(0.75);
    expect(r[2]!.rate).toBe(0);
  });
});

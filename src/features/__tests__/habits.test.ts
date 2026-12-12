import {
  completionRate,
  currentStreak,
  describeFrequency,
  heatmap,
  isScheduled,
  longestStreak,
  milestoneReached,
  nextMilestone,
  nextValue,
  upcomingDates,
  type HabitLike,
} from '../habits';

const daily: HabitLike = { frequency: { type: 'daily', weekdays: [], intervalDays: 1 }, startDate: '2025-03-01', targetValue: 1 };
const mwf: HabitLike = { frequency: { type: 'weekdays', weekdays: [1, 3, 5], intervalDays: 1 }, startDate: '2025-03-01', targetValue: 1 };
const every3: HabitLike = { frequency: { type: 'interval', weekdays: [], intervalDays: 3 }, startDate: '2025-03-01', targetValue: 1 };
const done = (...dates: string[]) => dates.map((date) => ({ date, completedValue: 1 }));

describe('scheduling', () => {
  it('respects weekdays, intervals and start date', () => {
    expect(isScheduled(daily, '2025-02-28')).toBe(false);
    expect(isScheduled(mwf, '2025-03-03')).toBe(true); // Monday
    expect(isScheduled(mwf, '2025-03-04')).toBe(false); // Tuesday
    expect(isScheduled(every3, '2025-03-04')).toBe(true);
    expect(isScheduled(every3, '2025-03-05')).toBe(false);
  });
  it('lists upcoming dates', () => {
    expect(upcomingDates(every3, '2025-03-02', 3)).toEqual(['2025-03-04', '2025-03-07', '2025-03-10']);
  });
});

describe('streaks', () => {
  it('counts consecutive days and does not break on an unfinished today', () => {
    const c = done('2025-03-05', '2025-03-06', '2025-03-07');
    expect(currentStreak(daily, c, '2025-03-07')).toBe(3);
    expect(currentStreak(daily, c, '2025-03-08')).toBe(3);
    expect(currentStreak(daily, c, '2025-03-09')).toBe(0);
  });
  it('skips unscheduled days', () => {
    const c = done('2025-03-03', '2025-03-05', '2025-03-07', '2025-03-10');
    expect(currentStreak(mwf, c, '2025-03-11')).toBe(4);
    expect(currentStreak(every3, done('2025-03-01', '2025-03-04', '2025-03-07'), '2025-03-09')).toBe(3);
  });
  it('computes the longest streak', () => {
    const c = done('2025-03-01', '2025-03-02', '2025-03-04', '2025-03-05', '2025-03-06', '2025-03-08');
    expect(longestStreak(daily, c, '2025-03-08')).toBe(3);
  });
  it('requires reaching numeric targets', () => {
    const water = { ...daily, targetValue: 8 };
    const c = [
      { date: '2025-03-01', completedValue: 8 },
      { date: '2025-03-02', completedValue: 5 },
      { date: '2025-03-03', completedValue: 9 },
    ];
    expect(currentStreak(water, c, '2025-03-03')).toBe(1);
    expect(longestStreak(water, c, '2025-03-03')).toBe(1);
    expect(heatmap(water, c)['2025-03-02']).toBe(5 / 8);
    expect(heatmap(water, c)['2025-03-03']).toBe(1);
  });
  it('sums accidental duplicate records for the same day', () => {
    const water = { ...daily, targetValue: 2 };
    expect(currentStreak(water, [{ date: '2025-03-01', completedValue: 1 }, { date: '2025-03-01', completedValue: 1 }], '2025-03-01')).toBe(1);
  });
});

describe('completion rate', () => {
  it('counts only scheduled days up to today and ignores an unfinished today', () => {
    const r = completionRate(mwf, done('2025-03-03', '2025-03-07'), '2025-03-01', '2025-03-31', '2025-03-10');
    expect(r).toEqual({ scheduled: 3, completed: 2, rate: 2 / 3 });
  });
  it('clamps to the start date', () => {
    expect(completionRate(daily, done('2025-03-01'), '2025-02-01', '2025-03-01', '2025-03-01')).toEqual({ scheduled: 1, completed: 1, rate: 1 });
  });
});

describe('helpers', () => {
  it('increments or toggles', () => {
    expect(nextValue(0, 1)).toBe(1);
    expect(nextValue(1, 1)).toBe(0);
    expect(nextValue(3, 8)).toBe(4);
  });
  it('detects milestones', () => {
    expect(milestoneReached(7)).toBe(7);
    expect(milestoneReached(8)).toBeNull();
    expect(nextMilestone(8)).toBe(14);
  });
  it('describes frequencies', () => {
    expect(describeFrequency({ type: 'weekdays', weekdays: [5, 1, 2, 3, 4], intervalDays: 1 })).toBe('Weekdays');
    expect(describeFrequency({ type: 'weekdays', weekdays: [1, 3], intervalDays: 1 })).toBe('Mon, Wed');
    expect(describeFrequency({ type: 'interval', weekdays: [], intervalDays: 2 })).toBe('Every 2 days');
  });
});

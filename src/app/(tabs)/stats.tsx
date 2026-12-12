import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';

import { AppText, BarChart, Card, EmptyState, LoadingView, ProgressBar, Row, Screen, SectionHeader, StatCard } from '@/components/ui';
import { listCompletions, listHabits } from '@/db/repositories';
import { completionRate, currentStreak, longestStreak } from '@/features/habits';
import { dailyCompletion, weekdayPerformance } from '@/features/overview';
import { useFocusData } from '@/hooks/useAsync';
import { useWeekStart } from '@/hooks/useSettings';
import { useToday } from '@/hooks/useToday';
import { addDays, startOfMonth, startOfWeek, weekday, WEEKDAY_SHORT } from '@/lib/date';
import { formatPercent } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';

export default function Stats() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const today = useToday();
  const [weekStart] = useWeekStart();
  const { data, loading } = useFocusData(async () => ({ habits: await listHabits(db), completions: await listCompletions(db, { from: addDays(today, -400) }) }), [db, today]);
  if (loading || !data) return <LoadingView />;
  if (!data.habits.length) return <Screen><EmptyState icon="stats-chart-outline" title="No statistics yet" message="Create a habit and check it off to see your progress." /></Screen>;

  const items = data.habits.map((h) => ({ habit: h, completions: data.completions.filter((c) => c.habitId === h.id) }));
  const last7 = dailyCompletion(items, addDays(today, -6), today);
  const week = dailyCompletion(items, startOfWeek(today, weekStart), today);
  const month = dailyCompletion(items, startOfMonth(today), today);
  const rate = (d: typeof week) => {
    // Ignore today's unfinished habits so the rate isn't penalised mid-day.
    let s = 0;
    let c = 0;
    for (const [k, v] of Object.entries(d)) {
      s += k === today ? v.done : v.scheduled;
      c += v.done;
    }
    return s ? c / s : 0;
  };
  const totalDone = data.completions.filter((c) => c.isCompleted).length;
  const streaks = items.map((i) => ({ i, cur: currentStreak(i.habit, i.completions, today), best: longestStreak(i.habit, i.completions, today), r: completionRate(i.habit, i.completions, addDays(today, -29), today, today) }));
  const bestCurrent = Math.max(0, ...streaks.map((s) => s.cur));
  const wd = weekdayPerformance(dailyCompletion(items, addDays(today, -89), addDays(today, -1)), weekday);
  const ordered = Array.from({ length: 7 }, (_, k) => wd[(k + weekStart) % 7]!);
  const topDay = [...wd].sort((a, b) => b.rate - a.rate)[0];

  return (
    <Screen>
      <Row>
        <StatCard label="This week" value={formatPercent(rate(week))} icon="calendar-outline" />
        <StatCard label="This month" value={formatPercent(rate(month))} icon="calendar" />
      </Row>
      <Row>
        <StatCard label="Best active streak" value={`🔥 ${bestCurrent}`} />
        <StatCard label="Check-ins" value={totalDone.toLocaleString('en-US')} hint="completed days" />
      </Row>
      <SectionHeader title="Last 7 days" />
      <Card>
        <BarChart
          data={Object.entries(last7).map(([d, v]) => ({ label: WEEKDAY_SHORT[weekday(d)]!.slice(0, 2), value: Math.round(v.rate * 100), color: d === today ? colors.primary : colors.primary + '99' }))}
          showValues
          formatValue={(v) => `${v}%`}
          accessibilityLabel="Daily completion percentage for the last seven days"
        />
      </Card>
      <SectionHeader title="Most productive days" />
      <Card>
        <BarChart data={ordered.map((w) => ({ label: WEEKDAY_SHORT[w.weekday]!.slice(0, 2), value: Math.round(w.rate * 100), color: w.weekday === topDay?.weekday ? colors.success : colors.surfaceAlt }))} showValues formatValue={(v) => `${v}%`} accessibilityLabel="Completion rate by weekday over the last 90 days" />
        {topDay && topDay.rate > 0 ? (
          <AppText variant="caption" tone="muted">
            You’re most consistent on {WEEKDAY_SHORT[topDay.weekday]}s ({formatPercent(topDay.rate)} over the last 90 days).
          </AppText>
        ) : null}
      </Card>
      <SectionHeader title="By habit (30 days)" />
      <Card>
        {streaks.map(({ i, cur, best, r }) => (
          <View key={i.habit.id} style={{ paddingVertical: 8, gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <AppText variant="label" onPress={() => router.push({ pathname: '/habit/[id]', params: { id: i.habit.id } })}>
                {i.habit.title}
              </AppText>
              <AppText variant="caption" tone="muted">
                {formatPercent(r.rate)} · 🔥 {cur} · 🏆 {best}
              </AppText>
            </View>
            <ProgressBar value={r.rate} color={i.habit.color} height={6} />
          </View>
        ))}
      </Card>
    </Screen>
  );
}

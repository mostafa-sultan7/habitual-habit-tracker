import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import { View } from 'react-native';

import { AppText, Badge, BarChart, Button, Card, EmptyState, IconButton, IconCircle, LoadingView, MonthGrid, MonthNavigator, Row, Screen, SectionHeader, Sheet, StatCard, TextField, type IconName } from '@/components/ui';
import { deleteHabit, getHabit, listCompletions, setActive, setCompletion } from '@/db/repositories';
import { completionRate, currentStreak, describeFrequency, heatmap, isScheduled, longestStreak, nextMilestone, STREAK_MILESTONES } from '@/features/habits';
import { useFocusData } from '@/hooks/useAsync';
import { useToday } from '@/hooks/useToday';
import { useWeekStart } from '@/hooks/useSettings';
import { confirmDestructive } from '@/lib/confirm';
import { addDays, formatDate, parts, startOfWeek, type DateKey } from '@/lib/date';
import { formatPercent } from '@/lib/format';
import { cancelNotification } from '@/services/notifications';
import { syncHabitReminder } from '@/services/habitReminders';
import { useTheme } from '@/theme/ThemeProvider';

export default function HabitDetails() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const today = useToday();
  const [weekStart] = useWeekStart();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [ym, setYm] = useState(() => ({ year: parts(today).year, month: parts(today).month }));
  const [editDay, setEditDay] = useState<DateKey | null>(null);
  const [editValue, setEditValue] = useState('');
  const { data, loading, reload } = useFocusData(async () => {
    const habit = await getHabit(db, id);
    if (!habit) return null;
    return { habit, completions: await listCompletions(db, { habitId: id }) };
  }, [db, id]);

  if (loading) return <LoadingView />;
  if (!data) return <Screen><EmptyState icon="alert-circle-outline" title="Habit not found" actionLabel="Back" onAction={() => router.back()} /></Screen>;
  const { habit: h, completions } = data;
  const cur = currentStreak(h, completions, today);
  const best = longestStreak(h, completions, today);
  const r30 = completionRate(h, completions, addDays(today, -29), today, today);
  const all = completionRate(h, completions, h.startDate, today, today);
  const heat = heatmap(h, completions);
  const valueOn = (d: DateKey) => completions.find((c) => c.date === d)?.completedValue ?? 0;
  const thisWeek = startOfWeek(today, weekStart);
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const from = addDays(thisWeek, (i - 7) * 7);
    const r = completionRate(h, completions, from, addDays(from, 6), today);
    return { label: formatDate(from, 'short').split(' ')[1] ?? '', value: Math.round(r.rate * 100) };
  });
  const next = nextMilestone(cur);

  const onDay = async (d: DateKey) => {
    if (d > today || d < h.startDate) return;
    if (h.targetValue > 1) {
      setEditValue(String(valueOn(d) || ''));
      setEditDay(d);
      return;
    }
    await setCompletion(db, h.id, d, valueOn(d) ? 0 : 1, 1);
    await reload();
  };

  return (
    <>
      <Stack.Screen options={{ title: h.title, headerRight: () => <IconButton icon="create-outline" accessibilityLabel="Edit habit" onPress={() => router.push({ pathname: '/habit/edit', params: { id } })} /> }} />
      <Screen>
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <IconCircle icon={h.icon as IconName} color={h.color} size={52} />
            <View style={{ flex: 1 }}>
              <AppText variant="heading">{h.title}</AppText>
              <AppText variant="caption" tone="muted">
                {describeFrequency(h.frequency)}
                {h.targetValue > 1 ? ` · ${h.targetValue.toLocaleString('en-US')} ${h.unit}` : ''}
                {h.reminderTime ? ` · ⏰ ${h.reminderTime}` : ''}
              </AppText>
            </View>
            {!h.isActive ? <Badge label="Archived" tone="muted" /> : null}
          </View>
          {h.description ? <AppText tone="muted" style={{ marginTop: 10 }}>{h.description}</AppText> : null}
        </Card>
        <Row>
          <StatCard label="Current streak" value={`🔥 ${cur}`} hint={next ? `${next - cur} to ${next}-day badge` : undefined} />
          <StatCard label="Longest streak" value={`🏆 ${best}`} />
        </Row>
        <Row>
          <StatCard label="Last 30 days" value={formatPercent(r30.rate)} hint={`${r30.completed} of ${r30.scheduled}`} />
          <StatCard label="All time" value={formatPercent(all.rate)} hint={`${all.completed} of ${all.scheduled}`} />
        </Row>

        <SectionHeader title="Calendar" />
        <Card>
          <MonthNavigator year={ym.year} month={ym.month} onChange={(year, month) => setYm({ year, month })} />
          <MonthGrid year={ym.year} month={ym.month} heat={heat} onSelect={(d) => void onDay(d)} maxDate={today} minDate={h.startDate} weekStartsOn={weekStart} />
          <AppText variant="caption" tone="muted" style={{ marginTop: 8 }}>
            Tap a past day to {h.targetValue > 1 ? 'edit its amount' : 'mark it done or not done'}. Darker means closer to the target.
          </AppText>
        </Card>

        <SectionHeader title="Weekly completion" />
        <Card>
          <BarChart data={weeks.map((w) => ({ ...w, color: h.color }))} showValues formatValue={(v) => `${v}%`} accessibilityLabel={`Weekly completion for the last 8 weeks: ${weeks.map((w) => `${w.value}%`).join(', ')}`} />
        </Card>

        <SectionHeader title="Achievements" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {STREAK_MILESTONES.map((m) => (
            <Badge key={m} label={`${best >= m ? '🏅' : '🔒'} ${m} days`} tone={best >= m ? 'warning' : 'muted'} />
          ))}
        </View>

        <Button
          title={h.isActive ? 'Archive habit' : 'Restore habit'}
          variant="secondary"
          icon="archive-outline"
          onPress={async () => {
            await setActive(db, h.id, !h.isActive);
            await syncHabitReminder(db, h.id);
            await reload();
          }}
        />
        <AppText variant="caption" tone="subtle">
          Archiving hides the habit and stops reminders but keeps its history.
        </AppText>
        <Button
          title="Delete permanently"
          variant="danger"
          icon="trash-outline"
          onPress={async () => {
            if (await confirmDestructive('Delete habit?', 'The habit and all its history will be removed. Archive it instead to keep history.')) {
              for (const n of h.notificationIds) await cancelNotification(n);
              await deleteHabit(db, h.id);
              router.back();
            }
          }}
        />
      </Screen>
      <Sheet visible={!!editDay} onClose={() => setEditDay(null)} title={editDay ? formatDate(editDay, 'long') : ''}>
        <View style={{ padding: 16, gap: 12 }}>
          <TextField label={h.unit || 'Amount'} value={editValue} onChangeText={setEditValue} keyboardType="number-pad" suffix={`/ ${h.targetValue}`} autoFocus />
          <Button
            title="Save"
            onPress={async () => {
              const n = Math.max(0, Math.floor(Number(editValue.replace(/,/g, '')) || 0));
              await setCompletion(db, h.id, editDay!, n, h.targetValue);
              setEditDay(null);
              await reload();
            }}
          />
          {editDay && !isScheduled(h, editDay) ? <AppText variant="caption" tone="muted">This day wasn’t scheduled, so it won’t affect streaks.</AppText> : null}
        </View>
      </Sheet>
      <View style={{ height: 0, backgroundColor: colors.background }} />
    </>
  );
}

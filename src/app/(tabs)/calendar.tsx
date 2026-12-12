import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import { View } from 'react-native';

import { AppText, Card, Divider, EmptyState, ListRow, LoadingView, MonthGrid, MonthNavigator, Screen, SectionHeader, type IconName } from '@/components/ui';
import { listCompletions, listHabits } from '@/db/repositories';
import { isDone, isScheduled } from '@/features/habits';
import { dailyCompletion } from '@/features/overview';
import { useFocusData } from '@/hooks/useAsync';
import { useWeekStart } from '@/hooks/useSettings';
import { useToday } from '@/hooks/useToday';
import { endOfMonth, formatDate, parts, type DateKey } from '@/lib/date';
import { useTheme } from '@/theme/ThemeProvider';

export default function Calendar() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const today = useToday();
  const [weekStart] = useWeekStart();
  const [ym, setYm] = useState(() => ({ year: parts(today).year, month: parts(today).month }));
  const [selected, setSelected] = useState<DateKey>(today);
  const from = `${ym.year}-${String(ym.month).padStart(2, '0')}-01`;
  const to = endOfMonth(from);
  const { data, loading } = useFocusData(async () => ({ habits: await listHabits(db, true), completions: await listCompletions(db, { from, to }) }), [db, from]);
  if (loading || !data) return <LoadingView />;
  if (!data.habits.length) return <Screen><EmptyState icon="calendar-outline" title="Nothing to show yet" message="Create a habit to see your progress here." /></Screen>;

  const items = data.habits.map((h) => ({ habit: h, completions: data.completions.filter((c) => c.habitId === h.id) }));
  const daily = dailyCompletion(items, from, to > today ? today : to);
  const heat: Record<DateKey, number> = {};
  for (const [d, v] of Object.entries(daily)) heat[d] = v.rate;
  const dayItems = items.filter((i) => isScheduled(i.habit, selected) && (i.habit.isActive || i.completions.some((c) => c.date === selected)));

  return (
    <Screen>
      <Card>
        <MonthNavigator year={ym.year} month={ym.month} onChange={(year, month) => setYm({ year, month })} />
        <MonthGrid year={ym.year} month={ym.month} heat={heat} selected={selected} onSelect={setSelected} weekStartsOn={weekStart} />
        <AppText variant="caption" tone="muted" style={{ marginTop: 8 }}>
          Darker days mean more of that day’s scheduled habits were completed.
        </AppText>
      </Card>
      <SectionHeader title={formatDate(selected, 'long')} />
      <Card>
        {selected > today ? (
          <AppText tone="muted">This day hasn’t happened yet.</AppText>
        ) : dayItems.length === 0 ? (
          <AppText tone="muted">No habits were scheduled.</AppText>
        ) : (
          dayItems.map((i, idx) => {
            const v = i.completions.find((c) => c.date === selected)?.completedValue ?? 0;
            const ok = isDone(v, i.habit.targetValue);
            return (
              <View key={i.habit.id}>
                {idx ? <Divider /> : null}
                <ListRow
                  title={i.habit.title}
                  subtitle={i.habit.targetValue > 1 ? `${v} / ${i.habit.targetValue} ${i.habit.unit}` : ok ? 'Done' : 'Not done'}
                  icon={i.habit.icon as IconName}
                  iconColor={i.habit.color}
                  right={<Ionicons name={ok ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={ok ? colors.success : colors.textSubtle} />}
                  onPress={() => router.push({ pathname: '/habit/[id]', params: { id: i.habit.id } })}
                />
              </View>
            );
          })
        )}
      </Card>
    </Screen>
  );
}

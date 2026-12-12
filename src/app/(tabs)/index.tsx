import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, View } from 'react-native';

import { HabitRow } from '@/components/HabitRow';
import { AppText, Button, Card, EmptyState, Fab, LoadingView, Ring, Screen, SectionHeader } from '@/components/ui';
import content from '@/data/content.json';
import { listCompletions, listHabits, setCompletion } from '@/db/repositories';
import { currentStreak, isDone, isScheduled, milestoneReached } from '@/features/habits';
import { useFocusData } from '@/hooks/useAsync';
import { useToday } from '@/hooks/useToday';
import { addDays, formatDate } from '@/lib/date';
import { loadSampleHabits } from '@/services/sampleData';
import { useTheme } from '@/theme/ThemeProvider';

export default function Today() {
  const db = useSQLiteContext();
  const { colors, radius } = useTheme();
  const today = useToday();
  const [toast, setToast] = useState<string | null>(null);
  const toastAnim = useRef(new Animated.Value(0)).current;
  const { data, loading, reload } = useFocusData(async () => {
    const habits = await listHabits(db);
    const completions = await listCompletions(db, { from: addDays(today, -400) });
    return { habits, completions };
  }, [db, today]);

  useEffect(() => {
    if (!toast) return;
    Animated.sequence([
      Animated.timing(toastAnim, { toValue: 1, duration: 250, useNativeDriver: true }),
      Animated.delay(2200),
      Animated.timing(toastAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
    ]).start(() => setToast(null));
  }, [toast, toastAnim]);

  if (loading || !data) return <LoadingView />;

  const byHabit = new Map<string, typeof data.completions>();
  for (const c of data.completions) {
    const l = byHabit.get(c.habitId) ?? [];
    l.push(c);
    byHabit.set(c.habitId, l);
  }
  const valueOf = (id: string) => byHabit.get(id)?.find((c) => c.date === today)?.completedValue ?? 0;
  const due = data.habits.filter((h) => isScheduled(h, today));
  const notDue = data.habits.filter((h) => !isScheduled(h, today));
  const doneCount = due.filter((h) => isDone(valueOf(h.id), h.targetValue)).length;
  const band = doneCount === 0 ? 'none' : doneCount === due.length ? 'all' : 'some';
  const msgs = content.encouragement[band];
  const msg = msgs[Number(today.slice(8)) % msgs.length];

  const change = async (habitId: string, target: number, value: number) => {
    const h = data.habits.find((x) => x.id === habitId)!;
    await setCompletion(db, habitId, today, value, target);
    const after = [...(byHabit.get(habitId) ?? []).filter((c) => c.date !== today), { date: today, completedValue: value }];
    const streak = currentStreak(h, after, today);
    if (isDone(value, target) && !isDone(valueOf(habitId), target)) {
      const m = milestoneReached(streak);
      if (m) setToast(`🔥 ${m}-day streak on ${h.title}!`);
    }
    await reload();
  };

  return (
    <View style={{ flex: 1 }}>
      <Screen contentStyle={{ paddingBottom: 110 }}>
        <AppText tone="muted">{formatDate(today, 'long')}</AppText>
        {data.habits.length === 0 ? (
          <>
            <EmptyState icon="sunny-outline" title="Start your first habit" message="Pick something small you want to do regularly." actionLabel="Create habit" onAction={() => router.push('/habit/edit')} />
            <Button title="Add example habits" variant="ghost" icon="sparkles-outline" onPress={async () => { await loadSampleHabits(db); await reload(); }} />
          </>
        ) : (
          <>
            <Card>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
                <Ring progress={due.length ? doneCount / due.length : 0} size={84} thickness={9}>
                  <AppText variant="subheading">
                    {doneCount}/{due.length}
                  </AppText>
                </Ring>
                <View style={{ flex: 1, gap: 4 }}>
                  <AppText variant="heading">{due.length === 0 ? 'Rest day' : band === 'all' ? 'All done!' : `${due.length - doneCount} to go`}</AppText>
                  <AppText tone="muted">{due.length === 0 ? 'Nothing scheduled today.' : msg}</AppText>
                </View>
              </View>
            </Card>
            {due.length ? <SectionHeader title="Today" /> : null}
            {due.map((h) => (
              <HabitRow key={h.id} habit={h} value={valueOf(h.id)} streak={currentStreak(h, byHabit.get(h.id) ?? [], today)} onChange={(v) => void change(h.id, h.targetValue, v)} />
            ))}
            {notDue.length ? (
              <>
                <SectionHeader title="Not scheduled today" />
                {notDue.map((h) => (
                  <Card key={h.id} onPress={() => router.push({ pathname: '/habit/[id]', params: { id: h.id } })} tone="alt">
                    <AppText variant="label" tone="muted">
                      {h.title}
                    </AppText>
                  </Card>
                ))}
              </>
            ) : null}
          </>
        )}
      </Screen>
      {toast ? (
        <Animated.View
          pointerEvents="none"
          accessibilityLiveRegion="polite"
          style={{ position: 'absolute', top: 12, left: 16, right: 16, opacity: toastAnim, transform: [{ translateY: toastAnim.interpolate({ inputRange: [0, 1], outputRange: [-20, 0] }) }] }}
        >
          <View style={{ backgroundColor: colors.text, borderRadius: radius.lg, padding: 14 }}>
            <AppText color={colors.background} weight="700" align="center">
              {toast}
            </AppText>
          </View>
        </Animated.View>
      ) : null}
      <Fab accessibilityLabel="Create habit" onPress={() => router.push('/habit/edit')} />
    </View>
  );
}

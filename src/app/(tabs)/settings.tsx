import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';

import { AppText, Button, Card, Divider, ListRow, Screen, SectionHeader, SegmentedControl, ThemeModePicker, type IconName } from '@/components/ui';
import { AboutSection } from '@/components/AboutSection';
import { APP_CONFIG } from '@/constants/app';
import { listHabits } from '@/db/repositories';
import { useFocusData } from '@/hooks/useAsync';
import { useWeekStart } from '@/hooks/useSettings';
import { confirmDestructive, notify } from '@/lib/confirm';
import { cancelAllNotifications } from '@/services/notifications';
import { loadSampleHabits } from '@/services/sampleData';

export default function Settings() {
  const db = useSQLiteContext();
  const [weekStart, setWeekStart] = useWeekStart();
  const { data: archived, reload } = useFocusData(async () => (await listHabits(db, true)).filter((h) => !h.isActive), [db]);
  return (
    <Screen>
      <SectionHeader title="Preferences" />
      <Card>
        <View style={{ gap: 16 }}>
          <ThemeModePicker />
          <SegmentedControl label="Week starts on" value={String(weekStart)} onChange={(v) => setWeekStart(Number(v))} options={[{ value: '1', label: 'Monday' }, { value: '0', label: 'Sunday' }, { value: '6', label: 'Saturday' }]} />
        </View>
      </Card>
      <SectionHeader title={`Archived habits (${archived?.length ?? 0})`} />
      <Card>
        {!archived?.length ? (
          <AppText tone="muted">Archived habits keep their history and can be restored at any time.</AppText>
        ) : (
          archived.map((h, i) => (
            <View key={h.id}>
              {i ? <Divider /> : null}
              <ListRow title={h.title} icon={h.icon as IconName} iconColor={h.color} chevron onPress={() => router.push({ pathname: '/habit/[id]', params: { id: h.id } })} />
            </View>
          ))
        )}
      </Card>
      <SectionHeader title="Data" />
      <Card>
        <View style={{ gap: 10 }}>
          <Button title="Add example habits" variant="secondary" icon="sparkles-outline" onPress={async () => { await loadSampleHabits(db); notify('Examples added', 'Three habits with two weeks of history.'); }} />
          <Button
            title="Delete all data"
            variant="danger"
            icon="trash-outline"
            onPress={async () => {
              if (await confirmDestructive('Delete everything?', 'All habits, history and reminders will be removed.', 'Delete everything')) {
                await cancelAllNotifications();
                await db.execAsync('DELETE FROM habit_completions; DELETE FROM habits;');
                await reload();
                notify('All data deleted');
              }
            }}
          />
        </View>
      </Card>
      <AppText variant="caption" tone="subtle" align="center">
        {APP_CONFIG.name} works offline. Days follow your phone’s local time zone.
      </AppText>
      <AboutSection />
    </Screen>
  );
}

import { Stack } from 'expo-router';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import React, { useEffect } from 'react';
import { AppState, View } from 'react-native';

import { AppProviders, useStackOptions } from '@/components/AppProviders';
import { AppText, Button, LoadingView } from '@/components/ui';
import { APP_CONFIG } from '@/constants/app';
import { initDatabase } from '@/db/schema';
import { useOnboardingDone } from '@/hooks/useSettings';
import { configureNotifications } from '@/services/notifications';
import { refreshIntervalReminders } from '@/services/habitReminders';

configureNotifications();

function Refresher() {
  const db = useSQLiteContext();
  useEffect(() => {
    void refreshIntervalReminders(db).catch(() => undefined);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') void refreshIntervalReminders(db).catch(() => undefined);
    });
    return () => sub.remove();
  }, [db]);
  return null;
}

function RootStack() {
  const options = useStackOptions();
  const [done, , ready] = useOnboardingDone();
  if (!ready) return <LoadingView />;
  return (
    <>
      <Refresher />
      <Stack screenOptions={options}>
        <Stack.Protected guard={!done}>
          <Stack.Screen name="onboarding" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={done}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="habit/edit" options={{ presentation: 'modal', title: 'Habit' }} />
          <Stack.Screen name="habit/[id]" options={{ title: 'Habit' }} />
        </Stack.Protected>
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [dbError, setDbError] = React.useState<Error | null>(null);
  const [attempt, setAttempt] = React.useState(0);
  return (
    <AppProviders>
      {dbError ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 }}>
          <AppText variant="heading">Could not open your data</AppText>
          <AppText tone="muted" align="center">{dbError.message}</AppText>
          <Button title="Try again" onPress={() => { setDbError(null); setAttempt((a) => a + 1); }} />
        </View>
      ) : (
        <SQLiteProvider key={attempt} databaseName={APP_CONFIG.databaseName} onInit={initDatabase} onError={setDbError}>
          <RootStack />
        </SQLiteProvider>
      )}
    </AppProviders>
  );
}

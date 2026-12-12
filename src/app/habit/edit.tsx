import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { AppText, Button, Chip, ChipRow, ColorPicker, DateField, IconPicker, LoadingView, Row, Screen, SectionHeader, SegmentedControl, SwitchRow, TextField, TimeField, type IconName } from '@/components/ui';
import content from '@/data/content.json';
import { getHabit, saveHabit } from '@/db/repositories';
import { describeFrequency, type Frequency, type FrequencyType } from '@/features/habits';
import { notify } from '@/lib/confirm';
import { todayKey, WEEKDAY_SHORT } from '@/lib/date';
import { syncHabitReminder } from '@/services/habitReminders';
import { useTheme } from '@/theme/ThemeProvider';

const ICONS: readonly IconName[] = ['book', 'water', 'barbell', 'leaf', 'walk', 'create', 'bed', 'nutrition', 'bicycle', 'musical-notes', 'code-slash', 'language', 'heart', 'medkit', 'sunny', 'moon', 'cafe', 'ban', 'phone-portrait', 'brush'];

export default function EditHabit() {
  const db = useSQLiteContext();
  const { colors, radius } = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [loaded, setLoaded] = useState(!id);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState<IconName>('sunny');
  const [color, setColor] = useState('#F59E0B');
  const [freq, setFreq] = useState<Frequency>({ type: 'daily', weekdays: [1, 2, 3, 4, 5], intervalDays: 2 });
  const [counted, setCounted] = useState(false);
  const [target, setTarget] = useState('1');
  const [unit, setUnit] = useState('');
  const [reminder, setReminder] = useState<string | null>(null);
  const [startDate, setStartDate] = useState(todayKey());
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    getHabit(db, id).then((h) => {
      if (h) {
        setTitle(h.title);
        setDescription(h.description);
        setIcon(h.icon as IconName);
        setColor(h.color);
        setFreq({ ...h.frequency, weekdays: h.frequency.weekdays.length ? h.frequency.weekdays : [1, 2, 3, 4, 5], intervalDays: h.frequency.intervalDays || 2 });
        setCounted(h.targetValue > 1);
        setTarget(String(h.targetValue));
        setUnit(h.unit);
        setReminder(h.reminderTime);
        setStartDate(h.startDate);
      }
      setLoaded(true);
    });
  }, [db, id]);

  const toggleDay = (d: number) => setFreq((f) => ({ ...f, weekdays: f.weekdays.includes(d) ? f.weekdays.filter((x) => x !== d) : [...f.weekdays, d].sort() }));

  const onSave = async () => {
    const e: Record<string, string | undefined> = {};
    if (!title.trim()) e.title = 'Give your habit a name.';
    else if (title.trim().length > 40) e.title = 'Keep it under 40 characters.';
    const t = counted ? Number(target) : 1;
    if (counted && (!Number.isInteger(t) || t < 2 || t > 100000)) e.target = 'Enter a whole number from 2 to 100,000.';
    if (freq.type === 'weekdays' && freq.weekdays.length === 0) e.freq = 'Pick at least one day.';
    if (freq.type === 'interval' && (!Number.isInteger(freq.intervalDays) || freq.intervalDays < 2 || freq.intervalDays > 30)) e.freq = 'Choose an interval from 2 to 30 days.';
    setErrors(e);
    if (Object.values(e).some(Boolean)) return;
    setSaving(true);
    try {
      const hid = await saveHabit(db, { id, title, description, icon, color, frequency: freq, targetValue: t, unit: counted ? unit : '', reminderTime: reminder, startDate });
      const r = await syncHabitReminder(db, hid, !!reminder);
      if (r === 'denied') notify('Reminder not scheduled', 'Notifications are turned off for this app. You can turn them on in system settings.');
      router.back();
    } catch (err) {
      notify('Could not save', err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  if (!loaded) return <LoadingView />;

  return (
    <>
      <Stack.Screen options={{ title: id ? 'Edit habit' : 'New habit' }} />
      <Screen bottomInset footer={<Button title={id ? 'Save' : 'Create habit'} size="lg" onPress={onSave} loading={saving} />}>
        {!id ? (
          <ChipRow>
            {content.templates.map((t) => (
              <Chip
                key={t.title}
                label={t.title}
                icon={t.icon as IconName}
                color={t.color}
                selected={title === t.title}
                onPress={() => {
                  setTitle(t.title);
                  setIcon(t.icon as IconName);
                  setColor(t.color);
                  setCounted(t.target > 1);
                  setTarget(String(t.target));
                  setUnit(t.unit);
                }}
              />
            ))}
          </ChipRow>
        ) : null}
        <TextField label="Habit" value={title} onChangeText={setTitle} error={errors.title} maxLength={40} placeholder="e.g. Read before bed" />
        <TextField label="Description (optional)" value={description} onChangeText={setDescription} maxLength={200} placeholder="Why it matters" />

        <SectionHeader title="Frequency" />
        <SegmentedControl<FrequencyType>
          value={freq.type}
          onChange={(type) => setFreq((f) => ({ ...f, type }))}
          options={[
            { value: 'daily', label: 'Daily' },
            { value: 'weekdays', label: 'Specific days' },
            { value: 'interval', label: 'Custom' },
          ]}
        />
        {freq.type === 'weekdays' ? (
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {[1, 2, 3, 4, 5, 6, 0].map((d) => {
              const on = freq.weekdays.includes(d);
              return (
                <Pressable
                  key={d}
                  onPress={() => toggleDay(d)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={WEEKDAY_SHORT[d]}
                  style={{ width: 44, height: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? color : colors.surfaceAlt }}
                >
                  <AppText variant="label" color={on ? '#fff' : colors.textMuted}>
                    {WEEKDAY_SHORT[d]!.slice(0, 2)}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        ) : null}
        {freq.type === 'interval' ? (
          <Row style={{ alignItems: 'center' }}>
            <AppText>Every</AppText>
            <TextField containerStyle={{ width: 90 }} value={String(freq.intervalDays || '')} onChangeText={(v) => setFreq((f) => ({ ...f, intervalDays: Number(v.replace(/\D/g, '')) || 0 }))} keyboardType="number-pad" accessibilityLabel="Interval in days" />
            <AppText>days</AppText>
          </Row>
        ) : null}
        {errors.freq ? <AppText variant="caption" tone="danger">{errors.freq}</AppText> : <AppText variant="caption" tone="muted">{describeFrequency(freq)}</AppText>}
        <DateField label="Starts on" value={startDate} onChange={setStartDate} />

        <SectionHeader title="Daily target" />
        <SwitchRow label="Track an amount" description="For things like pages, glasses of water or minutes" value={counted} onValueChange={(v) => { setCounted(v); if (v && Number(target) < 2) setTarget('5'); }} />
        {counted ? (
          <Row>
            <TextField containerStyle={{ flex: 1 }} label="Target per day" value={target} onChangeText={setTarget} keyboardType="number-pad" error={errors.target} />
            <TextField containerStyle={{ flex: 1 }} label="Unit" value={unit} onChangeText={setUnit} placeholder="pages" maxLength={15} />
          </Row>
        ) : null}

        <SectionHeader title="Reminder" />
        <SwitchRow label="Remind me" value={!!reminder} onValueChange={(v) => setReminder(v ? '08:00' : null)} description="A local notification on scheduled days" />
        {reminder ? <TimeField label="Time" value={reminder} onChange={setReminder} /> : null}

        <SectionHeader title="Look" />
        <IconPicker value={icon} onChange={setIcon} icons={ICONS} color={color} />
        <ColorPicker value={color} onChange={setColor} />
      </Screen>
    </>
  );
}

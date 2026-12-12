import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';

import { AppText, Button, IconButton, Ring, Sheet, tap, TextField, type IconName } from '@/components/ui';
import { isDone } from '@/features/habits';
import { useTheme } from '@/theme/ThemeProvider';
import type { Habit } from '@/types/models';

interface Props {
  habit: Habit;
  value: number;
  streak: number;
  onChange: (value: number) => void;
}

/** One habit on the Today screen: tap to complete, or +/− for counted habits. */
export function HabitRow({ habit, value, streak, onChange }: Props) {
  const { colors, radius, spacing } = useTheme();
  const [sheet, setSheet] = useState(false);
  const [text, setText] = useState('');
  const done = isDone(value, habit.targetValue);
  const counted = habit.targetValue > 1;
  const smallTarget = habit.targetValue <= 20;
  const progress = Math.min(1, value / Math.max(1, habit.targetValue));

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        padding: spacing.md,
        borderRadius: radius.lg,
        backgroundColor: done ? habit.color + '1F' : colors.surface,
        borderWidth: 1,
        borderColor: done ? habit.color + '66' : colors.border,
      }}
    >
      <Pressable onPress={() => router.push({ pathname: '/habit/[id]', params: { id: habit.id } })} accessibilityRole="button" accessibilityLabel={`${habit.title} details`} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <Ring progress={progress} size={46} thickness={4} color={habit.color}>
          <Ionicons name={habit.icon as IconName} size={20} color={habit.color} />
        </Ring>
        <View style={{ flex: 1 }}>
          <AppText variant="subheading" numberOfLines={1} style={done ? { textDecorationLine: counted ? 'none' : 'line-through', opacity: 0.8 } : undefined}>
            {habit.title}
          </AppText>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {counted ? (
              <AppText variant="caption" tone="muted">
                {value.toLocaleString('en-US')} / {habit.targetValue.toLocaleString('en-US')} {habit.unit}
              </AppText>
            ) : null}
            {streak > 0 ? (
              <AppText variant="caption" tone="warning" weight="600">
                🔥 {streak}
              </AppText>
            ) : null}
          </View>
        </View>
      </Pressable>
      {counted && smallTarget ? (
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <IconButton icon="remove" accessibilityLabel={`Decrease ${habit.title}`} disabled={value <= 0} onPress={() => onChange(Math.max(0, value - 1))} filled />
          <IconButton icon="add" accessibilityLabel={`Increase ${habit.title}`} onPress={() => onChange(value + 1)} color={habit.color} filled />
        </View>
      ) : counted ? (
        <Button
          title={done ? 'Edit' : 'Log'}
          size="sm"
          variant="secondary"
          onPress={() => {
            setText(value ? String(value) : '');
            setSheet(true);
          }}
        />
      ) : (
        <Pressable
          onPress={() => {
            tap();
            onChange(done ? 0 : 1);
          }}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: done }}
          accessibilityLabel={`Mark ${habit.title} ${done ? 'not done' : 'done'}`}
          hitSlop={8}
          style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: habit.color, backgroundColor: done ? habit.color : 'transparent', alignItems: 'center', justifyContent: 'center' }}
        >
          {done ? <Ionicons name="checkmark" size={24} color="#fff" /> : null}
        </Pressable>
      )}
      <Sheet visible={sheet} onClose={() => setSheet(false)} title={habit.title}>
        <View style={{ padding: spacing.lg, gap: spacing.md }}>
          <TextField label={`Today's ${habit.unit || 'amount'}`} value={text} onChangeText={setText} keyboardType="number-pad" autoFocus suffix={`/ ${habit.targetValue.toLocaleString('en-US')}`} />
          <Button
            title="Save"
            onPress={() => {
              const n = Number(text.replace(/,/g, ''));
              onChange(Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0);
              setSheet(false);
            }}
          />
          <Button title="Mark target reached" variant="secondary" onPress={() => { onChange(habit.targetValue); setSheet(false); }} />
        </View>
      </Sheet>
    </View>
  );
}

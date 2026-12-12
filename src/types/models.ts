import type { Frequency } from '@/features/habits';

export interface Habit {
  id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
  frequency: Frequency;
  /** 1 for yes/no habits; higher for counted habits (pages, glasses…). */
  targetValue: number;
  unit: string;
  /** "HH:MM" or null */
  reminderTime: string | null;
  notificationIds: string[];
  startDate: string;
  createdAt: string;
  /** false = archived (history is kept). */
  isActive: boolean;
}

export interface HabitCompletion {
  id: string;
  habitId: string;
  date: string;
  completedValue: number;
  isCompleted: boolean;
}

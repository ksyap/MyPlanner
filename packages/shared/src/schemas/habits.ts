import { z } from 'zod';
import { isoDateSchema } from './common';

export const habitFrequencySchema = z.enum(['daily', 'weekly']);
export type HabitFrequency = z.infer<typeof habitFrequencySchema>;

export const HABIT_COLORS = [
  '#2E5E4E',
  '#3E6B89',
  '#C27D38',
  '#6E5A7E',
  '#4B866B',
  '#B85D5B',
  '#3B7EA1',
  '#9B7646',
] as const;

export const habitLogSchema = z.object({
  id: z.string(),
  habitId: z.string(),
  date: isoDateSchema,
  completed: z.boolean(),
  count: z.number().int().min(0),
  note: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const habitStatsSchema = z.object({
  currentStreak: z.number().int().min(0),
  bestStreak: z.number().int().min(0),
  streakUnit: z.enum(['days', 'weeks']),
  completionRate30d: z.number().int().min(0).max(100),
  completionsThisWeek: z.number().int().min(0),
  totalCompletions: z.number().int().min(0),
  completedToday: z.boolean(),
});

export const habitSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  category: z.string(),
  color: z.string(),
  icon: z.string(),
  frequencyType: habitFrequencySchema,
  targetPerWeek: z.number().int().min(1).max(7),
  archived: z.boolean(),
  sortOrder: z.number().int(),
  stats: habitStatsSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const createHabitSchema = z.object({
  name: z.string().trim().min(1, 'Habit name is required').max(120),
  description: z.string().trim().max(500).optional().default(''),
  category: z.string().trim().min(1).max(40).optional().default('Health'),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Expected 6-digit hex color')
    .optional()
    .default('#2E5E4E'),
  icon: z.string().trim().max(40).optional().default('check-circle'),
  frequencyType: habitFrequencySchema.optional().default('daily'),
  targetPerWeek: z.number().int().min(1).max(7).optional().default(7),
});

export const updateHabitSchema = z.object({
  name: z.string().trim().min(1, 'Habit name is required').max(120).optional(),
  description: z.string().trim().max(500).optional(),
  category: z.string().trim().min(1).max(40).optional(),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Expected 6-digit hex color')
    .optional(),
  icon: z.string().trim().max(40).optional(),
  frequencyType: habitFrequencySchema.optional(),
  targetPerWeek: z.number().int().min(1).max(7).optional(),
  archived: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(10000).optional(),
});

export const toggleHabitLogSchema = z.object({
  date: isoDateSchema,
  completed: z.boolean(),
  note: z.string().trim().max(300).nullable().optional(),
});

export const habitDailyTrendPointSchema = z.object({
  date: isoDateSchema,
  completedCount: z.number().int().min(0),
  totalActive: z.number().int().min(0),
  rate: z.number().int().min(0).max(100),
});

export type HabitLog = z.infer<typeof habitLogSchema>;
export type HabitStats = z.infer<typeof habitStatsSchema>;
export type Habit = z.infer<typeof habitSchema>;
export type CreateHabitInput = z.infer<typeof createHabitSchema>;
export type UpdateHabitInput = z.infer<typeof updateHabitSchema>;
export type ToggleHabitLogInput = z.infer<typeof toggleHabitLogSchema>;
export type HabitDailyTrendPoint = z.infer<typeof habitDailyTrendPointSchema>;

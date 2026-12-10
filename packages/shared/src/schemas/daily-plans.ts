import { z } from 'zod';
import { isoDateSchema, timeHHmmSchema } from './common';

export const TIME_BLOCK_CATEGORIES = [
  'Deep Focus',
  'Meeting',
  'Admin',
  'Health',
  'Learning',
  'Personal',
  'Rest',
] as const;

export const dailyTimeBlockSchema = z.object({
  id: z.string(),
  date: isoDateSchema,
  startTime: timeHHmmSchema,
  endTime: timeHHmmSchema,
  title: z.string(),
  category: z.string(),
  taskId: z.string().nullable(),
  completed: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const createTimeBlockSchema = z
  .object({
    startTime: timeHHmmSchema,
    endTime: timeHHmmSchema,
    title: z.string().trim().min(1, 'Time block title is required').max(140),
    category: z.string().trim().min(1).max(40).optional().default('Deep Focus'),
    taskId: z.string().min(1).nullable().optional(),
    completed: z.boolean().optional().default(false),
  })
  .refine((data) => data.endTime > data.startTime, {
    message: 'End time must be after start time',
    path: ['endTime'],
  });

export const updateTimeBlockSchema = z
  .object({
    startTime: timeHHmmSchema.optional(),
    endTime: timeHHmmSchema.optional(),
    title: z.string().trim().min(1, 'Time block title is required').max(140).optional(),
    category: z.string().trim().min(1).max(40).optional(),
    taskId: z.string().min(1).nullable().optional(),
    completed: z.boolean().optional(),
  })
  .refine(
    (data) => {
      if (data.startTime && data.endTime) {
        return data.endTime > data.startTime;
      }
      return true;
    },
    {
      message: 'End time must be after start time',
      path: ['endTime'],
    },
  );

export const dailyPlanSchema = z.object({
  id: z.string().nullable(),
  date: isoDateSchema,
  highlights: z.string(),
  tomorrowPriorities: z.array(z.string()),
  notes: z.string(),
  createdAt: z.string().nullable(),
  updatedAt: z.string().nullable(),
});

export const upsertDailyPlanSchema = z.object({
  highlights: z.string().max(4000).optional(),
  tomorrowPriorities: z.array(z.string().trim().min(1).max(200)).max(10).optional(),
  notes: z.string().max(6000).optional(),
});

export type DailyTimeBlock = z.infer<typeof dailyTimeBlockSchema>;
export type CreateTimeBlockInput = z.infer<typeof createTimeBlockSchema>;
export type UpdateTimeBlockInput = z.infer<typeof updateTimeBlockSchema>;
export type DailyPlan = z.infer<typeof dailyPlanSchema>;
export type UpsertDailyPlanInput = z.infer<typeof upsertDailyPlanSchema>;

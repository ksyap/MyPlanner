import { z } from 'zod';
import { isoDateSchema, isoMonthSchema } from './common';
import { taskSchema } from './tasks';
import { dailyTimeBlockSchema } from './daily-plans';
import { eventOccurrenceSchema } from './events';
import { holidaySchema } from './holidays';
import { habitLogSchema, habitSchema } from './habits';

export const dashboardGoalPreviewSchema = z.object({
  id: z.string(),
  title: z.string(),
  category: z.string(),
  horizon: z.string(),
  status: z.string(),
  progress: z.number().int().min(0).max(100),
  targetDate: isoDateSchema.nullable(),
});

export const dashboardReflectionPreviewSchema = z.object({
  date: isoDateSchema,
  exists: z.boolean(),
  title: z.string(),
  mood: z.number().int().min(1).max(5).nullable(),
  gratitude: z.array(z.string()),
  snippet: z.string(),
  reflection: z.string(),
  tags: z.array(z.string()),
  updatedAt: z.string().nullable(),
});

export const dashboardSummarySchema = z.object({
  date: isoDateSchema,
  month: isoMonthSchema,
  weekDates: z.array(isoDateSchema).length(7),
  tasks: z.object({
    topPriorities: z.array(taskSchema),
    todayTotal: z.number().int(),
    todayCompleted: z.number().int(),
    upcomingIncomplete: z.array(taskSchema),
    allForDate: z.array(taskSchema),
    yesterdayDate: isoDateSchema,
    yesterdayCarryoverCount: z.number().int().min(0),
    yesterdayIncompleteCount: z.number().int().min(0),
    yesterdayQueuedPrioritiesCount: z.number().int().min(0),
  }),
  timeBlocks: z.array(dailyTimeBlockSchema),
  calendar: z.object({
    upcomingEvents: z.array(eventOccurrenceSchema),
    upcomingHolidays: z.array(holidaySchema),
  }),
  habits: z.object({
    totalActive: z.number().int(),
    completedToday: z.number().int(),
    completionRateToday: z.number().int().min(0).max(100),
    weekStart: isoDateSchema,
    weekEnd: isoDateSchema,
    items: z.array(habitSchema),
    weekLogs: z.array(habitLogSchema),
  }),
  reflection: dashboardReflectionPreviewSchema,
  goals: z.object({
    activeCount: z.number().int(),
    completedCount: z.number().int(),
    averageProgress: z.number().int().min(0).max(100),
    highlights: z.array(dashboardGoalPreviewSchema),
  }),
  finance: z.object({
    month: isoMonthSchema,
    incomeSen: z.number().int(),
    expenseSen: z.number().int(),
    netSavingsSen: z.number().int(),
    budgetLimitSen: z.number().int(),
  }),
});

export type DashboardGoalPreview = z.infer<typeof dashboardGoalPreviewSchema>;
export type DashboardReflectionPreview = z.infer<typeof dashboardReflectionPreviewSchema>;
export type DashboardSummary = z.infer<typeof dashboardSummarySchema>;

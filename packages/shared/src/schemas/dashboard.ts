import { z } from 'zod';
import { isoDateSchema, isoMonthSchema } from './common';
import { taskSchema } from './tasks';
import { eventOccurrenceSchema } from './events';
import { holidaySchema } from './holidays';

export const dashboardGoalPreviewSchema = z.object({
  id: z.string(),
  title: z.string(),
  category: z.string(),
  horizon: z.string(),
  status: z.string(),
  progress: z.number().int().min(0).max(100),
  targetDate: isoDateSchema.nullable(),
});

export const dashboardSummarySchema = z.object({
  date: isoDateSchema,
  month: isoMonthSchema,
  tasks: z.object({
    topPriorities: z.array(taskSchema),
    todayTotal: z.number().int(),
    todayCompleted: z.number().int(),
    upcomingIncomplete: z.array(taskSchema),
  }),
  calendar: z.object({
    upcomingEvents: z.array(eventOccurrenceSchema),
    upcomingHolidays: z.array(holidaySchema),
  }),
  habits: z.object({
    totalActive: z.number().int(),
    completedToday: z.number().int(),
    completionRateToday: z.number().int().min(0).max(100),
  }),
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
export type DashboardSummary = z.infer<typeof dashboardSummarySchema>;

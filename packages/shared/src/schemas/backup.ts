import { z } from 'zod';
import { isoDateSchema, isoMonthSchema, themePreferenceSchema } from './common';
import { holidayRegionPrefSchema } from './settings';

const backupSettingsSchema = z
  .object({
    timezone: z.string(),
    currency: z.string(),
    theme: themePreferenceSchema,
    holidayRegion: holidayRegionPrefSchema,
    customAffirmation: z.string().nullable(),
    dashboardLayoutJson: z.string(),
  })
  .optional();

const rawTaskRowSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  notes: z.string().nullable(),
  priority: z.string(),
  category: z.string(),
  status: z.string(),
  scheduledDate: isoDateSchema.nullable(),
  dueDate: isoDateSchema.nullable(),
  isTopPriority: z.boolean(),
  topPriorityRank: z.number().int().nullable(),
  completedAt: z.string().nullable(),
  sortOrder: z.number().int(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const rawDailyPlanRowSchema = z.object({
  id: z.string().min(1),
  date: isoDateSchema,
  highlights: z.string(),
  tomorrowPrioritiesJson: z.string(),
  notes: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const rawTimeBlockRowSchema = z.object({
  id: z.string().min(1),
  date: isoDateSchema,
  startTime: z.string(),
  endTime: z.string(),
  title: z.string(),
  category: z.string(),
  taskId: z.string().nullable(),
  completed: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const rawEventRowSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  description: z.string().nullable(),
  category: z.string(),
  color: z.string(),
  startDate: isoDateSchema,
  endDate: isoDateSchema,
  startTime: z.string().nullable(),
  endTime: z.string().nullable(),
  allDay: z.boolean(),
  recurrence: z.string(),
  recurrenceUntil: isoDateSchema.nullable(),
  reminderMinutes: z.number().int().nullable(),
  location: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const rawHolidayRowSchema = z.object({
  id: z.string().min(1),
  date: isoDateSchema,
  name: z.string(),
  region: z.string(),
  isReplacement: z.boolean(),
  isObserved: z.boolean(),
  notes: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const rawGoalRowSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  description: z.string(),
  category: z.string(),
  horizon: z.string(),
  year: z.number().int(),
  quarter: z.number().int().nullable(),
  month: z.number().int().nullable(),
  startDate: isoDateSchema.nullable(),
  targetDate: isoDateSchema.nullable(),
  status: z.string(),
  progressMode: z.string(),
  manualProgress: z.number().int(),
  notes: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const rawGoalMilestoneRowSchema = z.object({
  id: z.string().min(1),
  goalId: z.string().min(1),
  title: z.string(),
  completed: z.boolean(),
  dueDate: isoDateSchema.nullable(),
  sortOrder: z.number().int(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const rawHabitRowSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  description: z.string(),
  category: z.string(),
  color: z.string(),
  icon: z.string(),
  frequencyType: z.string(),
  targetPerWeek: z.number().int(),
  archived: z.boolean(),
  sortOrder: z.number().int(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const rawHabitLogRowSchema = z.object({
  id: z.string().min(1),
  habitId: z.string().min(1),
  date: isoDateSchema,
  completed: z.boolean(),
  count: z.number().int(),
  note: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const rawJournalRowSchema = z.object({
  id: z.string().min(1),
  date: isoDateSchema,
  title: z.string(),
  contentMarkdown: z.string(),
  mood: z.number().int().nullable(),
  gratitudeJson: z.string(),
  reflection: z.string(),
  memorableMoments: z.string(),
  lessonsLearned: z.string(),
  tagsJson: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const rawExpenseCategoryRowSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  color: z.string(),
  icon: z.string(),
  sortOrder: z.number().int(),
  isArchived: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const rawIncomeRowSchema = z.object({
  id: z.string().min(1),
  date: isoDateSchema,
  month: isoMonthSchema,
  source: z.string(),
  category: z.string(),
  amountSen: z.number().int(),
  notes: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const rawExpenseRowSchema = z.object({
  id: z.string().min(1),
  date: isoDateSchema,
  month: isoMonthSchema,
  categoryId: z.string().min(1),
  description: z.string(),
  amountSen: z.number().int(),
  paymentMethod: z.string(),
  notes: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const rawMonthlyBudgetRowSchema = z.object({
  id: z.string().min(1),
  month: isoMonthSchema,
  categoryId: z.string().min(1),
  limitSen: z.number().int(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const rawMonthlyReviewRowSchema = z.object({
  id: z.string().min(1),
  month: isoMonthSchema,
  achievements: z.string(),
  goalsSummary: z.string(),
  memorableMoments: z.string(),
  challenges: z.string(),
  improvements: z.string(),
  nextMonthFocus: z.string(),
  rating: z.number().int().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const backupPayloadSchema = z.object({
  version: z.literal(1),
  app: z.literal('myplanner-2027'),
  exportedAt: z.string(),
  timezone: z.string(),
  currency: z.string(),
  data: z.object({
    settings: backupSettingsSchema,
    tasks: z.array(rawTaskRowSchema),
    dailyPlans: z.array(rawDailyPlanRowSchema),
    dailyTimeBlocks: z.array(rawTimeBlockRowSchema),
    events: z.array(rawEventRowSchema),
    holidays: z.array(rawHolidayRowSchema),
    goals: z.array(rawGoalRowSchema),
    goalMilestones: z.array(rawGoalMilestoneRowSchema),
    habits: z.array(rawHabitRowSchema),
    habitLogs: z.array(rawHabitLogRowSchema),
    journalEntries: z.array(rawJournalRowSchema),
    expenseCategories: z.array(rawExpenseCategoryRowSchema),
    incomes: z.array(rawIncomeRowSchema),
    expenses: z.array(rawExpenseRowSchema),
    monthlyBudgets: z.array(rawMonthlyBudgetRowSchema),
    monthlyReviews: z.array(rawMonthlyReviewRowSchema),
  }),
});

export const backupPreviewSchema = z.object({
  version: z.number().int(),
  exportedAt: z.string(),
  counts: z.object({
    tasks: z.number().int(),
    dailyPlans: z.number().int(),
    dailyTimeBlocks: z.number().int(),
    events: z.number().int(),
    holidays: z.number().int(),
    goals: z.number().int(),
    goalMilestones: z.number().int(),
    habits: z.number().int(),
    habitLogs: z.number().int(),
    journalEntries: z.number().int(),
    expenseCategories: z.number().int(),
    incomes: z.number().int(),
    expenses: z.number().int(),
    monthlyBudgets: z.number().int(),
    monthlyReviews: z.number().int(),
  }),
  totalRecords: z.number().int(),
});

export type BackupPayload = z.infer<typeof backupPayloadSchema>;
export type BackupPreview = z.infer<typeof backupPreviewSchema>;

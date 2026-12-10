import { z } from 'zod';
import { isoMonthSchema } from './common';

export const monthlyReviewSchema = z.object({
  id: z.string().nullable(),
  month: isoMonthSchema,
  achievements: z.string(),
  goalsSummary: z.string(),
  memorableMoments: z.string(),
  challenges: z.string(),
  improvements: z.string(),
  nextMonthFocus: z.string(),
  rating: z.number().int().min(1).max(10).nullable(),
  createdAt: z.string().nullable(),
  updatedAt: z.string().nullable(),
});

export const upsertMonthlyReviewSchema = z.object({
  achievements: z.string().max(6000).optional().default(''),
  goalsSummary: z.string().max(6000).optional().default(''),
  memorableMoments: z.string().max(6000).optional().default(''),
  challenges: z.string().max(6000).optional().default(''),
  improvements: z.string().max(6000).optional().default(''),
  nextMonthFocus: z.string().max(6000).optional().default(''),
  rating: z.number().int().min(1).max(10).nullable().optional(),
});

export const monthlySnapshotSchema = z.object({
  month: isoMonthSchema,
  tasksCompleted: z.number().int(),
  tasksTotal: z.number().int(),
  goalsCompleted: z.number().int(),
  habitCheckIns: z.number().int(),
  activeHabitsCount: z.number().int(),
  journalEntriesCount: z.number().int(),
  averageMood: z.number().nullable(),
  incomeSen: z.number().int(),
  expenseSen: z.number().int(),
  netSavingsSen: z.number().int(),
});

export const yearInReviewMonthRowSchema = z.object({
  month: isoMonthSchema,
  rating: z.number().int().min(1).max(10).nullable(),
  hasReview: z.boolean(),
  achievements: z.string(),
  memorableMoments: z.string(),
  incomeSen: z.number().int(),
  expenseSen: z.number().int(),
  netSavingsSen: z.number().int(),
  habitCheckIns: z.number().int(),
  journalCount: z.number().int(),
});

export const yearInReviewSchema = z.object({
  year: z.number().int(),
  tasksCompleted: z.number().int(),
  tasksTotal: z.number().int(),
  goalsCompleted: z.number().int(),
  goalsTotal: z.number().int(),
  habitCheckInsTotal: z.number().int(),
  activeHabitsCount: z.number().int(),
  journalEntriesTotal: z.number().int(),
  averageMood: z.number().nullable(),
  averageMonthlyRating: z.number().nullable(),
  reviewsCompletedCount: z.number().int(),
  totalIncomeSen: z.number().int(),
  totalExpenseSen: z.number().int(),
  netSavingsSen: z.number().int(),
  months: z.array(yearInReviewMonthRowSchema),
});

export type MonthlyReview = z.infer<typeof monthlyReviewSchema>;
export type UpsertMonthlyReviewInput = z.infer<typeof upsertMonthlyReviewSchema>;
export type MonthlySnapshot = z.infer<typeof monthlySnapshotSchema>;
export type YearInReviewMonthRow = z.infer<typeof yearInReviewMonthRowSchema>;
export type YearInReview = z.infer<typeof yearInReviewSchema>;

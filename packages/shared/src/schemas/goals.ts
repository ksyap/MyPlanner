import { z } from 'zod';
import { isoDateSchema } from './common';

export const goalCategorySchema = z.enum([
  'personal',
  'health',
  'financial',
  'learning',
  'family',
]);
export type GoalCategory = z.infer<typeof goalCategorySchema>;

export const goalHorizonSchema = z.enum(['annual', 'quarterly', 'monthly']);
export type GoalHorizon = z.infer<typeof goalHorizonSchema>;

export const goalStatusSchema = z.enum(['not_started', 'in_progress', 'completed', 'paused']);
export type GoalStatus = z.infer<typeof goalStatusSchema>;

export const goalProgressModeSchema = z.enum(['auto', 'manual']);
export type GoalProgressMode = z.infer<typeof goalProgressModeSchema>;

export const goalMilestoneSchema = z.object({
  id: z.string(),
  goalId: z.string(),
  title: z.string(),
  completed: z.boolean(),
  dueDate: isoDateSchema.nullable(),
  sortOrder: z.number().int(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const goalSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  category: goalCategorySchema,
  horizon: goalHorizonSchema,
  year: z.number().int(),
  quarter: z.number().int().min(1).max(4).nullable(),
  month: z.number().int().min(1).max(12).nullable(),
  startDate: isoDateSchema.nullable(),
  targetDate: isoDateSchema.nullable(),
  status: goalStatusSchema,
  progressMode: goalProgressModeSchema,
  manualProgress: z.number().int().min(0).max(100),
  progress: z.number().int().min(0).max(100),
  notes: z.string(),
  milestones: z.array(goalMilestoneSchema),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const createGoalSchema = z.object({
  title: z.string().trim().min(1, 'Goal title is required').max(160),
  description: z.string().trim().max(2000).optional().default(''),
  category: goalCategorySchema.optional().default('personal'),
  horizon: goalHorizonSchema.optional().default('annual'),
  year: z.number().int().min(2020).max(2050).optional().default(2027),
  quarter: z.number().int().min(1).max(4).nullable().optional(),
  month: z.number().int().min(1).max(12).nullable().optional(),
  startDate: isoDateSchema.nullable().optional(),
  targetDate: isoDateSchema.nullable().optional(),
  status: goalStatusSchema.optional().default('not_started'),
  progressMode: goalProgressModeSchema.optional().default('auto'),
  manualProgress: z.number().int().min(0).max(100).optional().default(0),
  notes: z.string().trim().max(4000).optional().default(''),
});

export const updateGoalSchema = z.object({
  title: z.string().trim().min(1, 'Goal title is required').max(160).optional(),
  description: z.string().trim().max(2000).optional(),
  category: goalCategorySchema.optional(),
  horizon: goalHorizonSchema.optional(),
  year: z.number().int().min(2020).max(2050).optional(),
  quarter: z.number().int().min(1).max(4).nullable().optional(),
  month: z.number().int().min(1).max(12).nullable().optional(),
  startDate: isoDateSchema.nullable().optional(),
  targetDate: isoDateSchema.nullable().optional(),
  status: goalStatusSchema.optional(),
  progressMode: goalProgressModeSchema.optional(),
  manualProgress: z.number().int().min(0).max(100).optional(),
  notes: z.string().trim().max(4000).optional(),
});

export const createMilestoneSchema = z.object({
  title: z.string().trim().min(1, 'Milestone title is required').max(180),
  dueDate: isoDateSchema.nullable().optional(),
  completed: z.boolean().optional().default(false),
  sortOrder: z.number().int().min(0).max(10000).optional(),
});

export const updateMilestoneSchema = z.object({
  title: z.string().trim().min(1, 'Milestone title is required').max(180).optional(),
  dueDate: isoDateSchema.nullable().optional(),
  completed: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(10000).optional(),
});

export const listGoalsQuerySchema = z.object({
  horizon: goalHorizonSchema.optional(),
  category: goalCategorySchema.optional(),
  status: goalStatusSchema.optional(),
  quarter: z.coerce.number().int().min(1).max(4).optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
});

export type GoalMilestone = z.infer<typeof goalMilestoneSchema>;
export type Goal = z.infer<typeof goalSchema>;
export type CreateGoalInput = z.infer<typeof createGoalSchema>;
export type UpdateGoalInput = z.infer<typeof updateGoalSchema>;
export type CreateMilestoneInput = z.infer<typeof createMilestoneSchema>;
export type UpdateMilestoneInput = z.infer<typeof updateMilestoneSchema>;

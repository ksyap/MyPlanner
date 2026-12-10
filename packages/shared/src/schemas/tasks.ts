import { z } from 'zod';
import { isoDateSchema } from './common';

export const taskPrioritySchema = z.enum(['low', 'medium', 'high']);
export type TaskPriority = z.infer<typeof taskPrioritySchema>;

export const taskStatusSchema = z.enum(['todo', 'in_progress', 'done']);
export type TaskStatus = z.infer<typeof taskStatusSchema>;

export const TASK_CATEGORIES = [
  'Personal',
  'Work',
  'Health',
  'Financial',
  'Learning',
  'Family',
  'Errands',
] as const;

export const taskSchema = z.object({
  id: z.string(),
  title: z.string(),
  notes: z.string().nullable(),
  priority: taskPrioritySchema,
  category: z.string(),
  status: taskStatusSchema,
  scheduledDate: isoDateSchema.nullable(),
  dueDate: isoDateSchema.nullable(),
  isTopPriority: z.boolean(),
  topPriorityRank: z.number().int().min(1).max(3).nullable(),
  completedAt: z.string().nullable(),
  sortOrder: z.number().int(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const createTaskSchema = z.object({
  title: z.string().trim().min(1, 'Task title is required').max(200),
  notes: z.string().trim().max(2000).nullable().optional(),
  priority: taskPrioritySchema.optional().default('medium'),
  category: z.string().trim().min(1).max(40).optional().default('Personal'),
  status: taskStatusSchema.optional().default('todo'),
  scheduledDate: isoDateSchema.nullable().optional(),
  dueDate: isoDateSchema.nullable().optional(),
  isTopPriority: z.boolean().optional().default(false),
  topPriorityRank: z.number().int().min(1).max(3).nullable().optional(),
  sortOrder: z.number().int().min(0).max(10000).optional(),
});

export const updateTaskSchema = z.object({
  title: z.string().trim().min(1, 'Task title is required').max(200).optional(),
  notes: z.string().trim().max(2000).nullable().optional(),
  priority: taskPrioritySchema.optional(),
  category: z.string().trim().min(1).max(40).optional(),
  status: taskStatusSchema.optional(),
  scheduledDate: isoDateSchema.nullable().optional(),
  dueDate: isoDateSchema.nullable().optional(),
  isTopPriority: z.boolean().optional(),
  topPriorityRank: z.number().int().min(1).max(3).nullable().optional(),
  sortOrder: z.number().int().min(0).max(10000).optional(),
});

export const listTasksQuerySchema = z.object({
  date: isoDateSchema.optional(),
  status: taskStatusSchema.optional(),
  priority: taskPrioritySchema.optional(),
  category: z.string().trim().max(40).optional(),
  search: z.string().trim().max(100).optional(),
  scope: z.enum(['day', 'all', 'inbox']).optional().default('all'),
});

export const carryoverTasksSchema = z.object({
  fromDate: isoDateSchema,
  toDate: isoDateSchema,
  includeIncompleteTasks: z.boolean().optional().default(true),
  promoteTomorrowPriorities: z.boolean().optional().default(true),
  taskIds: z.array(z.string().min(1)).optional(),
});

export type Task = z.infer<typeof taskSchema>;
export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>;
export type CarryoverTasksInput = z.infer<typeof carryoverTasksSchema>;

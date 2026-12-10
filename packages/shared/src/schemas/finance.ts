import { z } from 'zod';
import { isoDateSchema, isoMonthSchema } from './common';

export const PAYMENT_METHODS = [
  'Card',
  'DuitNow / QR',
  'Bank Transfer',
  'Cash',
  'E-Wallet',
] as const;

export const INCOME_CATEGORIES = [
  'Salary',
  'Bonus',
  'Freelance',
  'Dividends',
  'Gift / Refund',
  'Other',
] as const;

export const expenseCategorySchema = z.object({
  id: z.string(),
  name: z.string(),
  color: z.string(),
  icon: z.string(),
  sortOrder: z.number().int(),
  isArchived: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const createExpenseCategorySchema = z.object({
  name: z.string().trim().min(1, 'Category name is required').max(60),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Expected 6-digit hex color')
    .optional()
    .default('#2E5E4E'),
  icon: z.string().trim().max(40).optional().default('tag'),
});

export const updateExpenseCategorySchema = z.object({
  name: z.string().trim().min(1, 'Category name is required').max(60).optional(),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Expected 6-digit hex color')
    .optional(),
  icon: z.string().trim().max(40).optional(),
  isArchived: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(1000).optional(),
});

export const incomeSchema = z.object({
  id: z.string(),
  date: isoDateSchema,
  month: isoMonthSchema,
  source: z.string(),
  category: z.string(),
  amountSen: z.number().int().positive(),
  notes: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const createIncomeSchema = z.object({
  date: isoDateSchema,
  source: z.string().trim().min(1, 'Income source is required').max(140),
  category: z.string().trim().min(1).max(60).optional().default('Salary'),
  amountSen: z.number().int().positive('Amount must be greater than RM 0.00').max(1_000_000_000),
  notes: z.string().trim().max(1000).nullable().optional(),
});

export const updateIncomeSchema = z.object({
  date: isoDateSchema.optional(),
  source: z.string().trim().min(1, 'Income source is required').max(140).optional(),
  category: z.string().trim().min(1).max(60).optional(),
  amountSen: z
    .number()
    .int()
    .positive('Amount must be greater than RM 0.00')
    .max(1_000_000_000)
    .optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
});

export const expenseSchema = z.object({
  id: z.string(),
  date: isoDateSchema,
  month: isoMonthSchema,
  categoryId: z.string(),
  categoryName: z.string(),
  categoryColor: z.string(),
  description: z.string(),
  amountSen: z.number().int().positive(),
  paymentMethod: z.string(),
  notes: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const createExpenseSchema = z.object({
  date: isoDateSchema,
  categoryId: z.string().min(1, 'Category is required'),
  description: z.string().trim().min(1, 'Description is required').max(180),
  amountSen: z.number().int().positive('Amount must be greater than RM 0.00').max(1_000_000_000),
  paymentMethod: z.string().trim().min(1).max(40).optional().default('Card'),
  notes: z.string().trim().max(1000).nullable().optional(),
});

export const updateExpenseSchema = z.object({
  date: isoDateSchema.optional(),
  categoryId: z.string().min(1).optional(),
  description: z.string().trim().min(1, 'Description is required').max(180).optional(),
  amountSen: z
    .number()
    .int()
    .positive('Amount must be greater than RM 0.00')
    .max(1_000_000_000)
    .optional(),
  paymentMethod: z.string().trim().min(1).max(40).optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
});

export const upsertMonthlyBudgetSchema = z.object({
  month: isoMonthSchema,
  categoryId: z.string().min(1),
  limitSen: z.number().int().min(0).max(1_000_000_000),
});

export const categoryFinanceBreakdownSchema = z.object({
  categoryId: z.string(),
  categoryName: z.string(),
  categoryColor: z.string(),
  spentSen: z.number().int().min(0),
  budgetLimitSen: z.number().int().min(0),
  utilizationPercent: z.number().int().min(0),
  transactionCount: z.number().int().min(0),
});

export const monthlyFinanceOverviewSchema = z.object({
  month: isoMonthSchema,
  totalIncomeSen: z.number().int(),
  totalExpenseSen: z.number().int(),
  netSavingsSen: z.number().int(),
  savingsRatePercent: z.number().int(),
  totalBudgetLimitSen: z.number().int(),
  categories: z.array(expenseCategorySchema),
  categoryBreakdown: z.array(categoryFinanceBreakdownSchema),
  incomes: z.array(incomeSchema),
  expenses: z.array(expenseSchema),
});

export const yearlyFinanceTrendPointSchema = z.object({
  month: isoMonthSchema,
  incomeSen: z.number().int(),
  expenseSen: z.number().int(),
  netSavingsSen: z.number().int(),
});

export type ExpenseCategory = z.infer<typeof expenseCategorySchema>;
export type CreateExpenseCategoryInput = z.infer<typeof createExpenseCategorySchema>;
export type UpdateExpenseCategoryInput = z.infer<typeof updateExpenseCategorySchema>;
export type Income = z.infer<typeof incomeSchema>;
export type CreateIncomeInput = z.infer<typeof createIncomeSchema>;
export type UpdateIncomeInput = z.infer<typeof updateIncomeSchema>;
export type Expense = z.infer<typeof expenseSchema>;
export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;
export type UpdateExpenseInput = z.infer<typeof updateExpenseSchema>;
export type UpsertMonthlyBudgetInput = z.infer<typeof upsertMonthlyBudgetSchema>;
export type CategoryFinanceBreakdown = z.infer<typeof categoryFinanceBreakdownSchema>;
export type MonthlyFinanceOverview = z.infer<typeof monthlyFinanceOverviewSchema>;
export type YearlyFinanceTrendPoint = z.infer<typeof yearlyFinanceTrendPointSchema>;

import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import {
  DEFAULT_TIMEZONE,
  PLANNER_YEAR,
  createExpenseCategorySchema,
  createExpenseSchema,
  createIncomeSchema,
  getMonthKey,
  isoMonthSchema,
  todayMYT,
  updateExpenseCategorySchema,
  updateExpenseSchema,
  updateIncomeSchema,
  upsertMonthlyBudgetSchema,
} from '@myplanner/shared';
import type { AppEnv } from '../env';
import { createDb } from '../db';
import { requireAuth } from '../middleware/auth';
import {
  createExpense,
  createExpenseCategory,
  createIncome,
  deleteExpense,
  deleteExpenseCategory,
  deleteIncome,
  listExpenseCategories,
  updateExpense,
  updateExpenseCategory,
  updateIncome,
  upsertMonthlyBudget,
} from '../repositories/finance.repo';
import { getMonthlyFinanceOverview, getYearlyFinanceTrend } from '../services/finance.service';

export function createFinanceRoutes() {
  return new Hono<AppEnv>()
    .use('*', requireAuth)
    .get('/overview', async (c) => {
      const db = createDb(c.env.DB);
      const tz = c.env?.DEFAULT_TIMEZONE ?? DEFAULT_TIMEZONE;
      const monthParam = c.req.query('month');
      const month =
        monthParam && isoMonthSchema.safeParse(monthParam).success
          ? monthParam
          : getMonthKey(todayMYT(new Date(), tz));
      const overview = await getMonthlyFinanceOverview(db, month);
      return c.json({ overview });
    })
    .get('/trend', async (c) => {
      const yearRaw = Number(c.req.query('year') ?? PLANNER_YEAR);
      const year = Number.isInteger(yearRaw) && yearRaw >= 2020 && yearRaw <= 2050 ? yearRaw : PLANNER_YEAR;
      const db = createDb(c.env.DB);
      const trend = await getYearlyFinanceTrend(db, year);
      return c.json({ year, trend });
    })
    .get('/categories', async (c) => {
      const db = createDb(c.env.DB);
      const includeArchived = c.req.query('includeArchived') === 'true';
      const categories = await listExpenseCategories(db, includeArchived);
      return c.json({ categories });
    })
    .post('/categories', zValidator('json', createExpenseCategorySchema), async (c) => {
      const db = createDb(c.env.DB);
      try {
        const category = await createExpenseCategory(db, c.req.valid('json'));
        return c.json({ category }, 201);
      } catch (err) {
        if (err instanceof Error && err.message.includes('UNIQUE')) {
          return c.json({ error: 'A category with that name already exists.' }, 409);
        }
        throw err;
      }
    })
    .patch('/categories/:id', zValidator('json', updateExpenseCategorySchema), async (c) => {
      const db = createDb(c.env.DB);
      try {
        const category = await updateExpenseCategory(db, c.req.param('id'), c.req.valid('json'));
        if (!category) return c.json({ error: 'Category not found' }, 404);
        return c.json({ category });
      } catch (err) {
        if (err instanceof Error && err.message.includes('UNIQUE')) {
          return c.json({ error: 'A category with that name already exists.' }, 409);
        }
        throw err;
      }
    })
    .delete('/categories/:id', async (c) => {
      const db = createDb(c.env.DB);
      const result = await deleteExpenseCategory(db, c.req.param('id'));
      if (result === 'not_found') return c.json({ error: 'Category not found' }, 404);
      if (result === 'in_use') {
        return c.json(
          { error: 'Category has linked expenses. Archive it instead of deleting.' },
          409,
        );
      }
      return c.json({ ok: true as const });
    })
    .post('/incomes', zValidator('json', createIncomeSchema), async (c) => {
      const db = createDb(c.env.DB);
      const income = await createIncome(db, c.req.valid('json'));
      return c.json({ income }, 201);
    })
    .patch('/incomes/:id', zValidator('json', updateIncomeSchema), async (c) => {
      const db = createDb(c.env.DB);
      const income = await updateIncome(db, c.req.param('id'), c.req.valid('json'));
      if (!income) return c.json({ error: 'Income record not found' }, 404);
      return c.json({ income });
    })
    .delete('/incomes/:id', async (c) => {
      const db = createDb(c.env.DB);
      const deleted = await deleteIncome(db, c.req.param('id'));
      if (!deleted) return c.json({ error: 'Income record not found' }, 404);
      return c.json({ ok: true as const });
    })
    .post('/expenses', zValidator('json', createExpenseSchema), async (c) => {
      const db = createDb(c.env.DB);
      const created = await createExpense(db, c.req.valid('json'));
      if (!created) return c.json({ error: 'Expense category not found' }, 400);
      return c.json({ expense: created }, 201);
    })
    .patch('/expenses/:id', zValidator('json', updateExpenseSchema), async (c) => {
      const db = createDb(c.env.DB);
      try {
        const updated = await updateExpense(db, c.req.param('id'), c.req.valid('json'));
        if (!updated) return c.json({ error: 'Expense record not found' }, 404);
        return c.json({ expense: updated });
      } catch (err) {
        if (err instanceof Error && err.message === 'CATEGORY_NOT_FOUND') {
          return c.json({ error: 'Expense category not found' }, 400);
        }
        throw err;
      }
    })
    .delete('/expenses/:id', async (c) => {
      const db = createDb(c.env.DB);
      const deleted = await deleteExpense(db, c.req.param('id'));
      if (!deleted) return c.json({ error: 'Expense record not found' }, 404);
      return c.json({ ok: true as const });
    })
    .put('/budgets', zValidator('json', upsertMonthlyBudgetSchema), async (c) => {
      const db = createDb(c.env.DB);
      await upsertMonthlyBudget(db, c.req.valid('json'));
      return c.json({ ok: true as const });
    });
}

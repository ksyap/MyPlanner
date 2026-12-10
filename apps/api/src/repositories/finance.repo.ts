import { and, asc, count, desc, eq } from 'drizzle-orm';
import {
  getMonthKey,
  nowUTCISO,
  type CreateExpenseCategoryInput,
  type CreateExpenseInput,
  type CreateIncomeInput,
  type ExpenseCategory,
  type Income,
  type UpdateExpenseCategoryInput,
  type UpdateExpenseInput,
  type UpdateIncomeInput,
  type UpsertMonthlyBudgetInput,
} from '@myplanner/shared';
import type { AppDb } from '../db';
import { expenseCategories, expenses, incomes, monthlyBudgets } from '../db/schema';

type CategoryRow = typeof expenseCategories.$inferSelect;
type IncomeRow = typeof incomes.$inferSelect;
type ExpenseRow = typeof expenses.$inferSelect;

export function toExpenseCategory(row: CategoryRow): ExpenseCategory {
  return {
    id: row.id,
    name: row.name,
    color: row.color,
    icon: row.icon,
    sortOrder: row.sortOrder,
    isArchived: row.isArchived,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function toIncome(row: IncomeRow): Income {
  return {
    id: row.id,
    date: row.date,
    month: row.month,
    source: row.source,
    category: row.category,
    amountSen: row.amountSen,
    notes: row.notes ?? null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function listExpenseCategories(
  db: AppDb,
  includeArchived = false,
): Promise<ExpenseCategory[]> {
  const rows = await db
    .select()
    .from(expenseCategories)
    .where(includeArchived ? undefined : eq(expenseCategories.isArchived, false))
    .orderBy(asc(expenseCategories.sortOrder), asc(expenseCategories.name));
  return rows.map(toExpenseCategory);
}

export async function createExpenseCategory(
  db: AppDb,
  input: CreateExpenseCategoryInput,
): Promise<ExpenseCategory> {
  const existing = await db.select().from(expenseCategories);
  const now = nowUTCISO();
  const row: typeof expenseCategories.$inferInsert = {
    id: crypto.randomUUID(),
    name: input.name,
    color: input.color ?? '#2E5E4E',
    icon: input.icon ?? 'tag',
    sortOrder: existing.length,
    isArchived: false,
    createdAt: now,
    updatedAt: now,
  };
  await db.insert(expenseCategories).values(row);
  return toExpenseCategory(row as CategoryRow);
}

export async function updateExpenseCategory(
  db: AppDb,
  id: string,
  input: UpdateExpenseCategoryInput,
): Promise<ExpenseCategory | null> {
  const rows = await db
    .select()
    .from(expenseCategories)
    .where(eq(expenseCategories.id, id))
    .limit(1);
  if (!rows[0]) return null;

  const patch: Partial<typeof expenseCategories.$inferInsert> = {
    updatedAt: nowUTCISO(),
  };
  if (input.name !== undefined) patch.name = input.name;
  if (input.color !== undefined) patch.color = input.color;
  if (input.icon !== undefined) patch.icon = input.icon;
  if (input.isArchived !== undefined) patch.isArchived = input.isArchived;
  if (input.sortOrder !== undefined) patch.sortOrder = input.sortOrder;

  await db.update(expenseCategories).set(patch).where(eq(expenseCategories.id, id));
  const updated = await db
    .select()
    .from(expenseCategories)
    .where(eq(expenseCategories.id, id))
    .limit(1);
  return updated[0] ? toExpenseCategory(updated[0]) : null;
}

export async function deleteExpenseCategory(db: AppDb, id: string): Promise<'deleted' | 'not_found' | 'in_use'> {
  const rows = await db
    .select()
    .from(expenseCategories)
    .where(eq(expenseCategories.id, id))
    .limit(1);
  if (!rows[0]) return 'not_found';

  const [usage] = await db
    .select({ total: count() })
    .from(expenses)
    .where(eq(expenses.categoryId, id));

  if ((usage?.total ?? 0) > 0) {
    return 'in_use';
  }

  await db.delete(expenseCategories).where(eq(expenseCategories.id, id));
  return 'deleted';
}

export async function createIncome(db: AppDb, input: CreateIncomeInput): Promise<Income> {
  const now = nowUTCISO();
  const row: typeof incomes.$inferInsert = {
    id: crypto.randomUUID(),
    date: input.date,
    month: getMonthKey(input.date),
    source: input.source,
    category: input.category ?? 'Salary',
    amountSen: input.amountSen,
    notes: input.notes ?? null,
    createdAt: now,
    updatedAt: now,
  };
  await db.insert(incomes).values(row);
  return toIncome(row as IncomeRow);
}

export async function updateIncome(
  db: AppDb,
  id: string,
  input: UpdateIncomeInput,
): Promise<Income | null> {
  const rows = await db.select().from(incomes).where(eq(incomes.id, id)).limit(1);
  if (!rows[0]) return null;

  const patch: Partial<typeof incomes.$inferInsert> = {
    updatedAt: nowUTCISO(),
  };
  if (input.date !== undefined) {
    patch.date = input.date;
    patch.month = getMonthKey(input.date);
  }
  if (input.source !== undefined) patch.source = input.source;
  if (input.category !== undefined) patch.category = input.category;
  if (input.amountSen !== undefined) patch.amountSen = input.amountSen;
  if (input.notes !== undefined) patch.notes = input.notes;

  await db.update(incomes).set(patch).where(eq(incomes.id, id));
  const updated = await db.select().from(incomes).where(eq(incomes.id, id)).limit(1);
  return updated[0] ? toIncome(updated[0]) : null;
}

export async function deleteIncome(db: AppDb, id: string): Promise<boolean> {
  const rows = await db.select().from(incomes).where(eq(incomes.id, id)).limit(1);
  if (!rows[0]) return false;
  await db.delete(incomes).where(eq(incomes.id, id));
  return true;
}

export async function createExpense(db: AppDb, input: CreateExpenseInput): Promise<ExpenseRow | null> {
  const cat = await db
    .select()
    .from(expenseCategories)
    .where(eq(expenseCategories.id, input.categoryId))
    .limit(1);
  if (!cat[0]) return null;

  const now = nowUTCISO();
  const row: typeof expenses.$inferInsert = {
    id: crypto.randomUUID(),
    date: input.date,
    month: getMonthKey(input.date),
    categoryId: input.categoryId,
    description: input.description,
    amountSen: input.amountSen,
    paymentMethod: input.paymentMethod ?? 'Card',
    notes: input.notes ?? null,
    createdAt: now,
    updatedAt: now,
  };
  await db.insert(expenses).values(row);
  return row as ExpenseRow;
}

export async function updateExpense(
  db: AppDb,
  id: string,
  input: UpdateExpenseInput,
): Promise<ExpenseRow | null> {
  const rows = await db.select().from(expenses).where(eq(expenses.id, id)).limit(1);
  if (!rows[0]) return null;

  if (input.categoryId !== undefined) {
    const cat = await db
      .select()
      .from(expenseCategories)
      .where(eq(expenseCategories.id, input.categoryId))
      .limit(1);
    if (!cat[0]) throw new Error('CATEGORY_NOT_FOUND');
  }

  const patch: Partial<typeof expenses.$inferInsert> = {
    updatedAt: nowUTCISO(),
  };
  if (input.date !== undefined) {
    patch.date = input.date;
    patch.month = getMonthKey(input.date);
  }
  if (input.categoryId !== undefined) patch.categoryId = input.categoryId;
  if (input.description !== undefined) patch.description = input.description;
  if (input.amountSen !== undefined) patch.amountSen = input.amountSen;
  if (input.paymentMethod !== undefined) patch.paymentMethod = input.paymentMethod;
  if (input.notes !== undefined) patch.notes = input.notes;

  await db.update(expenses).set(patch).where(eq(expenses.id, id));
  const updated = await db.select().from(expenses).where(eq(expenses.id, id)).limit(1);
  return updated[0] ?? null;
}

export async function deleteExpense(db: AppDb, id: string): Promise<boolean> {
  const rows = await db.select().from(expenses).where(eq(expenses.id, id)).limit(1);
  if (!rows[0]) return false;
  await db.delete(expenses).where(eq(expenses.id, id));
  return true;
}

export async function upsertMonthlyBudget(
  db: AppDb,
  input: UpsertMonthlyBudgetInput,
): Promise<void> {
  const existing = await db
    .select()
    .from(monthlyBudgets)
    .where(and(eq(monthlyBudgets.month, input.month), eq(monthlyBudgets.categoryId, input.categoryId)))
    .limit(1);

  const now = nowUTCISO();
  if (input.limitSen === 0) {
    if (existing[0]) {
      await db.delete(monthlyBudgets).where(eq(monthlyBudgets.id, existing[0].id));
    }
    return;
  }

  if (existing[0]) {
    await db
      .update(monthlyBudgets)
      .set({ limitSen: input.limitSen, updatedAt: now })
      .where(eq(monthlyBudgets.id, existing[0].id));
    return;
  }

  await db.insert(monthlyBudgets).values({
    id: crypto.randomUUID(),
    month: input.month,
    categoryId: input.categoryId,
    limitSen: input.limitSen,
    createdAt: now,
    updatedAt: now,
  });
}

export async function listRawIncomesByMonth(db: AppDb, month: string) {
  return db
    .select()
    .from(incomes)
    .where(eq(incomes.month, month))
    .orderBy(desc(incomes.date), desc(incomes.createdAt));
}

export async function listRawExpensesByMonth(db: AppDb, month: string) {
  return db
    .select()
    .from(expenses)
    .where(eq(expenses.month, month))
    .orderBy(desc(expenses.date), desc(expenses.createdAt));
}

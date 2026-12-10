import {
  DEFAULT_EXPENSE_CATEGORIES,
  MALAYSIA_HOLIDAYS_2027,
  nowUTCISO,
} from '@myplanner/shared';
import type { AppDb } from './index';
import { expenseCategories, holidays } from './schema';

function chunkArray<T>(items: readonly T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

/**
 * Idempotently seeds 2027 Malaysian public holidays (National + KL + Selangor)
 * in small chunks to stay safely below Cloudflare D1's 100 bound-parameter limit.
 */
export async function seedHolidays2027(db: AppDb): Promise<number> {
  const now = nowUTCISO();
  const rows = MALAYSIA_HOLIDAYS_2027.map((item) => ({
    id: crypto.randomUUID(),
    date: item.date,
    name: item.name,
    region: item.region,
    isReplacement: item.isReplacement,
    isObserved: true,
    notes: item.notes ?? null,
    createdAt: now,
    updatedAt: now,
  }));

  // 9 columns per row -> max 9 rows = 81 bound parameters (< 100 D1 cap)
  for (const chunk of chunkArray(rows, 9)) {
    await db.insert(holidays).values(chunk).onConflictDoNothing();
  }

  return rows.length;
}

/**
 * Idempotently seeds default MYR expense categories.
 */
export async function seedDefaultExpenseCategories(db: AppDb): Promise<number> {
  const now = nowUTCISO();
  const rows = DEFAULT_EXPENSE_CATEGORIES.map((cat) => ({
    id: crypto.randomUUID(),
    name: cat.name,
    color: cat.color,
    icon: cat.icon,
    sortOrder: cat.sortOrder,
    isArchived: false,
    createdAt: now,
    updatedAt: now,
  }));

  // 8 columns per row -> max 10 rows = 80 bound parameters (< 100 D1 cap)
  for (const chunk of chunkArray(rows, 10)) {
    await db.insert(expenseCategories).values(chunk).onConflictDoNothing();
  }

  return rows.length;
}

export async function seedReferenceData(db: AppDb) {
  const [holidaysCount, categoriesCount] = await Promise.all([
    seedHolidays2027(db),
    seedDefaultExpenseCategories(db),
  ]);
  return { holidaysCount, categoriesCount };
}

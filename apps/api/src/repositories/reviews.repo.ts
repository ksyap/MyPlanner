import { asc, eq, gte, lte, and } from 'drizzle-orm';
import {
  nowUTCISO,
  type MonthlyReview,
  type UpsertMonthlyReviewInput,
} from '@myplanner/shared';
import type { AppDb } from '../db';
import { monthlyReviews } from '../db/schema';

type MonthlyReviewRow = typeof monthlyReviews.$inferSelect;

export function toMonthlyReview(row: MonthlyReviewRow): MonthlyReview {
  return {
    id: row.id,
    month: row.month,
    achievements: row.achievements,
    goalsSummary: row.goalsSummary,
    memorableMoments: row.memorableMoments,
    challenges: row.challenges,
    improvements: row.improvements,
    nextMonthFocus: row.nextMonthFocus,
    rating: row.rating ?? null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function emptyMonthlyReview(month: string): MonthlyReview {
  return {
    id: null,
    month,
    achievements: '',
    goalsSummary: '',
    memorableMoments: '',
    challenges: '',
    improvements: '',
    nextMonthFocus: '',
    rating: null,
    createdAt: null,
    updatedAt: null,
  };
}

export async function listMonthlyReviewsForYear(
  db: AppDb,
  year: number,
): Promise<MonthlyReview[]> {
  const rows = await db
    .select()
    .from(monthlyReviews)
    .where(and(gte(monthlyReviews.month, `${year}-01`), lte(monthlyReviews.month, `${year}-12`)))
    .orderBy(asc(monthlyReviews.month));
  return rows.map(toMonthlyReview);
}

export async function getMonthlyReview(db: AppDb, month: string): Promise<MonthlyReview> {
  const rows = await db
    .select()
    .from(monthlyReviews)
    .where(eq(monthlyReviews.month, month))
    .limit(1);
  return rows[0] ? toMonthlyReview(rows[0]) : emptyMonthlyReview(month);
}

export async function upsertMonthlyReview(
  db: AppDb,
  month: string,
  input: UpsertMonthlyReviewInput,
): Promise<MonthlyReview> {
  const existingRows = await db
    .select()
    .from(monthlyReviews)
    .where(eq(monthlyReviews.month, month))
    .limit(1);

  const now = nowUTCISO();
  const existing = existingRows[0];

  if (!existing) {
    const row: typeof monthlyReviews.$inferInsert = {
      id: crypto.randomUUID(),
      month,
      achievements: input.achievements ?? '',
      goalsSummary: input.goalsSummary ?? '',
      memorableMoments: input.memorableMoments ?? '',
      challenges: input.challenges ?? '',
      improvements: input.improvements ?? '',
      nextMonthFocus: input.nextMonthFocus ?? '',
      rating: input.rating ?? null,
      createdAt: now,
      updatedAt: now,
    };
    await db.insert(monthlyReviews).values(row);
    return toMonthlyReview(row as MonthlyReviewRow);
  }

  await db
    .update(monthlyReviews)
    .set({
      achievements: input.achievements ?? existing.achievements,
      goalsSummary: input.goalsSummary ?? existing.goalsSummary,
      memorableMoments: input.memorableMoments ?? existing.memorableMoments,
      challenges: input.challenges ?? existing.challenges,
      improvements: input.improvements ?? existing.improvements,
      nextMonthFocus: input.nextMonthFocus ?? existing.nextMonthFocus,
      rating: input.rating !== undefined ? input.rating : existing.rating,
      updatedAt: now,
    })
    .where(eq(monthlyReviews.id, existing.id));

  return getMonthlyReview(db, month);
}

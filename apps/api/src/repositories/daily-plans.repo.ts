import { and, asc, eq } from 'drizzle-orm';
import {
  nowUTCISO,
  type CreateTimeBlockInput,
  type DailyPlan,
  type DailyTimeBlock,
  type UpdateTimeBlockInput,
  type UpsertDailyPlanInput,
} from '@myplanner/shared';
import type { AppDb } from '../db';
import { dailyPlans, dailyTimeBlocks } from '../db/schema';

type DailyPlanRow = typeof dailyPlans.$inferSelect;
type TimeBlockRow = typeof dailyTimeBlocks.$inferSelect;

function parseTomorrowPriorities(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((item): item is string => typeof item === 'string');
    }
  } catch {
    // Fallback to empty
  }
  return [];
}

function toDailyPlan(row: DailyPlanRow): DailyPlan {
  return {
    id: row.id,
    date: row.date,
    highlights: row.highlights,
    tomorrowPriorities: parseTomorrowPriorities(row.tomorrowPrioritiesJson),
    notes: row.notes,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function toTimeBlock(row: TimeBlockRow): DailyTimeBlock {
  return {
    id: row.id,
    date: row.date,
    startTime: row.startTime,
    endTime: row.endTime,
    title: row.title,
    category: row.category,
    taskId: row.taskId ?? null,
    completed: row.completed,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function getDailyPlan(db: AppDb, date: string): Promise<DailyPlan> {
  const rows = await db
    .select()
    .from(dailyPlans)
    .where(eq(dailyPlans.date, date))
    .limit(1);

  if (rows[0]) {
    return toDailyPlan(rows[0]);
  }

  return {
    id: null,
    date,
    highlights: '',
    tomorrowPriorities: [],
    notes: '',
    createdAt: null,
    updatedAt: null,
  };
}

export async function upsertDailyPlan(
  db: AppDb,
  date: string,
  input: UpsertDailyPlanInput,
): Promise<DailyPlan> {
  const existingRows = await db
    .select()
    .from(dailyPlans)
    .where(eq(dailyPlans.date, date))
    .limit(1);

  const now = nowUTCISO();
  const existing = existingRows[0];

  if (!existing) {
    const inserted: typeof dailyPlans.$inferInsert = {
      id: crypto.randomUUID(),
      date,
      highlights: input.highlights ?? '',
      tomorrowPrioritiesJson: JSON.stringify(input.tomorrowPriorities ?? []),
      notes: input.notes ?? '',
      createdAt: now,
      updatedAt: now,
    };
    await db.insert(dailyPlans).values(inserted);
    return toDailyPlan(inserted as DailyPlanRow);
  }

  const patch: Partial<typeof dailyPlans.$inferInsert> = {
    updatedAt: now,
  };
  if (input.highlights !== undefined) patch.highlights = input.highlights;
  if (input.tomorrowPriorities !== undefined) {
    patch.tomorrowPrioritiesJson = JSON.stringify(input.tomorrowPriorities);
  }
  if (input.notes !== undefined) patch.notes = input.notes;

  await db.update(dailyPlans).set(patch).where(eq(dailyPlans.id, existing.id));
  return getDailyPlan(db, date);
}

export async function listTimeBlocks(db: AppDb, date: string): Promise<DailyTimeBlock[]> {
  const rows = await db
    .select()
    .from(dailyTimeBlocks)
    .where(eq(dailyTimeBlocks.date, date))
    .orderBy(asc(dailyTimeBlocks.startTime), asc(dailyTimeBlocks.endTime));
  return rows.map(toTimeBlock);
}

export async function createTimeBlock(
  db: AppDb,
  date: string,
  input: CreateTimeBlockInput,
): Promise<DailyTimeBlock> {
  const now = nowUTCISO();
  const row: typeof dailyTimeBlocks.$inferInsert = {
    id: crypto.randomUUID(),
    date,
    startTime: input.startTime,
    endTime: input.endTime,
    title: input.title,
    category: input.category ?? 'Deep Focus',
    taskId: input.taskId ?? null,
    completed: input.completed ?? false,
    createdAt: now,
    updatedAt: now,
  };
  await db.insert(dailyTimeBlocks).values(row);
  return toTimeBlock(row as TimeBlockRow);
}

export async function updateTimeBlock(
  db: AppDb,
  date: string,
  blockId: string,
  input: UpdateTimeBlockInput,
): Promise<DailyTimeBlock | null> {
  const rows = await db
    .select()
    .from(dailyTimeBlocks)
    .where(and(eq(dailyTimeBlocks.id, blockId), eq(dailyTimeBlocks.date, date)))
    .limit(1);
  const existing = rows[0];
  if (!existing) return null;

  const nextStart = input.startTime ?? existing.startTime;
  const nextEnd = input.endTime ?? existing.endTime;
  if (nextEnd <= nextStart) {
    throw new Error('INVALID_TIME_RANGE');
  }

  const patch: Partial<typeof dailyTimeBlocks.$inferInsert> = {
    updatedAt: nowUTCISO(),
  };
  if (input.startTime !== undefined) patch.startTime = input.startTime;
  if (input.endTime !== undefined) patch.endTime = input.endTime;
  if (input.title !== undefined) patch.title = input.title;
  if (input.category !== undefined) patch.category = input.category;
  if (input.taskId !== undefined) patch.taskId = input.taskId;
  if (input.completed !== undefined) patch.completed = input.completed;

  await db.update(dailyTimeBlocks).set(patch).where(eq(dailyTimeBlocks.id, blockId));

  const updated = await db
    .select()
    .from(dailyTimeBlocks)
    .where(eq(dailyTimeBlocks.id, blockId))
    .limit(1);
  return updated[0] ? toTimeBlock(updated[0]) : null;
}

export async function deleteTimeBlock(db: AppDb, date: string, blockId: string): Promise<boolean> {
  const rows = await db
    .select()
    .from(dailyTimeBlocks)
    .where(and(eq(dailyTimeBlocks.id, blockId), eq(dailyTimeBlocks.date, date)))
    .limit(1);
  if (!rows[0]) return false;
  await db.delete(dailyTimeBlocks).where(eq(dailyTimeBlocks.id, blockId));
  return true;
}

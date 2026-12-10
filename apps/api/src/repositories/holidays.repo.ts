import { and, asc, eq, gte, inArray, lte } from 'drizzle-orm';
import {
  nowUTCISO,
  type CreateHolidayInput,
  type Holiday,
  type HolidayRegion,
  type UpdateHolidayInput,
} from '@myplanner/shared';
import type { AppDb } from '../db';
import { holidays } from '../db/schema';

type HolidayRow = typeof holidays.$inferSelect;

export function toHoliday(row: HolidayRow): Holiday {
  return {
    id: row.id,
    date: row.date,
    name: row.name,
    region: row.region as HolidayRegion,
    isReplacement: row.isReplacement,
    isObserved: row.isObserved,
    notes: row.notes ?? null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function listHolidays(
  db: AppDb,
  options?: {
    year?: number;
    from?: string;
    to?: string;
    region?: 'all' | HolidayRegion;
    onlyObserved?: boolean;
  },
): Promise<Holiday[]> {
  const conditions = [];

  if (options?.year) {
    conditions.push(gte(holidays.date, `${options.year}-01-01`));
    conditions.push(lte(holidays.date, `${options.year}-12-31`));
  }
  if (options?.from) {
    conditions.push(gte(holidays.date, options.from));
  }
  if (options?.to) {
    conditions.push(lte(holidays.date, options.to));
  }
  if (options?.region && options.region !== 'all') {
    if (options.region === 'kl') {
      conditions.push(inArray(holidays.region, ['national', 'kl', 'custom']));
    } else if (options.region === 'selangor') {
      conditions.push(inArray(holidays.region, ['national', 'selangor', 'custom']));
    } else {
      conditions.push(eq(holidays.region, options.region));
    }
  }
  if (options?.onlyObserved) {
    conditions.push(eq(holidays.isObserved, true));
  }

  const rows = await db
    .select()
    .from(holidays)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(asc(holidays.date), asc(holidays.name));

  return rows.map(toHoliday);
}

export async function createHoliday(db: AppDb, input: CreateHolidayInput): Promise<Holiday> {
  const now = nowUTCISO();
  const row: typeof holidays.$inferInsert = {
    id: crypto.randomUUID(),
    date: input.date,
    name: input.name,
    region: input.region ?? 'custom',
    isReplacement: input.isReplacement ?? false,
    isObserved: input.isObserved ?? true,
    notes: input.notes ?? null,
    createdAt: now,
    updatedAt: now,
  };
  await db.insert(holidays).values(row);
  return toHoliday(row as HolidayRow);
}

export async function updateHoliday(
  db: AppDb,
  id: string,
  input: UpdateHolidayInput,
): Promise<Holiday | null> {
  const rows = await db.select().from(holidays).where(eq(holidays.id, id)).limit(1);
  if (!rows[0]) return null;

  const patch: Partial<typeof holidays.$inferInsert> = {
    updatedAt: nowUTCISO(),
  };
  if (input.date !== undefined) patch.date = input.date;
  if (input.name !== undefined) patch.name = input.name;
  if (input.region !== undefined) patch.region = input.region;
  if (input.isReplacement !== undefined) patch.isReplacement = input.isReplacement;
  if (input.isObserved !== undefined) patch.isObserved = input.isObserved;
  if (input.notes !== undefined) patch.notes = input.notes;

  await db.update(holidays).set(patch).where(eq(holidays.id, id));
  const updated = await db.select().from(holidays).where(eq(holidays.id, id)).limit(1);
  return updated[0] ? toHoliday(updated[0]) : null;
}

export async function deleteHoliday(db: AppDb, id: string): Promise<boolean> {
  const rows = await db.select().from(holidays).where(eq(holidays.id, id)).limit(1);
  if (!rows[0]) return false;
  await db.delete(holidays).where(eq(holidays.id, id));
  return true;
}

import { and, asc, eq } from 'drizzle-orm';
import {
  STARTER_HABITS,
  addDaysISO,
  computeHabitStats,
  nowUTCISO,
  type CreateHabitInput,
  type Habit,
  type HabitDailyTrendPoint,
  type HabitFrequency,
  type HabitLog,
  type ToggleHabitLogInput,
  type UpdateHabitInput,
} from '@myplanner/shared';
import type { AppDb } from '../db';
import { habitLogs, habits } from '../db/schema';

type HabitRow = typeof habits.$inferSelect;
type HabitLogRow = typeof habitLogs.$inferSelect;

function toHabitLog(row: HabitLogRow): HabitLog {
  return {
    id: row.id,
    habitId: row.habitId,
    date: row.date,
    completed: row.completed,
    count: row.count,
    note: row.note ?? null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function listHabitsWithStats(
  db: AppDb,
  options: {
    referenceDate: string;
    includeArchived?: boolean;
    trendDays?: number;
  },
): Promise<{
  habits: Habit[];
  logs: HabitLog[];
  dailyTrend: HabitDailyTrendPoint[];
}> {
  const [habitRows, logRows] = await Promise.all([
    db
      .select()
      .from(habits)
      .where(options.includeArchived ? undefined : eq(habits.archived, false))
      .orderBy(asc(habits.sortOrder), asc(habits.createdAt)),
    db.select().from(habitLogs).where(eq(habitLogs.completed, true)),
  ]);

  const completedDatesByHabit = new Map<string, string[]>();
  const completedByDate = new Map<string, Set<string>>();
  const activeHabitIds = new Set(habitRows.filter((h) => !h.archived).map((h) => h.id));

  for (const log of logRows) {
    const arr = completedDatesByHabit.get(log.habitId) ?? [];
    arr.push(log.date);
    completedDatesByHabit.set(log.habitId, arr);

    if (activeHabitIds.has(log.habitId)) {
      const set = completedByDate.get(log.date) ?? new Set<string>();
      set.add(log.habitId);
      completedByDate.set(log.date, set);
    }
  }

  const enriched: Habit[] = habitRows.map((row: HabitRow) => {
    const frequencyType = row.frequencyType as HabitFrequency;
    const stats = computeHabitStats(
      { frequencyType, targetPerWeek: row.targetPerWeek },
      completedDatesByHabit.get(row.id) ?? [],
      options.referenceDate,
    );
    return {
      id: row.id,
      name: row.name,
      description: row.description,
      category: row.category,
      color: row.color,
      icon: row.icon,
      frequencyType,
      targetPerWeek: row.targetPerWeek,
      archived: row.archived,
      sortOrder: row.sortOrder,
      stats,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  });

  const days = options.trendDays ?? 14;
  const totalActive = activeHabitIds.size;
  const dailyTrend: HabitDailyTrendPoint[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = addDaysISO(options.referenceDate, -i);
    const completedCount = completedByDate.get(date)?.size ?? 0;
    dailyTrend.push({
      date,
      completedCount,
      totalActive,
      rate: totalActive === 0 ? 0 : Math.min(100, Math.round((completedCount / totalActive) * 100)),
    });
  }

  return {
    habits: enriched,
    logs: logRows.map(toHabitLog),
    dailyTrend,
  };
}

export async function createHabit(
  db: AppDb,
  input: CreateHabitInput,
  referenceDate: string,
): Promise<Habit> {
  const existing = await db.select().from(habits);
  const now = nowUTCISO();
  const frequencyType = input.frequencyType ?? 'daily';
  const targetPerWeek = frequencyType === 'daily' ? 7 : (input.targetPerWeek ?? 3);

  const row: typeof habits.$inferInsert = {
    id: crypto.randomUUID(),
    name: input.name,
    description: input.description ?? '',
    category: input.category ?? 'Health',
    color: input.color ?? '#2E5E4E',
    icon: input.icon ?? 'check-circle',
    frequencyType,
    targetPerWeek,
    archived: false,
    sortOrder: existing.length,
    createdAt: now,
    updatedAt: now,
  };

  await db.insert(habits).values(row);

  return {
    ...(row as HabitRow),
    frequencyType,
    stats: computeHabitStats({ frequencyType, targetPerWeek }, [], referenceDate),
  };
}

export async function updateHabit(
  db: AppDb,
  id: string,
  input: UpdateHabitInput,
): Promise<HabitRow | null> {
  const rows = await db.select().from(habits).where(eq(habits.id, id)).limit(1);
  const existing = rows[0];
  if (!existing) return null;

  const nextFreq = input.frequencyType ?? (existing.frequencyType as HabitFrequency);
  const nextTarget =
    nextFreq === 'daily'
      ? 7
      : input.targetPerWeek !== undefined
        ? input.targetPerWeek
        : existing.targetPerWeek;

  const patch: Partial<typeof habits.$inferInsert> = {
    updatedAt: nowUTCISO(),
    frequencyType: nextFreq,
    targetPerWeek: nextTarget,
  };
  if (input.name !== undefined) patch.name = input.name;
  if (input.description !== undefined) patch.description = input.description;
  if (input.category !== undefined) patch.category = input.category;
  if (input.color !== undefined) patch.color = input.color;
  if (input.icon !== undefined) patch.icon = input.icon;
  if (input.archived !== undefined) patch.archived = input.archived;
  if (input.sortOrder !== undefined) patch.sortOrder = input.sortOrder;

  await db.update(habits).set(patch).where(eq(habits.id, id));
  const updated = await db.select().from(habits).where(eq(habits.id, id)).limit(1);
  return updated[0] ?? null;
}

export async function deleteHabit(db: AppDb, id: string): Promise<boolean> {
  const rows = await db.select().from(habits).where(eq(habits.id, id)).limit(1);
  if (!rows[0]) return false;
  await db.delete(habits).where(eq(habits.id, id));
  return true;
}

export async function setHabitLog(
  db: AppDb,
  habitId: string,
  input: ToggleHabitLogInput,
): Promise<HabitLog | null> {
  const parent = await db.select().from(habits).where(eq(habits.id, habitId)).limit(1);
  if (!parent[0]) return null;

  const existingRows = await db
    .select()
    .from(habitLogs)
    .where(and(eq(habitLogs.habitId, habitId), eq(habitLogs.date, input.date)))
    .limit(1);

  const now = nowUTCISO();
  const existing = existingRows[0];

  if (!input.completed) {
    if (existing) {
      await db.delete(habitLogs).where(eq(habitLogs.id, existing.id));
    }
    return null;
  }

  if (existing) {
    await db
      .update(habitLogs)
      .set({
        completed: true,
        count: 1,
        note: input.note !== undefined ? input.note : existing.note,
        updatedAt: now,
      })
      .where(eq(habitLogs.id, existing.id));
    const updated = await db.select().from(habitLogs).where(eq(habitLogs.id, existing.id)).limit(1);
    return updated[0] ? toHabitLog(updated[0]) : null;
  }

  const row: typeof habitLogs.$inferInsert = {
    id: crypto.randomUUID(),
    habitId,
    date: input.date,
    completed: true,
    count: 1,
    note: input.note ?? null,
    createdAt: now,
    updatedAt: now,
  };
  await db.insert(habitLogs).values(row);
  return toHabitLog(row as HabitLogRow);
}

export async function seedStarterHabits(db: AppDb): Promise<number> {
  const existing = await db.select().from(habits);
  const existingNames = new Set(existing.map((h) => h.name.toLowerCase()));
  const now = nowUTCISO();

  let created = 0;
  let sortOrder = existing.length;
  for (const template of STARTER_HABITS) {
    if (existingNames.has(template.name.toLowerCase())) continue;
    await db.insert(habits).values({
      id: crypto.randomUUID(),
      name: template.name,
      description: template.description,
      category: template.category,
      color: template.color,
      icon: 'check-circle',
      frequencyType: template.frequencyType,
      targetPerWeek: template.targetPerWeek,
      archived: false,
      sortOrder: sortOrder++,
      createdAt: now,
      updatedAt: now,
    });
    created++;
  }
  return created;
}

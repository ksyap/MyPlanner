import { and, asc, desc, eq, inArray, isNull, ne, or } from 'drizzle-orm';
import {
  nowUTCISO,
  type CarryoverTasksInput,
  type CreateTaskInput,
  type ListTasksQuery,
  type Task,
  type TaskPriority,
  type TaskStatus,
  type UpdateTaskInput,
} from '@myplanner/shared';
import type { AppDb } from '../db';
import { dailyPlans, tasks } from '../db/schema';

type TaskRow = typeof tasks.$inferSelect;

export function toTask(row: TaskRow): Task {
  return {
    id: row.id,
    title: row.title,
    notes: row.notes ?? null,
    priority: row.priority as TaskPriority,
    category: row.category,
    status: row.status as TaskStatus,
    scheduledDate: row.scheduledDate ?? null,
    dueDate: row.dueDate ?? null,
    isTopPriority: row.isTopPriority,
    topPriorityRank: row.topPriorityRank ?? null,
    completedAt: row.completedAt ?? null,
    sortOrder: row.sortOrder,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function listTasks(db: AppDb, query: Partial<ListTasksQuery> = {}): Promise<Task[]> {
  const conditions = [];

  if (query.scope === 'day' && query.date) {
    conditions.push(or(eq(tasks.scheduledDate, query.date), eq(tasks.dueDate, query.date)));
  } else if (query.scope === 'inbox') {
    conditions.push(isNull(tasks.scheduledDate));
  } else if (query.date) {
    conditions.push(eq(tasks.scheduledDate, query.date));
  }

  if (query.status) {
    conditions.push(eq(tasks.status, query.status));
  }
  if (query.priority) {
    conditions.push(eq(tasks.priority, query.priority));
  }
  if (query.category) {
    conditions.push(eq(tasks.category, query.category));
  }

  const rows = await db
    .select()
    .from(tasks)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(
      desc(tasks.isTopPriority),
      asc(tasks.topPriorityRank),
      asc(tasks.sortOrder),
      asc(tasks.createdAt),
    );

  let mapped = rows.map(toTask);

  if (query.search) {
    const needle = query.search.toLowerCase();
    mapped = mapped.filter(
      (task) =>
        task.title.toLowerCase().includes(needle) ||
        (task.notes?.toLowerCase().includes(needle) ?? false) ||
        task.category.toLowerCase().includes(needle),
    );
  }

  return mapped;
}

export async function getTaskById(db: AppDb, id: string): Promise<Task | null> {
  const rows = await db.select().from(tasks).where(eq(tasks.id, id)).limit(1);
  return rows[0] ? toTask(rows[0]) : null;
}

async function resolveNextTopPriorityRank(
  db: AppDb,
  scheduledDate: string | null,
  excludeTaskId?: string,
): Promise<number | null> {
  const cond = scheduledDate
    ? and(eq(tasks.scheduledDate, scheduledDate), eq(tasks.isTopPriority, true))
    : and(isNull(tasks.scheduledDate), eq(tasks.isTopPriority, true));

  const existing = await db.select().from(tasks).where(cond);
  const active = existing.filter((row) => row.id !== excludeTaskId);
  if (active.length >= 3) {
    return null;
  }

  const usedRanks = new Set(active.map((row) => row.topPriorityRank).filter((r): r is number => r !== null));
  for (const candidate of [1, 2, 3]) {
    if (!usedRanks.has(candidate)) return candidate;
  }
  return active.length + 1;
}

export async function createTask(db: AppDb, input: CreateTaskInput): Promise<Task> {
  const now = nowUTCISO();
  const scheduledDate = input.scheduledDate ?? null;
  const isTopPriority = input.isTopPriority ?? false;

  let topPriorityRank: number | null = null;
  if (isTopPriority) {
    if (input.topPriorityRank !== undefined && input.topPriorityRank !== null) {
      topPriorityRank = input.topPriorityRank;
    } else {
      const nextRank = await resolveNextTopPriorityRank(db, scheduledDate);
      if (nextRank === null) {
        throw new Error('TOP_PRIORITY_LIMIT');
      }
      topPriorityRank = nextRank;
    }
  }

  const row: typeof tasks.$inferInsert = {
    id: crypto.randomUUID(),
    title: input.title,
    notes: input.notes ?? null,
    priority: input.priority ?? 'medium',
    category: input.category ?? 'Personal',
    status: input.status ?? 'todo',
    scheduledDate,
    dueDate: input.dueDate ?? null,
    isTopPriority,
    topPriorityRank,
    completedAt: input.status === 'done' ? now : null,
    sortOrder: input.sortOrder ?? 0,
    createdAt: now,
    updatedAt: now,
  };

  await db.insert(tasks).values(row);
  return toTask(row as TaskRow);
}

export async function updateTask(
  db: AppDb,
  id: string,
  input: UpdateTaskInput,
): Promise<Task | null> {
  const existing = await getTaskById(db, id);
  if (!existing) return null;

  const now = nowUTCISO();
  const nextScheduledDate =
    input.scheduledDate !== undefined ? input.scheduledDate : existing.scheduledDate;
  const nextIsTop = input.isTopPriority !== undefined ? input.isTopPriority : existing.isTopPriority;

  let nextRank = existing.topPriorityRank;
  if (!nextIsTop) {
    nextRank = null;
  } else if (input.topPriorityRank !== undefined) {
    nextRank = input.topPriorityRank;
  } else if (!existing.isTopPriority || existing.scheduledDate !== nextScheduledDate || nextRank === null) {
    const resolved = await resolveNextTopPriorityRank(db, nextScheduledDate, id);
    if (resolved === null) {
      throw new Error('TOP_PRIORITY_LIMIT');
    }
    nextRank = resolved;
  }

  let nextCompletedAt = existing.completedAt;
  if (input.status !== undefined) {
    if (input.status === 'done' && existing.status !== 'done') {
      nextCompletedAt = now;
    } else if (input.status !== 'done') {
      nextCompletedAt = null;
    }
  }

  const patch: Partial<typeof tasks.$inferInsert> = {
    updatedAt: now,
    isTopPriority: nextIsTop,
    topPriorityRank: nextRank,
    completedAt: nextCompletedAt,
  };

  if (input.title !== undefined) patch.title = input.title;
  if (input.notes !== undefined) patch.notes = input.notes;
  if (input.priority !== undefined) patch.priority = input.priority;
  if (input.category !== undefined) patch.category = input.category;
  if (input.status !== undefined) patch.status = input.status;
  if (input.scheduledDate !== undefined) patch.scheduledDate = input.scheduledDate;
  if (input.dueDate !== undefined) patch.dueDate = input.dueDate;
  if (input.sortOrder !== undefined) patch.sortOrder = input.sortOrder;

  await db.update(tasks).set(patch).where(eq(tasks.id, id));
  return getTaskById(db, id);
}

export async function deleteTask(db: AppDb, id: string): Promise<boolean> {
  const existing = await getTaskById(db, id);
  if (!existing) return false;
  await db.delete(tasks).where(eq(tasks.id, id));
  return true;
}

export async function carryoverTasks(
  db: AppDb,
  input: CarryoverTasksInput,
): Promise<{ movedCount: number; promotedCount: number }> {
  const now = nowUTCISO();
  let movedCount = 0;
  let promotedCount = 0;

  if (input.includeIncompleteTasks) {
    const conditions = [
      eq(tasks.scheduledDate, input.fromDate),
      ne(tasks.status, 'done'),
    ];
    if (input.taskIds && input.taskIds.length > 0) {
      conditions.push(inArray(tasks.id, input.taskIds));
    }

    const toMove = await db
      .select()
      .from(tasks)
      .where(and(...conditions));

    for (const row of toMove) {
      let nextIsTop = row.isTopPriority;
      let nextRank = row.topPriorityRank;
      if (nextIsTop) {
        const slot = await resolveNextTopPriorityRank(db, input.toDate, row.id);
        if (slot === null) {
          nextIsTop = false;
          nextRank = null;
        } else {
          nextRank = slot;
        }
      }

      await db
        .update(tasks)
        .set({
          scheduledDate: input.toDate,
          isTopPriority: nextIsTop,
          topPriorityRank: nextRank,
          updatedAt: now,
        })
        .where(eq(tasks.id, row.id));
      movedCount++;
    }
  }

  if (input.promoteTomorrowPriorities) {
    const planRows = await db
      .select()
      .from(dailyPlans)
      .where(eq(dailyPlans.date, input.fromDate))
      .limit(1);

    const plan = planRows[0];
    if (plan) {
      let tomorrowItems: string[] = [];
      try {
        const parsed = JSON.parse(plan.tomorrowPrioritiesJson);
        if (Array.isArray(parsed)) {
          tomorrowItems = parsed
            .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
            .map((item) => item.trim());
        }
      } catch {
        tomorrowItems = [];
      }

      if (tomorrowItems.length > 0) {
        const existingTargetTasks = await db
          .select()
          .from(tasks)
          .where(eq(tasks.scheduledDate, input.toDate));
        const existingTitles = new Set(existingTargetTasks.map((t) => t.title.toLowerCase()));

        for (const title of tomorrowItems) {
          if (existingTitles.has(title.toLowerCase())) continue;
          const slot = await resolveNextTopPriorityRank(db, input.toDate);
          await db.insert(tasks).values({
            id: crypto.randomUUID(),
            title,
            notes: `Carried over from ${input.fromDate}`,
            priority: slot !== null ? 'high' : 'medium',
            category: 'Personal',
            status: 'todo',
            scheduledDate: input.toDate,
            dueDate: null,
            isTopPriority: slot !== null,
            topPriorityRank: slot,
            completedAt: null,
            sortOrder: 0,
            createdAt: now,
            updatedAt: now,
          });
          existingTitles.add(title.toLowerCase());
          promotedCount++;
        }

        await db
          .update(dailyPlans)
          .set({
            tomorrowPrioritiesJson: '[]',
            updatedAt: now,
          })
          .where(eq(dailyPlans.id, plan.id));
      }
    }
  }

  return { movedCount, promotedCount };
}

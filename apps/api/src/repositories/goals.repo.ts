import { and, asc, eq } from 'drizzle-orm';
import {
  nowUTCISO,
  type CreateGoalInput,
  type CreateMilestoneInput,
  type Goal,
  type GoalCategory,
  type GoalHorizon,
  type GoalMilestone,
  type GoalProgressMode,
  type GoalStatus,
  type UpdateGoalInput,
  type UpdateMilestoneInput,
} from '@myplanner/shared';
import type { AppDb } from '../db';
import { goalMilestones, goals } from '../db/schema';

type GoalRow = typeof goals.$inferSelect;
type MilestoneRow = typeof goalMilestones.$inferSelect;

function toMilestone(row: MilestoneRow): GoalMilestone {
  return {
    id: row.id,
    goalId: row.goalId,
    title: row.title,
    completed: row.completed,
    dueDate: row.dueDate ?? null,
    sortOrder: row.sortOrder,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function computeGoalProgress(
  goal: GoalRow,
  milestones: readonly GoalMilestone[],
): number {
  if (goal.status === 'completed') return 100;
  if (goal.progressMode === 'auto' && milestones.length > 0) {
    const done = milestones.filter((m) => m.completed).length;
    return Math.round((done / milestones.length) * 100);
  }
  return Math.max(0, Math.min(100, goal.manualProgress));
}

function toGoal(row: GoalRow, milestones: GoalMilestone[]): Goal {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category as GoalCategory,
    horizon: row.horizon as GoalHorizon,
    year: row.year,
    quarter: row.quarter ?? null,
    month: row.month ?? null,
    startDate: row.startDate ?? null,
    targetDate: row.targetDate ?? null,
    status: row.status as GoalStatus,
    progressMode: row.progressMode as GoalProgressMode,
    manualProgress: row.manualProgress,
    progress: computeGoalProgress(row, milestones),
    notes: row.notes,
    milestones,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function listGoalsWithMilestones(
  db: AppDb,
  filters?: {
    horizon?: GoalHorizon;
    category?: GoalCategory;
    status?: GoalStatus;
    quarter?: number;
    month?: number;
  },
): Promise<Goal[]> {
  const conditions = [];
  if (filters?.horizon) conditions.push(eq(goals.horizon, filters.horizon));
  if (filters?.category) conditions.push(eq(goals.category, filters.category));
  if (filters?.status) conditions.push(eq(goals.status, filters.status));
  if (filters?.quarter) conditions.push(eq(goals.quarter, filters.quarter));
  if (filters?.month) conditions.push(eq(goals.month, filters.month));

  const [goalRows, milestoneRows] = await Promise.all([
    db
      .select()
      .from(goals)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(asc(goals.horizon), asc(goals.quarter), asc(goals.month), asc(goals.createdAt)),
    db
      .select()
      .from(goalMilestones)
      .orderBy(asc(goalMilestones.sortOrder), asc(goalMilestones.createdAt)),
  ]);

  const byGoal = new Map<string, GoalMilestone[]>();
  for (const m of milestoneRows) {
    const arr = byGoal.get(m.goalId) ?? [];
    arr.push(toMilestone(m));
    byGoal.set(m.goalId, arr);
  }

  return goalRows.map((row) => toGoal(row, byGoal.get(row.id) ?? []));
}

export async function getGoalById(db: AppDb, id: string): Promise<Goal | null> {
  const [goalRows, milestoneRows] = await Promise.all([
    db.select().from(goals).where(eq(goals.id, id)).limit(1),
    db
      .select()
      .from(goalMilestones)
      .where(eq(goalMilestones.goalId, id))
      .orderBy(asc(goalMilestones.sortOrder), asc(goalMilestones.createdAt)),
  ]);

  if (!goalRows[0]) return null;
  return toGoal(goalRows[0], milestoneRows.map(toMilestone));
}

export async function createGoal(db: AppDb, input: CreateGoalInput): Promise<Goal> {
  const now = nowUTCISO();
  const row: typeof goals.$inferInsert = {
    id: crypto.randomUUID(),
    title: input.title,
    description: input.description ?? '',
    category: input.category ?? 'personal',
    horizon: input.horizon ?? 'annual',
    year: input.year ?? 2027,
    quarter: input.horizon === 'quarterly' ? (input.quarter ?? 1) : null,
    month: input.horizon === 'monthly' ? (input.month ?? 1) : null,
    startDate: input.startDate ?? null,
    targetDate: input.targetDate ?? null,
    status: input.status ?? 'not_started',
    progressMode: input.progressMode ?? 'auto',
    manualProgress: input.manualProgress ?? 0,
    notes: input.notes ?? '',
    createdAt: now,
    updatedAt: now,
  };
  await db.insert(goals).values(row);
  return toGoal(row as GoalRow, []);
}

export async function updateGoal(
  db: AppDb,
  id: string,
  input: UpdateGoalInput,
): Promise<Goal | null> {
  const existing = await getGoalById(db, id);
  if (!existing) return null;

  const nextHorizon = input.horizon ?? existing.horizon;
  const patch: Partial<typeof goals.$inferInsert> = {
    updatedAt: nowUTCISO(),
    horizon: nextHorizon,
    quarter:
      nextHorizon === 'quarterly'
        ? input.quarter !== undefined
          ? input.quarter
          : (existing.quarter ?? 1)
        : null,
    month:
      nextHorizon === 'monthly'
        ? input.month !== undefined
          ? input.month
          : (existing.month ?? 1)
        : null,
  };

  if (input.title !== undefined) patch.title = input.title;
  if (input.description !== undefined) patch.description = input.description;
  if (input.category !== undefined) patch.category = input.category;
  if (input.year !== undefined) patch.year = input.year;
  if (input.startDate !== undefined) patch.startDate = input.startDate;
  if (input.targetDate !== undefined) patch.targetDate = input.targetDate;
  if (input.status !== undefined) patch.status = input.status;
  if (input.progressMode !== undefined) patch.progressMode = input.progressMode;
  if (input.manualProgress !== undefined) patch.manualProgress = input.manualProgress;
  if (input.notes !== undefined) patch.notes = input.notes;

  await db.update(goals).set(patch).where(eq(goals.id, id));
  return getGoalById(db, id);
}

export async function deleteGoal(db: AppDb, id: string): Promise<boolean> {
  const existing = await db.select().from(goals).where(eq(goals.id, id)).limit(1);
  if (!existing[0]) return false;
  await db.delete(goals).where(eq(goals.id, id));
  return true;
}

export async function createMilestone(
  db: AppDb,
  goalId: string,
  input: CreateMilestoneInput,
): Promise<GoalMilestone | null> {
  const parent = await db.select().from(goals).where(eq(goals.id, goalId)).limit(1);
  if (!parent[0]) return null;

  const existing = await db
    .select()
    .from(goalMilestones)
    .where(eq(goalMilestones.goalId, goalId));

  const now = nowUTCISO();
  const row: typeof goalMilestones.$inferInsert = {
    id: crypto.randomUUID(),
    goalId,
    title: input.title,
    completed: input.completed ?? false,
    dueDate: input.dueDate ?? null,
    sortOrder: input.sortOrder ?? existing.length,
    createdAt: now,
    updatedAt: now,
  };

  await db.insert(goalMilestones).values(row);
  return toMilestone(row as MilestoneRow);
}

export async function updateMilestone(
  db: AppDb,
  goalId: string,
  milestoneId: string,
  input: UpdateMilestoneInput,
): Promise<GoalMilestone | null> {
  const rows = await db
    .select()
    .from(goalMilestones)
    .where(and(eq(goalMilestones.id, milestoneId), eq(goalMilestones.goalId, goalId)))
    .limit(1);
  if (!rows[0]) return null;

  const patch: Partial<typeof goalMilestones.$inferInsert> = {
    updatedAt: nowUTCISO(),
  };
  if (input.title !== undefined) patch.title = input.title;
  if (input.completed !== undefined) patch.completed = input.completed;
  if (input.dueDate !== undefined) patch.dueDate = input.dueDate;
  if (input.sortOrder !== undefined) patch.sortOrder = input.sortOrder;

  await db.update(goalMilestones).set(patch).where(eq(goalMilestones.id, milestoneId));
  const updated = await db
    .select()
    .from(goalMilestones)
    .where(eq(goalMilestones.id, milestoneId))
    .limit(1);
  return updated[0] ? toMilestone(updated[0]) : null;
}

export async function deleteMilestone(
  db: AppDb,
  goalId: string,
  milestoneId: string,
): Promise<boolean> {
  const rows = await db
    .select()
    .from(goalMilestones)
    .where(and(eq(goalMilestones.id, milestoneId), eq(goalMilestones.goalId, goalId)))
    .limit(1);
  if (!rows[0]) return false;
  await db.delete(goalMilestones).where(eq(goalMilestones.id, milestoneId));
  return true;
}

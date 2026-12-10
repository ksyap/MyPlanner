import { desc, eq } from 'drizzle-orm';
import {
  DEFAULT_CURRENCY,
  DEFAULT_TIMEZONE,
  nowUTCISO,
  senToRm,
  type BackupPayload,
  type BackupPreview,
} from '@myplanner/shared';
import type { AppDb } from '../db';
import {
  dailyPlans,
  dailyTimeBlocks,
  events,
  expenseCategories,
  expenses,
  goalMilestones,
  goals,
  habitLogs,
  habits,
  holidays,
  incomes,
  journalEntries,
  monthlyBudgets,
  monthlyReviews,
  settings,
  tasks,
} from '../db/schema';
import { serializeCsv } from '../lib/csv';

function chunkByParamCap<T extends Record<string, unknown>>(rows: readonly T[], maxParams = 85): T[][] {
  if (rows.length === 0) return [];
  const colCount = Math.max(1, Object.keys(rows[0]!).length);
  const batchSize = Math.max(1, Math.floor(maxParams / colCount));
  const chunks: T[][] = [];
  for (let i = 0; i < rows.length; i += batchSize) {
    chunks.push(rows.slice(i, i + batchSize));
  }
  return chunks;
}

export async function exportFullBackup(db: AppDb, userId: string): Promise<BackupPayload> {
  const [
    userSettingsRows,
    taskRows,
    dailyPlanRows,
    timeBlockRows,
    eventRows,
    holidayRows,
    goalRows,
    milestoneRows,
    habitRows,
    habitLogRows,
    journalRows,
    categoryRows,
    incomeRows,
    expenseRows,
    budgetRows,
    reviewRows,
  ] = await Promise.all([
    db.select().from(settings).where(eq(settings.userId, userId)).limit(1),
    db.select().from(tasks),
    db.select().from(dailyPlans),
    db.select().from(dailyTimeBlocks),
    db.select().from(events),
    db.select().from(holidays),
    db.select().from(goals),
    db.select().from(goalMilestones),
    db.select().from(habits),
    db.select().from(habitLogs),
    db.select().from(journalEntries),
    db.select().from(expenseCategories),
    db.select().from(incomes),
    db.select().from(expenses),
    db.select().from(monthlyBudgets),
    db.select().from(monthlyReviews),
  ]);

  const s = userSettingsRows[0];

  return {
    version: 1,
    app: 'myplanner-2027',
    exportedAt: nowUTCISO(),
    timezone: s?.timezone ?? DEFAULT_TIMEZONE,
    currency: s?.currency ?? DEFAULT_CURRENCY,
    data: {
      settings: s
        ? {
            timezone: s.timezone,
            currency: s.currency,
            theme: (s.theme === 'light' || s.theme === 'dark' ? s.theme : 'system'),
            holidayRegion:
              s.holidayRegion === 'kl' || s.holidayRegion === 'selangor' ? s.holidayRegion : 'all',
            customAffirmation: s.customAffirmation ?? null,
            dashboardLayoutJson: s.dashboardLayoutJson,
          }
        : undefined,
      tasks: taskRows,
      dailyPlans: dailyPlanRows,
      dailyTimeBlocks: timeBlockRows,
      events: eventRows,
      holidays: holidayRows,
      goals: goalRows,
      goalMilestones: milestoneRows,
      habits: habitRows,
      habitLogs: habitLogRows,
      journalEntries: journalRows,
      expenseCategories: categoryRows,
      incomes: incomeRows,
      expenses: expenseRows,
      monthlyBudgets: budgetRows,
      monthlyReviews: reviewRows,
    },
  };
}

export function previewBackup(payload: BackupPayload): BackupPreview {
  const d = payload.data;
  const counts = {
    tasks: d.tasks.length,
    dailyPlans: d.dailyPlans.length,
    dailyTimeBlocks: d.dailyTimeBlocks.length,
    events: d.events.length,
    holidays: d.holidays.length,
    goals: d.goals.length,
    goalMilestones: d.goalMilestones.length,
    habits: d.habits.length,
    habitLogs: d.habitLogs.length,
    journalEntries: d.journalEntries.length,
    expenseCategories: d.expenseCategories.length,
    incomes: d.incomes.length,
    expenses: d.expenses.length,
    monthlyBudgets: d.monthlyBudgets.length,
    monthlyReviews: d.monthlyReviews.length,
  };

  const totalRecords = Object.values(counts).reduce((sum, n) => sum + n, 0);

  return {
    version: payload.version,
    exportedAt: payload.exportedAt,
    counts,
    totalRecords,
  };
}

/**
 * Restores all planner tables cleanly in foreign-key-safe order while chunking inserts
 * below Cloudflare D1's 100 bound-parameter per statement limit.
 * Never overwrites user credentials (`users` table remains intact).
 */
export async function restoreFullBackup(
  db: AppDb,
  userId: string,
  payload: BackupPayload,
): Promise<BackupPreview> {
  const d = payload.data;

  // 1. Delete children first, then parents (respecting FK constraints)
  await db.delete(dailyTimeBlocks);
  await db.delete(dailyPlans);
  await db.delete(tasks);
  await db.delete(events);
  await db.delete(holidays);
  await db.delete(goalMilestones);
  await db.delete(goals);
  await db.delete(habitLogs);
  await db.delete(habits);
  await db.delete(journalEntries);
  await db.delete(monthlyBudgets);
  await db.delete(expenses);
  await db.delete(incomes);
  await db.delete(expenseCategories);
  await db.delete(monthlyReviews);

  // 2. Re-insert parents first, then children, chunked safely for D1
  for (const chunk of chunkByParamCap(d.tasks)) {
    await db.insert(tasks).values(chunk);
  }
  for (const chunk of chunkByParamCap(d.dailyPlans)) {
    await db.insert(dailyPlans).values(chunk);
  }
  for (const chunk of chunkByParamCap(d.dailyTimeBlocks)) {
    await db.insert(dailyTimeBlocks).values(chunk);
  }
  for (const chunk of chunkByParamCap(d.events)) {
    await db.insert(events).values(chunk);
  }
  for (const chunk of chunkByParamCap(d.holidays)) {
    await db.insert(holidays).values(chunk);
  }
  for (const chunk of chunkByParamCap(d.goals)) {
    await db.insert(goals).values(chunk);
  }
  for (const chunk of chunkByParamCap(d.goalMilestones)) {
    await db.insert(goalMilestones).values(chunk);
  }
  for (const chunk of chunkByParamCap(d.habits)) {
    await db.insert(habits).values(chunk);
  }
  for (const chunk of chunkByParamCap(d.habitLogs)) {
    await db.insert(habitLogs).values(chunk);
  }
  for (const chunk of chunkByParamCap(d.journalEntries)) {
    await db.insert(journalEntries).values(chunk);
  }
  for (const chunk of chunkByParamCap(d.expenseCategories)) {
    await db.insert(expenseCategories).values(chunk);
  }
  for (const chunk of chunkByParamCap(d.incomes)) {
    await db.insert(incomes).values(chunk);
  }
  for (const chunk of chunkByParamCap(d.expenses)) {
    await db.insert(expenses).values(chunk);
  }
  for (const chunk of chunkByParamCap(d.monthlyBudgets)) {
    await db.insert(monthlyBudgets).values(chunk);
  }
  for (const chunk of chunkByParamCap(d.monthlyReviews)) {
    await db.insert(monthlyReviews).values(chunk);
  }

  // 3. Optionally restore non-credential settings
  if (d.settings) {
    await db
      .update(settings)
      .set({
        timezone: d.settings.timezone,
        theme: d.settings.theme,
        holidayRegion: d.settings.holidayRegion,
        customAffirmation: d.settings.customAffirmation,
        dashboardLayoutJson: d.settings.dashboardLayoutJson,
        updatedAt: nowUTCISO(),
      })
      .where(eq(settings.userId, userId));
  }

  return previewBackup(payload);
}

export async function exportExpensesCsv(db: AppDb): Promise<string> {
  const [cats, expRows] = await Promise.all([
    db.select().from(expenseCategories),
    db.select().from(expenses).orderBy(desc(expenses.date), desc(expenses.createdAt)),
  ]);
  const catMap = new Map(cats.map((c) => [c.id, c.name]));

  const headers = [
    'Date',
    'Month',
    'Category',
    'Description',
    'Amount (MYR)',
    'Amount (Sen)',
    'Payment Method',
    'Notes',
  ];

  const rows = expRows.map((row) => [
    row.date,
    row.month,
    catMap.get(row.categoryId) ?? 'Uncategorized',
    row.description,
    senToRm(row.amountSen).toFixed(2),
    row.amountSen,
    row.paymentMethod,
    row.notes ?? '',
  ]);

  return serializeCsv(headers, rows);
}

export async function exportTasksCsv(db: AppDb): Promise<string> {
  const taskRows = await db
    .select()
    .from(tasks)
    .orderBy(desc(tasks.scheduledDate), desc(tasks.createdAt));

  const headers = [
    'Title',
    'Status',
    'Priority',
    'Category',
    'Top Priority',
    'Scheduled Date',
    'Due Date',
    'Completed At (UTC)',
    'Notes',
  ];

  const rows = taskRows.map((row) => [
    row.title,
    row.status,
    row.priority,
    row.category,
    row.isTopPriority ? 'Yes' : 'No',
    row.scheduledDate ?? '',
    row.dueDate ?? '',
    row.completedAt ?? '',
    row.notes ?? '',
  ]);

  return serializeCsv(headers, rows);
}

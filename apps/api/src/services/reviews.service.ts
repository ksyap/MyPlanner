import { and, eq, gte, lte } from 'drizzle-orm';
import {
  sumSen,
  type MonthlySnapshot,
  type YearInReview,
  type YearInReviewMonthRow,
} from '@myplanner/shared';
import type { AppDb } from '../db';
import {
  expenses,
  goals,
  habitLogs,
  habits,
  incomes,
  journalEntries,
  tasks,
} from '../db/schema';
import { listMonthlyReviewsForYear } from '../repositories/reviews.repo';

export async function getMonthlySnapshot(db: AppDb, month: string): Promise<MonthlySnapshot> {
  const monthStart = `${month}-01`;
  const monthEnd = `${month}-31`;

  const [
    monthTasks,
    completedGoals,
    activeHabits,
    monthHabitLogs,
    monthJournal,
    monthIncomes,
    monthExpenses,
  ] = await Promise.all([
    db
      .select()
      .from(tasks)
      .where(and(gte(tasks.scheduledDate, monthStart), lte(tasks.scheduledDate, monthEnd))),
    db.select().from(goals).where(eq(goals.status, 'completed')),
    db.select().from(habits).where(eq(habits.archived, false)),
    db
      .select()
      .from(habitLogs)
      .where(
        and(
          eq(habitLogs.completed, true),
          gte(habitLogs.date, monthStart),
          lte(habitLogs.date, monthEnd),
        ),
      ),
    db
      .select()
      .from(journalEntries)
      .where(and(gte(journalEntries.date, monthStart), lte(journalEntries.date, monthEnd))),
    db.select().from(incomes).where(eq(incomes.month, month)),
    db.select().from(expenses).where(eq(expenses.month, month)),
  ]);

  const moods = monthJournal.map((j) => j.mood).filter((m): m is number => typeof m === 'number');
  const averageMood =
    moods.length === 0
      ? null
      : Math.round((moods.reduce((a, b) => a + b, 0) / moods.length) * 10) / 10;

  const incomeSen = sumSen(monthIncomes.map((i) => i.amountSen));
  const expenseSen = sumSen(monthExpenses.map((e) => e.amountSen));

  return {
    month,
    tasksCompleted: monthTasks.filter((t) => t.status === 'done').length,
    tasksTotal: monthTasks.length,
    goalsCompleted: completedGoals.filter((g) => g.updatedAt.startsWith(month)).length,
    habitCheckIns: monthHabitLogs.length,
    activeHabitsCount: activeHabits.length,
    journalEntriesCount: monthJournal.length,
    averageMood,
    incomeSen,
    expenseSen,
    netSavingsSen: incomeSen - expenseSen,
  };
}

export async function getYearInReview(db: AppDb, year: number): Promise<YearInReview> {
  const yearStart = `${year}-01-01`;
  const yearEnd = `${year}-12-31`;
  const monthStart = `${year}-01`;
  const monthEnd = `${year}-12`;

  const [
    yearTasks,
    yearGoals,
    activeHabits,
    yearHabitLogs,
    yearJournals,
    yearIncomes,
    yearExpenses,
    savedReviews,
  ] = await Promise.all([
    db
      .select()
      .from(tasks)
      .where(and(gte(tasks.scheduledDate, yearStart), lte(tasks.scheduledDate, yearEnd))),
    db.select().from(goals).where(eq(goals.year, year)),
    db.select().from(habits).where(eq(habits.archived, false)),
    db
      .select()
      .from(habitLogs)
      .where(
        and(
          eq(habitLogs.completed, true),
          gte(habitLogs.date, yearStart),
          lte(habitLogs.date, yearEnd),
        ),
      ),
    db
      .select()
      .from(journalEntries)
      .where(and(gte(journalEntries.date, yearStart), lte(journalEntries.date, yearEnd))),
    db
      .select()
      .from(incomes)
      .where(and(gte(incomes.month, monthStart), lte(incomes.month, monthEnd))),
    db
      .select()
      .from(expenses)
      .where(and(gte(expenses.month, monthStart), lte(expenses.month, monthEnd))),
    listMonthlyReviewsForYear(db, year),
  ]);

  const reviewByMonth = new Map(savedReviews.map((r) => [r.month, r]));

  const months: YearInReviewMonthRow[] = Array.from({ length: 12 }, (_, idx) => {
    const monthKey = `${year}-${String(idx + 1).padStart(2, '0')}`;
    const rev = reviewByMonth.get(monthKey);
    const mIncome = sumSen(
      yearIncomes.filter((i) => i.month === monthKey).map((i) => i.amountSen),
    );
    const mExpense = sumSen(
      yearExpenses.filter((e) => e.month === monthKey).map((e) => e.amountSen),
    );
    const mHabits = yearHabitLogs.filter((l) => l.date.startsWith(monthKey)).length;
    const mJournals = yearJournals.filter((j) => j.date.startsWith(monthKey)).length;

    return {
      month: monthKey,
      rating: rev?.rating ?? null,
      hasReview: Boolean(rev),
      achievements: rev?.achievements ?? '',
      memorableMoments: rev?.memorableMoments ?? '',
      incomeSen: mIncome,
      expenseSen: mExpense,
      netSavingsSen: mIncome - mExpense,
      habitCheckIns: mHabits,
      journalCount: mJournals,
    };
  });

  const moods = yearJournals.map((j) => j.mood).filter((m): m is number => typeof m === 'number');
  const averageMood =
    moods.length === 0
      ? null
      : Math.round((moods.reduce((a, b) => a + b, 0) / moods.length) * 10) / 10;

  const ratings = savedReviews
    .map((r) => r.rating)
    .filter((r): r is number => typeof r === 'number');
  const averageMonthlyRating =
    ratings.length === 0
      ? null
      : Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10;

  const totalIncomeSen = sumSen(yearIncomes.map((i) => i.amountSen));
  const totalExpenseSen = sumSen(yearExpenses.map((e) => e.amountSen));

  return {
    year,
    tasksCompleted: yearTasks.filter((t) => t.status === 'done').length,
    tasksTotal: yearTasks.length,
    goalsCompleted: yearGoals.filter((g) => g.status === 'completed').length,
    goalsTotal: yearGoals.length,
    habitCheckInsTotal: yearHabitLogs.length,
    activeHabitsCount: activeHabits.length,
    journalEntriesTotal: yearJournals.length,
    averageMood,
    averageMonthlyRating,
    reviewsCompletedCount: savedReviews.length,
    totalIncomeSen,
    totalExpenseSen,
    netSavingsSen: totalIncomeSen - totalExpenseSen,
    months,
  };
}

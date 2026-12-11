import { and, asc, eq, ne } from 'drizzle-orm';
import {
  addDaysISO,
  getMonthKey,
  getWeekDatesISO,
  sumSen,
  type DashboardGoalPreview,
  type DashboardReflectionPreview,
  type DashboardSummary,
} from '@myplanner/shared';
import type { AppDb } from '../db';
import {
  expenses,
  goalMilestones,
  goals,
  incomes,
  monthlyBudgets,
  tasks,
} from '../db/schema';
import { getDailyPlan, listTimeBlocks } from '../repositories/daily-plans.repo';
import { listEventsInWindow } from '../repositories/events.repo';
import { listHabitsWithStats } from '../repositories/habits.repo';
import { listHolidays } from '../repositories/holidays.repo';
import { getJournalByDate } from '../repositories/journal.repo';
import { getUserSettings } from '../repositories/settings.repo';
import { listTasks } from '../repositories/tasks.repo';

function buildReflectionSnippet(reflection: string, contentMarkdown: string): string {
  const cleanedReflection = reflection.trim();
  if (cleanedReflection.length > 0) {
    return cleanedReflection.length > 220
      ? `${cleanedReflection.slice(0, 217).trimEnd()}…`
      : cleanedReflection;
  }

  const plain = contentMarkdown
    .replace(/[#>*_`~[\]()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (plain.length === 0) return '';
  return plain.length > 220 ? `${plain.slice(0, 217).trimEnd()}…` : plain;
}

export async function getDashboardSummary(
  db: AppDb,
  userId: string,
  date: string,
): Promise<DashboardSummary> {
  const month = getMonthKey(date);
  const yesterdayDate = addDaysISO(date, -1);
  const upcomingEnd = addDaysISO(date, 14);
  const weekDates = getWeekDatesISO(date);
  const weekStart = weekDates[0]!;
  const weekEnd = weekDates[6]!;

  const [
    userSettings,
    dayTasks,
    timeBlocks,
    yesterdayIncompleteRows,
    yesterdayPlan,
    upcomingCalendar,
    habitsData,
    journalEntry,
    allGoals,
    allMilestones,
    monthIncomes,
    monthExpenses,
    monthBudgets,
  ] = await Promise.all([
    getUserSettings(db, userId),
    listTasks(db, { scope: 'day', date }),
    listTimeBlocks(db, date),
    db
      .select({ id: tasks.id })
      .from(tasks)
      .where(and(eq(tasks.scheduledDate, yesterdayDate), ne(tasks.status, 'done'))),
    getDailyPlan(db, yesterdayDate),
    listEventsInWindow(db, date, upcomingEnd),
    listHabitsWithStats(db, { referenceDate: date, includeArchived: false, trendDays: 7 }),
    getJournalByDate(db, date),
    db.select().from(goals).orderBy(asc(goals.targetDate)),
    db.select().from(goalMilestones),
    db.select().from(incomes).where(eq(incomes.month, month)),
    db.select().from(expenses).where(eq(expenses.month, month)),
    db.select().from(monthlyBudgets).where(eq(monthlyBudgets.month, month)),
  ]);

  const holidayRegion = userSettings?.holidayRegion ?? 'all';
  const upcomingHolidays = await listHolidays(db, {
    from: date,
    to: addDaysISO(date, 30),
    region: holidayRegion,
    onlyObserved: true,
  });

  // Tasks & yesterday carryover summary
  const topPriorities = dayTasks
    .filter((t) => t.isTopPriority)
    .sort((a, b) => (a.topPriorityRank ?? 9) - (b.topPriorityRank ?? 9));
  const todayCompleted = dayTasks.filter((t) => t.status === 'done').length;
  const upcomingIncomplete = dayTasks.filter((t) => !t.isTopPriority && t.status !== 'done').slice(0, 5);
  const yesterdayIncompleteCount = yesterdayIncompleteRows.length;
  const yesterdayQueuedPrioritiesCount = yesterdayPlan.tomorrowPriorities.filter(
    (item) => item.trim().length > 0,
  ).length;
  const yesterdayCarryoverCount = yesterdayIncompleteCount + yesterdayQueuedPrioritiesCount;

  // Interactive Weekly Habit Grid summary
  const activeHabits = habitsData.habits;
  const activeHabitIds = new Set(activeHabits.map((h) => h.id));
  const weekLogs = habitsData.logs.filter(
    (log) =>
      activeHabitIds.has(log.habitId) &&
      log.completed &&
      log.date >= weekStart &&
      log.date <= weekEnd,
  );
  const completedToday = activeHabits.filter((h) => h.stats.completedToday).length;
  const totalActive = activeHabits.length;
  const completionRateToday =
    totalActive === 0 ? 0 : Math.min(100, Math.round((completedToday / totalActive) * 100));

  // Daily Reflection preview
  const reflection: DashboardReflectionPreview = journalEntry
    ? {
        date,
        exists: true,
        title: journalEntry.title,
        mood: journalEntry.mood,
        gratitude: journalEntry.gratitude,
        snippet: buildReflectionSnippet(journalEntry.reflection, journalEntry.contentMarkdown),
        reflection: journalEntry.reflection,
        tags: journalEntry.tags,
        updatedAt: journalEntry.updatedAt,
      }
    : {
        date,
        exists: false,
        title: '',
        mood: null,
        gratitude: [],
        snippet: '',
        reflection: '',
        tags: [],
        updatedAt: null,
      };

  // Goals summary
  const milestonesByGoal = new Map<string, Array<{ completed: boolean }>>();
  for (const m of allMilestones) {
    const arr = milestonesByGoal.get(m.goalId) ?? [];
    arr.push({ completed: m.completed });
    milestonesByGoal.set(m.goalId, arr);
  }

  const computedGoals: DashboardGoalPreview[] = allGoals.map((g) => {
    const ms = milestonesByGoal.get(g.id) ?? [];
    let progress = g.manualProgress;
    if (g.progressMode === 'auto' && ms.length > 0) {
      const doneCount = ms.filter((m) => m.completed).length;
      progress = Math.round((doneCount / ms.length) * 100);
    } else if (g.status === 'completed') {
      progress = 100;
    }
    return {
      id: g.id,
      title: g.title,
      category: g.category,
      horizon: g.horizon,
      status: g.status,
      progress: Math.max(0, Math.min(100, progress)),
      targetDate: g.targetDate ?? null,
    };
  });

  const activeGoals = computedGoals.filter((g) => g.status !== 'completed' && g.status !== 'paused');
  const completedGoalsCount = computedGoals.filter((g) => g.status === 'completed').length;
  const averageProgress =
    computedGoals.length === 0
      ? 0
      : Math.round(computedGoals.reduce((sum, g) => sum + g.progress, 0) / computedGoals.length);

  // Finance summary (integer sen)
  const incomeSen = sumSen(monthIncomes.map((i) => i.amountSen));
  const expenseSen = sumSen(monthExpenses.map((e) => e.amountSen));
  const budgetLimitSen = sumSen(monthBudgets.map((b) => b.limitSen));

  return {
    date,
    month,
    weekDates,
    tasks: {
      topPriorities,
      todayTotal: dayTasks.length,
      todayCompleted,
      upcomingIncomplete,
      allForDate: dayTasks,
      yesterdayDate,
      yesterdayCarryoverCount,
      yesterdayIncompleteCount,
      yesterdayQueuedPrioritiesCount,
    },
    timeBlocks,
    calendar: {
      upcomingEvents: upcomingCalendar.occurrences.slice(0, 8),
      upcomingHolidays: upcomingHolidays.slice(0, 4),
    },
    habits: {
      totalActive,
      completedToday,
      completionRateToday,
      weekStart,
      weekEnd,
      items: activeHabits,
      weekLogs,
    },
    reflection,
    goals: {
      activeCount: activeGoals.length,
      completedCount: completedGoalsCount,
      averageProgress,
      highlights: activeGoals.slice(0, 4),
    },
    finance: {
      month,
      incomeSen,
      expenseSen,
      netSavingsSen: incomeSen - expenseSen,
      budgetLimitSen,
    },
  };
}

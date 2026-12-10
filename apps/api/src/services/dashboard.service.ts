import { and, asc, eq, ne } from 'drizzle-orm';
import {
  addDaysISO,
  getMonthKey,
  sumSen,
  type DashboardGoalPreview,
  type DashboardSummary,
} from '@myplanner/shared';
import type { AppDb } from '../db';
import {
  expenses,
  goalMilestones,
  goals,
  habitLogs,
  habits,
  incomes,
  monthlyBudgets,
} from '../db/schema';
import { listEventsInWindow } from '../repositories/events.repo';
import { listHolidays } from '../repositories/holidays.repo';
import { getUserSettings } from '../repositories/settings.repo';
import { listTasks } from '../repositories/tasks.repo';

export async function getDashboardSummary(
  db: AppDb,
  userId: string,
  date: string,
): Promise<DashboardSummary> {
  const month = getMonthKey(date);
  const upcomingEnd = addDaysISO(date, 14);

  const [
    userSettings,
    dayTasks,
    upcomingCalendar,
    activeHabits,
    todayHabitLogs,
    allGoals,
    allMilestones,
    monthIncomes,
    monthExpenses,
    monthBudgets,
  ] = await Promise.all([
    getUserSettings(db, userId),
    listTasks(db, { scope: 'day', date }),
    listEventsInWindow(db, date, upcomingEnd),
    db.select().from(habits).where(eq(habits.archived, false)),
    db
      .select()
      .from(habitLogs)
      .where(and(eq(habitLogs.date, date), eq(habitLogs.completed, true))),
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

  // Tasks summary
  const topPriorities = dayTasks
    .filter((t) => t.isTopPriority)
    .sort((a, b) => (a.topPriorityRank ?? 9) - (b.topPriorityRank ?? 9));
  const todayCompleted = dayTasks.filter((t) => t.status === 'done').length;
  const upcomingIncomplete = dayTasks.filter((t) => !t.isTopPriority && t.status !== 'done').slice(0, 5);

  // Habits summary
  const activeHabitIds = new Set(activeHabits.map((h) => h.id));
  const completedToday = todayHabitLogs.filter((log) => activeHabitIds.has(log.habitId)).length;
  const totalActive = activeHabits.length;
  const completionRateToday =
    totalActive === 0 ? 0 : Math.min(100, Math.round((completedToday / totalActive) * 100));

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

  // Avoid unused import warning for ne
  void ne;

  return {
    date,
    month,
    tasks: {
      topPriorities,
      todayTotal: dayTasks.length,
      todayCompleted,
      upcomingIncomplete,
    },
    calendar: {
      upcomingEvents: upcomingCalendar.occurrences.slice(0, 8),
      upcomingHolidays: upcomingHolidays.slice(0, 4),
    },
    habits: {
      totalActive,
      completedToday,
      completionRateToday,
    },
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

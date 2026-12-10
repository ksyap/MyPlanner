import { and, eq, gte, lte } from 'drizzle-orm';
import {
  budgetUtilizationPercent,
  sumSen,
  type CategoryFinanceBreakdown,
  type Expense,
  type MonthlyFinanceOverview,
  type YearlyFinanceTrendPoint,
} from '@myplanner/shared';
import type { AppDb } from '../db';
import { expenses, incomes, monthlyBudgets } from '../db/schema';
import {
  listExpenseCategories,
  listRawExpensesByMonth,
  listRawIncomesByMonth,
  toIncome,
} from '../repositories/finance.repo';

export async function getMonthlyFinanceOverview(
  db: AppDb,
  month: string,
): Promise<MonthlyFinanceOverview> {
  const [allCategories, rawIncomes, rawExpenses, rawBudgets] = await Promise.all([
    listExpenseCategories(db, true),
    listRawIncomesByMonth(db, month),
    listRawExpensesByMonth(db, month),
    db.select().from(monthlyBudgets).where(eq(monthlyBudgets.month, month)),
  ]);

  const categoryMap = new Map(allCategories.map((c) => [c.id, c]));
  const budgetByCat = new Map(rawBudgets.map((b) => [b.categoryId, b.limitSen]));

  const mappedExpenses: Expense[] = rawExpenses.map((row) => {
    const cat = categoryMap.get(row.categoryId);
    return {
      id: row.id,
      date: row.date,
      month: row.month,
      categoryId: row.categoryId,
      categoryName: cat?.name ?? 'Uncategorized',
      categoryColor: cat?.color ?? '#6C675E',
      description: row.description,
      amountSen: row.amountSen,
      paymentMethod: row.paymentMethod,
      notes: row.notes ?? null,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  });

  const spentByCat = new Map<string, { spentSen: number; count: number }>();
  for (const exp of mappedExpenses) {
    const cur = spentByCat.get(exp.categoryId) ?? { spentSen: 0, count: 0 };
    cur.spentSen += exp.amountSen;
    cur.count += 1;
    spentByCat.set(exp.categoryId, cur);
  }

  const categoryBreakdown: CategoryFinanceBreakdown[] = allCategories
    .filter((cat) => !cat.isArchived || spentByCat.has(cat.id) || budgetByCat.has(cat.id))
    .map((cat) => {
      const spent = spentByCat.get(cat.id) ?? { spentSen: 0, count: 0 };
      const limit = budgetByCat.get(cat.id) ?? 0;
      return {
        categoryId: cat.id,
        categoryName: cat.name,
        categoryColor: cat.color,
        spentSen: spent.spentSen,
        budgetLimitSen: limit,
        utilizationPercent: budgetUtilizationPercent(spent.spentSen, limit),
        transactionCount: spent.count,
      };
    });

  const totalIncomeSen = sumSen(rawIncomes.map((i) => i.amountSen));
  const totalExpenseSen = sumSen(rawExpenses.map((e) => e.amountSen));
  const netSavingsSen = totalIncomeSen - totalExpenseSen;
  const savingsRatePercent =
    totalIncomeSen <= 0 ? 0 : Math.round((netSavingsSen / totalIncomeSen) * 100);
  const totalBudgetLimitSen = sumSen(rawBudgets.map((b) => b.limitSen));

  return {
    month,
    totalIncomeSen,
    totalExpenseSen,
    netSavingsSen,
    savingsRatePercent,
    totalBudgetLimitSen,
    categories: allCategories,
    categoryBreakdown,
    incomes: rawIncomes.map(toIncome),
    expenses: mappedExpenses,
  };
}

export async function getYearlyFinanceTrend(
  db: AppDb,
  year: number,
): Promise<YearlyFinanceTrendPoint[]> {
  const startMonth = `${year}-01`;
  const endMonth = `${year}-12`;

  const [yearIncomes, yearExpenses] = await Promise.all([
    db
      .select()
      .from(incomes)
      .where(and(gte(incomes.month, startMonth), lte(incomes.month, endMonth))),
    db
      .select()
      .from(expenses)
      .where(and(gte(expenses.month, startMonth), lte(expenses.month, endMonth))),
  ]);

  return Array.from({ length: 12 }, (_, idx) => {
    const month = `${year}-${String(idx + 1).padStart(2, '0')}`;
    const incomeSen = sumSen(
      yearIncomes.filter((i) => i.month === month).map((i) => i.amountSen),
    );
    const expenseSen = sumSen(
      yearExpenses.filter((e) => e.month === month).map((e) => e.amountSen),
    );
    return {
      month,
      incomeSen,
      expenseSen,
      netSavingsSen: incomeSen - expenseSen,
    };
  });
}

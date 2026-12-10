import { defineStore } from 'pinia';
import { ref } from 'vue';
import {
  PLANNER_YEAR,
  type CreateExpenseCategoryInput,
  type CreateExpenseInput,
  type CreateIncomeInput,
  type MonthlyFinanceOverview,
  type UpdateExpenseCategoryInput,
  type UpdateExpenseInput,
  type UpdateIncomeInput,
  type YearlyFinanceTrendPoint,
} from '@myplanner/shared';
import { apiClient, extractApiError } from '@/lib/api';

export const useFinanceStore = defineStore('finance', () => {
  const activeMonth = ref<string>(`${PLANNER_YEAR}-01`);
  const overview = ref<MonthlyFinanceOverview | null>(null);
  const yearlyTrend = ref<YearlyFinanceTrendPoint[]>([]);
  const loading = ref(false);

  async function fetchMonth(month: string) {
    activeMonth.value = month;
    loading.value = true;
    try {
      const year = Number(month.slice(0, 4)) || PLANNER_YEAR;
      const [overviewRes, trendRes] = await Promise.all([
        apiClient.api.finance.overview.$get({ query: { month } }),
        apiClient.api.finance.trend.$get({ query: { year: String(year) } }),
      ]);

      if (!overviewRes.ok) {
        throw new Error(await extractApiError(overviewRes, 'Failed to load finance overview'));
      }
      if (!trendRes.ok) {
        throw new Error(await extractApiError(trendRes, 'Failed to load finance trend'));
      }

      const [overviewJson, trendJson] = await Promise.all([overviewRes.json(), trendRes.json()]);
      overview.value = overviewJson.overview;
      yearlyTrend.value = trendJson.trend;
    } finally {
      loading.value = false;
    }
  }

  async function addIncome(input: CreateIncomeInput) {
    const res = await apiClient.api.finance.incomes.$post({ json: input });
    if (!res.ok) throw new Error(await extractApiError(res, 'Failed to add income'));
    await fetchMonth(activeMonth.value);
  }

  async function updateIncome(id: string, input: UpdateIncomeInput) {
    const res = await apiClient.api.finance.incomes[':id'].$patch({ param: { id }, json: input });
    if (!res.ok) throw new Error(await extractApiError(res, 'Failed to update income'));
    await fetchMonth(activeMonth.value);
  }

  async function deleteIncome(id: string) {
    const res = await apiClient.api.finance.incomes[':id'].$delete({ param: { id } });
    if (!res.ok) throw new Error(await extractApiError(res, 'Failed to delete income'));
    await fetchMonth(activeMonth.value);
  }

  async function addExpense(input: CreateExpenseInput) {
    const res = await apiClient.api.finance.expenses.$post({ json: input });
    if (!res.ok) throw new Error(await extractApiError(res, 'Failed to add expense'));
    await fetchMonth(activeMonth.value);
  }

  async function updateExpense(id: string, input: UpdateExpenseInput) {
    const res = await apiClient.api.finance.expenses[':id'].$patch({ param: { id }, json: input });
    if (!res.ok) throw new Error(await extractApiError(res, 'Failed to update expense'));
    await fetchMonth(activeMonth.value);
  }

  async function deleteExpense(id: string) {
    const res = await apiClient.api.finance.expenses[':id'].$delete({ param: { id } });
    if (!res.ok) throw new Error(await extractApiError(res, 'Failed to delete expense'));
    await fetchMonth(activeMonth.value);
  }

  async function setBudget(categoryId: string, limitSen: number) {
    const res = await apiClient.api.finance.budgets.$put({
      json: { month: activeMonth.value, categoryId, limitSen },
    });
    if (!res.ok) throw new Error(await extractApiError(res, 'Failed to update budget'));
    await fetchMonth(activeMonth.value);
  }

  async function createCategory(input: CreateExpenseCategoryInput) {
    const res = await apiClient.api.finance.categories.$post({ json: input });
    if (!res.ok) throw new Error(await extractApiError(res, 'Failed to create category'));
    await fetchMonth(activeMonth.value);
  }

  async function updateCategory(id: string, input: UpdateExpenseCategoryInput) {
    const res = await apiClient.api.finance.categories[':id'].$patch({
      param: { id },
      json: input,
    });
    if (!res.ok) throw new Error(await extractApiError(res, 'Failed to update category'));
    await fetchMonth(activeMonth.value);
  }

  async function deleteCategory(id: string) {
    const res = await apiClient.api.finance.categories[':id'].$delete({ param: { id } });
    if (!res.ok) throw new Error(await extractApiError(res, 'Failed to delete category'));
    await fetchMonth(activeMonth.value);
  }

  return {
    activeMonth,
    overview,
    yearlyTrend,
    loading,
    fetchMonth,
    addIncome,
    updateIncome,
    deleteIncome,
    addExpense,
    updateExpense,
    deleteExpense,
    setBudget,
    createCategory,
    updateCategory,
    deleteCategory,
  };
});

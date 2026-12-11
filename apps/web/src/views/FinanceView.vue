<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Search,
  Tags,
  Wallet,
} from 'lucide-vue-next';
import {
  budgetUtilizationPercent,
  formatMYR,
  getMonthKey,
  PLANNER_YEAR,
  todayMYT,
  type Expense,
  type Income,
} from '@myplanner/shared';
import { useFinanceStore } from '@/stores/finance.store';
import { useToast } from '@/composables/useToast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import EmptyState from '@/components/shared/EmptyState.vue';
import FinanceCharts from '@/components/finance/FinanceCharts.vue';
import BudgetPanel from '@/components/finance/BudgetPanel.vue';
import TransactionFormModal from '@/components/finance/TransactionFormModal.vue';
import CategoryManagerModal from '@/components/finance/CategoryManagerModal.vue';
import { cn } from '@/lib/utils';

const store = useFinanceStore();
const toast = useToast();

const activeTab = ref<'overview' | 'transactions' | 'budgets'>('overview');
const txSearch = ref('');
const txCategoryFilter = ref('all');

const txModalOpen = ref(false);
const txModalMode = ref<'expense' | 'income'>('expense');
const editingExpense = ref<Expense | null>(null);
const editingIncome = ref<Income | null>(null);
const savingTx = ref(false);
const categoryModalOpen = ref(false);

const defaultEntryDate = computed(() => {
  const today = todayMYT();
  if (today.startsWith(store.activeMonth)) return today;
  return `${store.activeMonth}-01`;
});

const budgetPercent = computed(() => {
  if (!store.overview || store.overview.totalBudgetLimitSen <= 0) return 0;
  return budgetUtilizationPercent(
    store.overview.totalExpenseSen,
    store.overview.totalBudgetLimitSen,
  );
});

const filteredExpenses = computed(() => {
  const list = store.overview?.expenses ?? [];
  return list.filter((e) => {
    if (txCategoryFilter.value !== 'all' && e.categoryId !== txCategoryFilter.value) return false;
    if (txSearch.value.trim()) {
      const needle = txSearch.value.trim().toLowerCase();
      return (
        e.description.toLowerCase().includes(needle) ||
        e.categoryName.toLowerCase().includes(needle) ||
        e.paymentMethod.toLowerCase().includes(needle) ||
        (e.notes?.toLowerCase().includes(needle) ?? false)
      );
    }
    return true;
  });
});

function shiftMonth(delta: number) {
  const [yStr, mStr] = store.activeMonth.split('-');
  const dt = new Date(Date.UTC(Number(yStr), Number(mStr) - 1 + delta, 1));
  const nextMonth = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
  void loadMonth(nextMonth);
}

async function loadMonth(month: string) {
  try {
    await store.fetchMonth(month);
  } catch (err) {
    toast.error('Failed to load finances', err instanceof Error ? err.message : undefined);
  }
}

function openAddExpense() {
  txModalMode.value = 'expense';
  editingExpense.value = null;
  editingIncome.value = null;
  txModalOpen.value = true;
}

function openAddIncome() {
  txModalMode.value = 'income';
  editingExpense.value = null;
  editingIncome.value = null;
  txModalOpen.value = true;
}

function openEditExpense(exp: Expense) {
  txModalMode.value = 'expense';
  editingExpense.value = exp;
  editingIncome.value = null;
  txModalOpen.value = true;
}

function openEditIncome(inc: Income) {
  txModalMode.value = 'income';
  editingExpense.value = null;
  editingIncome.value = inc;
  txModalOpen.value = true;
}

async function handleSaveExpense(
  payload: {
    date: string;
    categoryId: string;
    description: string;
    amountSen: number;
    paymentMethod: string;
    notes: string | null;
  },
  existingId?: string,
) {
  savingTx.value = true;
  try {
    if (existingId) {
      await store.updateExpense(existingId, payload);
      toast.success('Expense updated');
    } else {
      await store.addExpense(payload);
      toast.success('Expense recorded');
    }
    txModalOpen.value = false;
  } catch (err) {
    toast.error('Save failed', err instanceof Error ? err.message : undefined);
  } finally {
    savingTx.value = false;
  }
}

async function handleSaveIncome(
  payload: {
    date: string;
    source: string;
    category: string;
    amountSen: number;
    notes: string | null;
  },
  existingId?: string,
) {
  savingTx.value = true;
  try {
    if (existingId) {
      await store.updateIncome(existingId, payload);
      toast.success('Income updated');
    } else {
      await store.addIncome(payload);
      toast.success('Income recorded');
    }
    txModalOpen.value = false;
  } catch (err) {
    toast.error('Save failed', err instanceof Error ? err.message : undefined);
  } finally {
    savingTx.value = false;
  }
}

async function handleDeleteExpense(id: string) {
  try {
    await store.deleteExpense(id);
    txModalOpen.value = false;
    toast.push('Expense deleted');
  } catch (err) {
    toast.error('Delete failed', err instanceof Error ? err.message : undefined);
  }
}

async function handleDeleteIncome(id: string) {
  try {
    await store.deleteIncome(id);
    txModalOpen.value = false;
    toast.push('Income deleted');
  } catch (err) {
    toast.error('Delete failed', err instanceof Error ? err.message : undefined);
  }
}

onMounted(async () => {
  const todayMonth = getMonthKey(todayMYT());
  const initialMonth = todayMonth.startsWith(String(PLANNER_YEAR))
    ? todayMonth
    : `${PLANNER_YEAR}-01`;
  await loadMonth(initialMonth);
});
</script>

<template>
  <div class="space-y-6">
    <!-- Header -->
    <header class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div class="space-y-1">
        <div class="flex items-center gap-2">
          <Badge variant="outline" class="text-[11px]">Currency: MYR (RM)</Badge>
        </div>
        <h2 class="font-editorial text-3xl sm:text-4xl font-medium tracking-tight">
          Personal Finance
        </h2>
        <p class="text-sm text-muted-foreground">
          Track monthly income, expenses, budgets, and net savings in Malaysian Ringgit.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <!-- Month Switcher -->
        <div class="inline-flex items-center rounded-lg border border-border bg-card p-0.5">
          <Button
            variant="ghost"
            size="icon-sm"
            type="button"
            aria-label="Previous month"
            @click="shiftMonth(-1)"
          >
            <ChevronLeft class="size-4" />
          </Button>
          <input
            type="month"
            aria-label="Select month"
            :value="store.activeMonth"
            class="h-8 bg-transparent px-2 text-xs tabular-nums text-foreground focus:outline-none"
            @change="loadMonth(($event.target as HTMLInputElement).value)"
          />
          <Button
            variant="ghost"
            size="icon-sm"
            type="button"
            aria-label="Next month"
            @click="shiftMonth(1)"
          >
            <ChevronRight class="size-4" />
          </Button>
        </div>

        <Button variant="outline" size="sm" type="button" @click="categoryModalOpen = true">
          <Tags class="size-3.5" />
          <span>Categories</span>
        </Button>

        <Button variant="outline" size="sm" type="button" @click="openAddIncome">
          <ArrowDownLeft class="size-3.5 text-primary" />
          <span>Income</span>
        </Button>

        <Button size="sm" type="button" @click="openAddExpense">
          <Plus class="size-3.5" />
          <span>Expense</span>
        </Button>
      </div>
    </header>

    <!-- Loading Skeleton -->
    <div v-if="store.loading && !store.overview" class="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <Skeleton v-for="n in 4" :key="n" class="h-24 rounded-xl" />
    </div>

    <template v-else-if="store.overview">
      <!-- 4 MYR Summary KPI Cards -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Card>
          <CardContent class="p-4 space-y-1">
            <p class="text-xs text-muted-foreground flex items-center gap-1">
              <ArrowDownLeft class="size-3.5 text-primary" />
              <span>Monthly Income</span>
            </p>
            <p class="text-2xl font-semibold tabular-nums text-primary">
              {{ formatMYR(store.overview.totalIncomeSen) }}
            </p>
            <p class="text-[11px] text-muted-foreground">
              {{ store.overview.incomes.length }} entr{{ store.overview.incomes.length === 1 ? 'y' : 'ies' }}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent class="p-4 space-y-1">
            <p class="text-xs text-muted-foreground flex items-center gap-1">
              <ArrowUpRight class="size-3.5 text-warm" />
              <span>Monthly Expenses</span>
            </p>
            <p class="text-2xl font-semibold tabular-nums text-foreground">
              {{ formatMYR(store.overview.totalExpenseSen) }}
            </p>
            <p class="text-[11px] text-muted-foreground">
              {{ store.overview.expenses.length }} transaction{{ store.overview.expenses.length === 1 ? '' : 's' }}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent class="p-4 space-y-1">
            <p class="text-xs text-muted-foreground">Net Savings</p>
            <p
              :class="
                cn(
                  'text-2xl font-semibold tabular-nums',
                  store.overview.netSavingsSen < 0 ? 'text-destructive' : 'text-foreground',
                )
              "
            >
              {{ formatMYR(store.overview.netSavingsSen) }}
            </p>
            <p class="text-[11px] text-muted-foreground tabular-nums">
              Savings rate: {{ store.overview.savingsRatePercent }}%
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent class="p-4 space-y-1">
            <p class="text-xs text-muted-foreground">Budget Utilized</p>
            <p class="text-2xl font-medium tabular-nums">
              {{ store.overview.totalBudgetLimitSen > 0 ? `${budgetPercent}%` : '—' }}
            </p>
            <p class="text-[11px] text-muted-foreground">
              Cap:
              <span class="tabular-nums">
                {{
                  store.overview.totalBudgetLimitSen > 0
                    ? formatMYR(store.overview.totalBudgetLimitSen)
                    : 'Not set'
                }}
              </span>
            </p>
          </CardContent>
        </Card>
      </div>

      <!-- Tabs -->
      <div class="inline-flex rounded-lg border border-border bg-card p-0.5">
        <Button
          type="button"
          size="sm"
          :variant="activeTab === 'overview' ? 'default' : 'ghost'"
          class="h-8 px-3 text-xs"
          @click="activeTab = 'overview'"
        >
          Overview &amp; Charts
        </Button>
        <Button
          type="button"
          size="sm"
          :variant="activeTab === 'transactions' ? 'default' : 'ghost'"
          class="h-8 px-3 text-xs"
          @click="activeTab = 'transactions'"
        >
          Transactions ({{ store.overview.expenses.length + store.overview.incomes.length }})
        </Button>
        <Button
          type="button"
          size="sm"
          :variant="activeTab === 'budgets' ? 'default' : 'ghost'"
          class="h-8 px-3 text-xs"
          @click="activeTab = 'budgets'"
        >
          Monthly Budgets
        </Button>
      </div>

      <!-- Tab 1: Overview & Charts -->
      <div v-if="activeTab === 'overview'" class="space-y-5">
        <FinanceCharts
          :month="store.overview.month"
          :breakdown="store.overview.categoryBreakdown"
          :yearly-trend="store.yearlyTrend"
        />
        <BudgetPanel
          :month="store.overview.month"
          :breakdown="store.overview.categoryBreakdown"
        />
      </div>

      <!-- Tab 2: Transactions -->
      <div v-else-if="activeTab === 'transactions'" class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <!-- Expenses List -->
        <Card class="lg:col-span-8">
          <CardHeader class="pb-3">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <CardTitle class="text-base">Expenses ({{ store.overview.month }})</CardTitle>
                <CardDescription>Click any record to edit or delete.</CardDescription>
              </div>
              <div class="flex items-center gap-2">
                <div class="relative">
                  <Search class="size-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <Input
                    v-model="txSearch"
                    type="search"
                    placeholder="Search expenses…"
                    class="pl-8 h-8 w-44 text-xs"
                  />
                </div>
                <select
                  v-model="txCategoryFilter"
                  aria-label="Filter expenses by category"
                  class="h-8 rounded-lg border border-input bg-background px-2 text-xs"
                >
                  <option value="all">All Categories</option>
                  <option v-for="c in store.overview.categories" :key="c.id" :value="c.id">
                    {{ c.name }}
                  </option>
                </select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div
              v-if="filteredExpenses.length > 0"
              class="divide-y divide-border/70 border border-border/80 rounded-xl overflow-hidden"
            >
              <div
                v-for="exp in filteredExpenses"
                :key="exp.id"
                class="flex items-center justify-between gap-3 px-3.5 py-3 hover:bg-muted/30 transition-colors"
              >
                <div class="min-w-0 space-y-0.5">
                  <div class="flex items-center gap-2">
                    <span
                      class="size-2.5 rounded-full shrink-0"
                      :style="{ backgroundColor: exp.categoryColor }"
                    />
                    <p class="text-sm font-medium truncate">{{ exp.description }}</p>
                  </div>
                  <p class="text-xs text-muted-foreground">
                    <span class="tabular-nums">{{ exp.date }}</span> · {{ exp.categoryName }} ·
                    {{ exp.paymentMethod }}
                  </p>
                </div>

                <div class="flex items-center gap-2 shrink-0">
                  <span class="text-sm font-medium tabular-nums">
                    {{ formatMYR(exp.amountSen) }}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    type="button"
                    aria-label="Edit expense"
                    @click="openEditExpense(exp)"
                  >
                    <Pencil class="size-3.5 text-muted-foreground" />
                  </Button>
                </div>
              </div>
            </div>

            <EmptyState
              v-else
              :icon="Wallet"
              title="No expenses recorded"
              description="Log your MYR expenses to monitor category budgets and monthly savings."
            >
              <template #action>
                <Button size="sm" type="button" @click="openAddExpense">
                  <Plus class="size-3.5" />
                  <span>Add Expense</span>
                </Button>
              </template>
            </EmptyState>
          </CardContent>
        </Card>

        <!-- Income List -->
        <Card class="lg:col-span-4">
          <CardHeader class="pb-3">
            <div class="flex items-center justify-between">
              <CardTitle class="text-base">Income</CardTitle>
              <Button variant="outline" size="sm" type="button" class="h-7 text-xs" @click="openAddIncome">
                <Plus class="size-3" />
                <span>Add</span>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div
              v-if="store.overview.incomes.length > 0"
              class="divide-y divide-border/70 border border-border/80 rounded-xl overflow-hidden"
            >
              <div
                v-for="inc in store.overview.incomes"
                :key="inc.id"
                class="flex items-center justify-between gap-2 px-3 py-2.5 hover:bg-muted/30"
              >
                <div class="min-w-0">
                  <p class="text-sm font-medium truncate">{{ inc.source }}</p>
                  <p class="text-[11px] text-muted-foreground">
                    <span class="tabular-nums">{{ inc.date }}</span> · {{ inc.category }}
                  </p>
                </div>
                <div class="flex items-center gap-1 shrink-0">
                  <span class="text-xs font-medium text-primary tabular-nums">
                    {{ formatMYR(inc.amountSen, { showSign: true }) }}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    type="button"
                    aria-label="Edit income"
                    @click="openEditIncome(inc)"
                  >
                    <Pencil class="size-3 text-muted-foreground" />
                  </Button>
                </div>
              </div>
            </div>

            <p v-else class="text-xs text-muted-foreground text-center py-8">
              No income entries for {{ store.overview.month }} yet.
            </p>
          </CardContent>
        </Card>
      </div>

      <!-- Tab 3: Budgets -->
      <BudgetPanel
        v-else
        :month="store.overview.month"
        :breakdown="store.overview.categoryBreakdown"
      />
    </template>

    <TransactionFormModal
      :open="txModalOpen"
      :mode="txModalMode"
      :categories="store.overview?.categories ?? []"
      :default-date="defaultEntryDate"
      :initial-expense="editingExpense"
      :initial-income="editingIncome"
      :saving="savingTx"
      @close="txModalOpen = false"
      @save-expense="handleSaveExpense"
      @save-income="handleSaveIncome"
      @delete-expense="handleDeleteExpense"
      @delete-income="handleDeleteIncome"
    />

    <CategoryManagerModal
      :open="categoryModalOpen"
      :categories="store.overview?.categories ?? []"
      @close="categoryModalOpen = false"
    />
  </div>
</template>

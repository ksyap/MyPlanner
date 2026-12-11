<script setup lang="ts">
import { computed } from 'vue';
import { Bar, Doughnut } from 'vue-chartjs';
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
  type ChartData,
  type ChartOptions,
} from 'chart.js';
import {
  formatMYR,
  senToRm,
  type CategoryFinanceBreakdown,
  type YearlyFinanceTrendPoint,
} from '@myplanner/shared';
import { useTheme } from '@/composables/useTheme';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend);

const props = defineProps<{
  month: string;
  breakdown: CategoryFinanceBreakdown[];
  yearlyTrend: YearlyFinanceTrendPoint[];
}>();

const { isDark } = useTheme();

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const spendingCategories = computed(() => props.breakdown.filter((b) => b.spentSen > 0));

const doughnutData = computed<ChartData<'doughnut'>>(() => ({
  labels: spendingCategories.value.map((c) => c.categoryName),
  datasets: [
    {
      data: spendingCategories.value.map((c) => senToRm(c.spentSen)),
      backgroundColor: spendingCategories.value.map((c) => c.categoryColor),
      borderColor: isDark.value ? '#1A1917' : '#FFFFFF',
      borderWidth: 2,
    },
  ],
}));

const doughnutOptions = computed<ChartOptions<'doughnut'>>(() => ({
  responsive: true,
  maintainAspectRatio: false,
  cutout: '64%',
  plugins: {
    legend: {
      position: 'bottom',
      labels: {
        color: isDark.value ? '#EAE6DE' : '#2A2825',
        boxWidth: 10,
        padding: 12,
        font: { size: 11 },
      },
    },
    tooltip: {
      callbacks: {
        label: (ctx) => {
          const val = Number(ctx.parsed ?? 0);
          return ` ${ctx.label}: ${formatMYR(Math.round(val * 100))}`;
        },
      },
    },
  },
}));

const trendData = computed<ChartData<'bar'>>(() => ({
  labels: MONTH_SHORT,
  datasets: [
    {
      label: 'Income (RM)',
      data: props.yearlyTrend.map((p) => senToRm(p.incomeSen)),
      backgroundColor: isDark.value ? 'rgba(106, 176, 152, 0.85)' : 'rgba(46, 94, 78, 0.85)',
      borderRadius: 5,
    },
    {
      label: 'Expenses (RM)',
      data: props.yearlyTrend.map((p) => senToRm(p.expenseSen)),
      backgroundColor: isDark.value ? 'rgba(221, 160, 94, 0.82)' : 'rgba(194, 125, 56, 0.82)',
      borderRadius: 5,
    },
  ],
}));

const trendOptions = computed<ChartOptions<'bar'>>(() => {
  const tickColor = isDark.value ? '#9D978C' : '#6C675E';
  const gridColor = isDark.value ? 'rgba(255,255,255,0.06)' : 'rgba(28,27,25,0.06)';
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        align: 'end',
        labels: {
          color: isDark.value ? '#EAE6DE' : '#2A2825',
          boxWidth: 10,
          font: { size: 11 },
        },
      },
      tooltip: {
        callbacks: {
          label: (ctx) =>
            ` ${ctx.dataset.label}: ${formatMYR(Math.round(Number(ctx.parsed.y ?? 0) * 100))}`,
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: { color: gridColor },
        ticks: {
          color: tickColor,
          callback: (val) => `RM ${val}`,
        },
      },
      x: {
        grid: { display: false },
        ticks: { color: tickColor },
      },
    },
  };
});
</script>

<template>
  <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
    <Card class="lg:col-span-5">
      <CardHeader class="pb-2">
        <CardTitle class="text-base">Spending by Category</CardTitle>
        <CardDescription class="text-xs tabular-nums">{{ props.month }} · MYR</CardDescription>
      </CardHeader>
      <CardContent>
        <div v-if="spendingCategories.length > 0" class="h-64">
          <Doughnut :data="doughnutData" :options="doughnutOptions" />
        </div>
        <div
          v-else
          class="h-64 flex items-center justify-center text-xs text-muted-foreground text-center px-6"
        >
          No expenses recorded for {{ props.month }} yet. Add an expense to see your category
          breakdown.
        </div>
      </CardContent>
    </Card>

    <Card class="lg:col-span-7">
      <CardHeader class="pb-2">
        <CardTitle class="text-base">Monthly Income vs. Expenses</CardTitle>
        <CardDescription class="text-xs tabular-nums">
          {{ props.month.slice(0, 4) }} Full-Year Trend · MYR
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div class="h-64">
          <Bar :data="trendData" :options="trendOptions" />
        </div>
      </CardContent>
    </Card>
  </div>
</template>

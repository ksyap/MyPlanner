<script setup lang="ts">
import { computed } from 'vue';
import { Bar } from 'vue-chartjs';
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  LinearScale,
  Tooltip,
  type ChartData,
  type ChartOptions,
} from 'chart.js';
import type { HabitDailyTrendPoint } from '@myplanner/shared';
import { useTheme } from '@/composables/useTheme';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip);

const props = defineProps<{
  trend: HabitDailyTrendPoint[];
}>();

const { isDark } = useTheme();

const chartData = computed<ChartData<'bar'>>(() => ({
  labels: props.trend.map((p) => p.date.slice(5)),
  datasets: [
    {
      label: 'Completion %',
      data: props.trend.map((p) => p.rate),
      backgroundColor: isDark.value ? 'rgba(106, 176, 152, 0.8)' : 'rgba(46, 94, 78, 0.82)',
      borderRadius: 6,
      maxBarThickness: 24,
    },
  ],
}));

const chartOptions = computed<ChartOptions<'bar'>>(() => {
  const tickColor = isDark.value ? '#9D978C' : '#6C675E';
  const gridColor = isDark.value ? 'rgba(255,255,255,0.06)' : 'rgba(28,27,25,0.06)';
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx) => `${ctx.parsed.y ?? 0}% completed`,
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 100,
        grid: { color: gridColor },
        ticks: {
          color: tickColor,
          callback: (val) => `${val}%`,
          stepSize: 25,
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
  <Card>
    <CardHeader class="pb-3">
      <CardTitle class="text-base">14-Day Completion Trend</CardTitle>
      <CardDescription>Daily percentage of active habits completed.</CardDescription>
    </CardHeader>
    <CardContent>
      <div class="h-56">
        <Bar :data="chartData" :options="chartOptions" />
      </div>
    </CardContent>
  </Card>
</template>

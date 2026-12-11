<script setup lang="ts">
import { onMounted } from 'vue';
import { Printer } from 'lucide-vue-next';
import { formatMYR, PLANNER_YEAR } from '@myplanner/shared';
import { useReviewsStore } from '@/stores/reviews.store';
import { useToast } from '@/composables/useToast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

const store = useReviewsStore();
const toast = useToast();

const MONTH_LABELS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function monthName(monthKey: string): string {
  const idx = Number(monthKey.slice(5, 7)) - 1;
  return MONTH_LABELS[idx] ?? monthKey;
}

function handlePrint() {
  window.print();
}

onMounted(async () => {
  try {
    await store.fetchYearInReview(PLANNER_YEAR);
  } catch (err) {
    toast.error('Could not load 2027 Year-in-Review', err instanceof Error ? err.message : undefined);
  }
});
</script>

<template>
  <div class="space-y-6">
    <div v-if="store.loadingYear && !store.yearSummary" class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <Skeleton v-for="n in 4" :key="n" class="h-24 rounded-xl" />
    </div>

    <template v-else-if="store.yearSummary">
      <!-- Editorial Hero Summary -->
      <Card class="bg-journal-dots">
        <CardHeader class="flex-row items-start justify-between space-y-0">
          <div class="space-y-1">
            <Badge variant="default" class="text-[11px]">Annual Consolidated Report</Badge>
            <CardTitle class="font-editorial text-3xl font-medium">
              {{ store.yearSummary.year }} Year in Review
            </CardTitle>
            <CardDescription>
              {{ store.yearSummary.reviewsCompletedCount }} of 12 monthly reflections recorded ·
              Average monthly rating:
              {{
                store.yearSummary.averageMonthlyRating !== null
                  ? `${store.yearSummary.averageMonthlyRating} / 10`
                  : 'Not rated yet'
              }}
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" type="button" class="no-print" @click="handlePrint">
            <Printer class="size-3.5" />
            <span>Print Report</span>
          </Button>
        </CardHeader>
      </Card>

      <!-- Annual KPI Strip -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card>
          <CardContent class="p-4 space-y-1">
            <p class="text-xs text-muted-foreground">Tasks Completed</p>
            <p class="text-2xl font-medium tabular-nums">
              {{ store.yearSummary.tasksCompleted }}
            </p>
            <p class="text-[11px] text-muted-foreground">
              of {{ store.yearSummary.tasksTotal }} scheduled
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent class="p-4 space-y-1">
            <p class="text-xs text-muted-foreground">2027 Goals Completed</p>
            <p class="text-2xl font-medium tabular-nums text-primary">
              {{ store.yearSummary.goalsCompleted }} / {{ store.yearSummary.goalsTotal }}
            </p>
            <p class="text-[11px] text-muted-foreground">Across all horizons</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent class="p-4 space-y-1">
            <p class="text-xs text-muted-foreground">Habit Check-ins</p>
            <p class="text-2xl font-medium tabular-nums">
              {{ store.yearSummary.habitCheckInsTotal }}
            </p>
            <p class="text-[11px] text-muted-foreground">
              {{ store.yearSummary.journalEntriesTotal }} journal entries · Avg mood
              {{ store.yearSummary.averageMood ?? '—' }}/5
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent class="p-4 space-y-1">
            <p class="text-xs text-muted-foreground">2027 Net Savings (MYR)</p>
            <p class="text-2xl font-medium tabular-nums text-primary">
              {{ formatMYR(store.yearSummary.netSavingsSen) }}
            </p>
            <p class="text-[11px] text-muted-foreground">
              In
              <span class="tabular-nums">{{
                formatMYR(store.yearSummary.totalIncomeSen, { compact: true })
              }}</span>
              · Out
              <span class="tabular-nums">{{
                formatMYR(store.yearSummary.totalExpenseSen, { compact: true })
              }}</span>
            </p>
          </CardContent>
        </Card>
      </div>

      <!-- 12-Month Breakdown Table -->
      <Card>
        <CardHeader>
          <CardTitle class="text-base">Month-by-Month 2027 Trajectory</CardTitle>
          <CardDescription>Ratings, habits, journals, and net MYR savings across the year.</CardDescription>
        </CardHeader>
        <CardContent>
          <div class="overflow-x-auto">
            <table class="w-full text-sm border-collapse min-w-[640px]">
              <thead>
                <tr class="border-b border-border text-xs text-muted-foreground">
                  <th class="text-left py-2 pr-3 font-medium">Month</th>
                  <th class="text-center py-2 px-2 font-medium">Rating</th>
                  <th class="text-right py-2 px-2 font-medium">Habits</th>
                  <th class="text-right py-2 px-2 font-medium">Journals</th>
                  <th class="text-right py-2 px-2 font-medium">Net Savings (MYR)</th>
                  <th class="text-left py-2 pl-4 font-medium">Highlight / Achievement</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border/70">
                <tr v-for="row in store.yearSummary.months" :key="row.month">
                  <td class="py-2.5 pr-3 font-medium">{{ monthName(row.month) }}</td>
                  <td class="py-2.5 px-2 text-center text-xs tabular-nums">
                    <Badge v-if="row.rating !== null" variant="default" class="text-[11px] tabular-nums">
                      {{ row.rating }}/10
                    </Badge>
                    <span v-else class="text-muted-foreground">—</span>
                  </td>
                  <td class="py-2.5 px-2 text-right text-xs tabular-nums">
                    {{ row.habitCheckIns }}
                  </td>
                  <td class="py-2.5 px-2 text-right text-xs tabular-nums">
                    {{ row.journalCount }}
                  </td>
                  <td class="py-2.5 px-2 text-right text-xs tabular-nums">
                    {{ formatMYR(row.netSavingsSen) }}
                  </td>
                  <td class="py-2.5 pl-4 text-xs text-muted-foreground max-w-xs truncate">
                    {{ row.achievements || row.memorableMoments || '—' }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </template>
  </div>
</template>

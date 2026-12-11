<script setup lang="ts">
import { computed, ref } from 'vue';
import { getMonthDatesISO, getMonthKey, todayMYT, type Habit, type HabitLog } from '@myplanner/shared';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

const props = defineProps<{
  habits: Habit[];
  logs: HabitLog[];
}>();

const selectedMonth = ref<string>(getMonthKey(todayMYT()));
const selectedHabitId = ref<string>('all');

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const monthOptions = computed(() => {
  const baseYear = 2027;
  const list = Array.from({ length: 12 }, (_, i) => `${baseYear}-${String(i + 1).padStart(2, '0')}`);
  const current = getMonthKey(todayMYT());
  if (!list.includes(current)) {
    list.unshift(current);
  }
  return list;
});

const cells = computed(() => {
  const dates = getMonthDatesISO(selectedMonth.value);
  if (dates.length === 0) return [];

  const first = new Date(`${dates[0]}T12:00:00Z`);
  const offset = (first.getUTCDay() + 6) % 7;

  const activeHabits = props.habits.filter((h) => !h.archived);
  const denominator = selectedHabitId.value === 'all' ? Math.max(1, activeHabits.length) : 1;

  const counts = new Map<string, number>();
  for (const log of props.logs) {
    if (!log.completed) continue;
    if (selectedHabitId.value !== 'all' && log.habitId !== selectedHabitId.value) continue;
    if (!log.date.startsWith(selectedMonth.value)) continue;
    counts.set(log.date, (counts.get(log.date) ?? 0) + 1);
  }

  const padded: Array<{ date: string | null; day: number | null; count: number; ratio: number }> = [];
  for (let i = 0; i < offset; i++) {
    padded.push({ date: null, day: null, count: 0, ratio: 0 });
  }
  for (const date of dates) {
    const count = counts.get(date) ?? 0;
    padded.push({
      date,
      day: Number(date.slice(8, 10)),
      count,
      ratio: Math.min(1, count / denominator),
    });
  }
  return padded;
});

function cellBgClass(ratio: number) {
  if (ratio <= 0) return 'bg-muted/60 text-muted-foreground';
  if (ratio < 0.4) return 'bg-primary/25 text-foreground';
  if (ratio < 0.75) return 'bg-primary/55 text-foreground';
  return 'bg-primary text-primary-foreground font-semibold';
}
</script>

<template>
  <Card>
    <CardHeader class="pb-3">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div class="space-y-0.5">
          <CardTitle class="text-base">Monthly Consistency Heatmap</CardTitle>
          <CardDescription>Visual intensity of completed habits across the month.</CardDescription>
        </div>

        <div class="flex items-center gap-2">
          <select
            v-model="selectedHabitId"
            aria-label="Filter heatmap by habit"
            class="h-8 rounded-lg border border-input bg-background px-2 text-xs"
          >
            <option value="all">All Active Habits</option>
            <option v-for="h in props.habits" :key="h.id" :value="h.id">{{ h.name }}</option>
          </select>
          <select
            v-model="selectedMonth"
            aria-label="Select heatmap month"
            class="h-8 rounded-lg border border-input bg-background px-2 text-xs tabular-nums"
          >
            <option v-for="m in monthOptions" :key="m" :value="m">{{ m }}</option>
          </select>
        </div>
      </div>
    </CardHeader>

    <CardContent class="space-y-3">
      <div class="grid grid-cols-7 gap-1.5 text-center">
        <span
          v-for="w in WEEKDAYS"
          :key="w"
          class="text-[11px] font-medium text-muted-foreground pb-1"
        >
          {{ w }}
        </span>

        <template v-for="(cell, idx) in cells" :key="idx">
          <div v-if="!cell.date" class="h-10" />
          <div
            v-else
            :title="`${cell.date}: ${cell.count} check-in(s)`"
            :class="
              cn(
                'flex flex-col items-center justify-center h-10 rounded-lg text-xs tabular-nums transition-colors',
                cellBgClass(cell.ratio),
              )
            "
          >
            <span>{{ cell.day }}</span>
          </div>
        </template>
      </div>

      <div class="flex items-center justify-end gap-1.5 text-[11px] text-muted-foreground pt-1">
        <span>Less</span>
        <span class="size-3 rounded-xs bg-muted/60" />
        <span class="size-3 rounded-xs bg-primary/25" />
        <span class="size-3 rounded-xs bg-primary/55" />
        <span class="size-3 rounded-xs bg-primary" />
        <span>More</span>
      </div>
    </CardContent>
  </Card>
</template>

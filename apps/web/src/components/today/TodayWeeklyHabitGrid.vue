<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import { Check, Flame, Sparkles } from 'lucide-vue-next';
import type { Habit } from '@myplanner/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

const props = defineProps<{
  activeDate: string;
  weekDates: string[];
  habits: Habit[];
  completedToday: number;
  totalActive: number;
  completionRateToday: number;
  isCompleted: (habitId: string, date: string) => boolean;
  seeding?: boolean;
}>();

const emit = defineEmits<{
  toggleLog: [habitId: string, date: string];
  seedStarters: [];
}>();

const WEEKDAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

const weekRangeText = computed(() => {
  const start = props.weekDates[0];
  const end = props.weekDates[6];
  return start && end ? `${start.slice(5)} → ${end.slice(5)}` : '';
});

function dayNum(isoDate: string): string {
  return String(Number(isoDate.slice(8, 10)));
}
</script>

<template>
  <Card class="flex flex-col">
    <CardHeader class="flex-row flex-wrap items-start justify-between gap-2 space-y-0 pb-3">
      <div class="space-y-0.5">
        <CardTitle class="flex items-center gap-2 text-sm">
          <Flame class="size-4 text-primary" />
          <span>Weekly Habit Grid</span>
        </CardTitle>
        <CardDescription class="text-xs tabular-nums">
          {{ completedToday }} / {{ totalActive }} on {{ activeDate }} ({{ completionRateToday }}%) ·
          {{ weekRangeText }}
        </CardDescription>
      </div>

      <RouterLink to="/habits" class="text-xs font-medium text-primary hover:underline">
        All Habits
      </RouterLink>
    </CardHeader>

    <CardContent class="flex-1 flex flex-col justify-between">
      <div v-if="habits.length > 0" class="overflow-x-auto -mx-1 px-1">
        <table class="w-full text-xs border-collapse min-w-[460px]">
          <thead>
            <tr class="border-b border-border/80 text-muted-foreground">
              <th class="text-left py-2 pr-3 font-medium">Habit</th>
              <th
                v-for="(isoDate, idx) in weekDates"
                :key="isoDate"
                :class="
                  cn(
                    'text-center py-1.5 px-1 font-normal rounded-t-md',
                    isoDate === activeDate && 'bg-primary/10 text-primary font-semibold',
                  )
                "
              >
                <div class="text-[10px] font-medium uppercase tracking-wider">{{ WEEKDAY_SHORT[idx] }}</div>
                <div class="text-[11px] tabular-nums">{{ dayNum(isoDate) }}</div>
              </th>
              <th class="text-right py-2 pl-3 font-medium">Streak</th>
            </tr>
          </thead>

          <tbody class="divide-y divide-border/60">
            <tr v-for="habit in habits" :key="habit.id" class="hover:bg-muted/20 transition-colors">
              <td class="py-2.5 pr-3">
                <div class="flex items-center gap-2 min-w-0">
                  <span
                    class="size-2.5 rounded-full shrink-0"
                    :style="{ backgroundColor: habit.color }"
                  />
                  <span class="font-medium text-foreground truncate max-w-[155px]">
                    {{ habit.name }}
                  </span>
                </div>
              </td>

              <td
                v-for="isoDate in weekDates"
                :key="`${habit.id}-${isoDate}`"
                :class="cn('py-2 px-1 text-center', isoDate === activeDate && 'bg-primary/6')"
              >
                <button
                  type="button"
                  :aria-label="`Toggle ${habit.name} on ${isoDate}`"
                  :aria-pressed="isCompleted(habit.id, isoDate)"
                  class="inline-flex size-7 items-center justify-center rounded-lg border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                  :style="
                    isCompleted(habit.id, isoDate)
                      ? { backgroundColor: habit.color, borderColor: habit.color, color: '#FFFFFF' }
                      : undefined
                  "
                  :class="
                    !isCompleted(habit.id, isoDate) &&
                    'border-input bg-background/70 hover:border-primary/60'
                  "
                  @click="emit('toggleLog', habit.id, isoDate)"
                >
                  <Check v-if="isCompleted(habit.id, isoDate)" class="size-3.5" />
                </button>
              </td>

              <td class="py-2 pl-3 text-right whitespace-nowrap">
                <Badge
                  variant="secondary"
                  class="inline-flex items-center gap-1 text-[11px] py-0.5 px-2 tabular-nums"
                >
                  <Flame class="size-3 text-warm" />
                  <span>
                    {{ habit.stats.currentStreak
                    }}{{ habit.stats.streakUnit === 'days' ? 'd' : 'w' }}
                  </span>
                </Badge>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div
        v-else
        class="rounded-xl border border-dashed border-border/80 px-4 py-6 text-center space-y-3"
      >
        <p class="text-xs text-muted-foreground">
          No active habits yet. Add starter habits to track your Mon–Sun check-ins and streaks right here.
        </p>
        <div class="flex items-center justify-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            class="h-8 text-xs"
            :disabled="seeding"
            @click="emit('seedStarters')"
          >
            <Sparkles class="size-3.5 text-warm" />
            <span>{{ seeding ? 'Loading…' : 'Load 7 Starter Habits' }}</span>
          </Button>
          <Button as-child size="sm" class="h-8 text-xs">
            <RouterLink to="/habits">Manage Habits</RouterLink>
          </Button>
        </div>
      </div>
    </CardContent>
  </Card>
</template>

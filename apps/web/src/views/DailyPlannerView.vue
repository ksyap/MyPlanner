<script setup lang="ts">
import { computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Calendar, ChevronLeft, ChevronRight, Printer } from 'lucide-vue-next';
import { addDaysISO, formatDisplayDate, isValidISODate, todayMYT } from '@myplanner/shared';
import { useDailyPlannerStore } from '@/stores/daily-planner.store';
import { useToast } from '@/composables/useToast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import TopPrioritiesCard from '@/components/daily/TopPrioritiesCard.vue';
import TimeBlocksCard from '@/components/daily/TimeBlocksCard.vue';
import TaskListCard from '@/components/daily/TaskListCard.vue';
import HighlightsAndCarryoverCard from '@/components/daily/HighlightsAndCarryoverCard.vue';

const route = useRoute();
const router = useRouter();
const store = useDailyPlannerStore();
const toast = useToast();

const todayDate = computed(() => todayMYT());

const resolvedDate = computed(() => {
  const param = typeof route.params.date === 'string' ? route.params.date : '';
  if (param && isValidISODate(param)) return param;
  return todayDate.value;
});

const isToday = computed(() => resolvedDate.value === todayDate.value);
const fullDisplayDate = computed(() => formatDisplayDate(resolvedDate.value));

watch(
  resolvedDate,
  async (date) => {
    try {
      await store.loadDay(date);
    } catch (err) {
      toast.error('Failed to load daily planner', err instanceof Error ? err.message : undefined);
    }
  },
  { immediate: true },
);

function goToDate(date: string) {
  if (!isValidISODate(date)) return;
  if (date === todayDate.value) {
    void router.push('/today');
  } else {
    void router.push(`/day/${date}`);
  }
}

function handleDateInput(event: Event) {
  const value = (event.target as HTMLInputElement).value;
  if (isValidISODate(value)) {
    goToDate(value);
  }
}

function printPage() {
  window.print();
}
</script>

<template>
  <div class="space-y-6">
    <!-- Daily Header & Date Navigation -->
    <header
      class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-border/80 pb-5"
    >
      <div class="space-y-1.5">
        <div class="flex items-center gap-2 flex-wrap">
          <Badge :variant="isToday ? 'default' : 'outline'" class="font-mono text-[11px]">
            {{ isToday ? 'Today · MYT' : resolvedDate }}
          </Badge>
          <Badge variant="secondary" class="font-mono text-[11px] tabular-nums">
            {{ store.completionStats.completed }} / {{ store.completionStats.total }} tasks done
            ({{ store.completionStats.percent }}%)
          </Badge>
        </div>
        <h2 class="font-editorial text-3xl sm:text-4xl font-medium tracking-tight">
          {{ fullDisplayDate }}
        </h2>
      </div>

      <div class="no-print flex flex-wrap items-center gap-2">
        <div class="inline-flex items-center rounded-lg border border-border bg-card p-0.5">
          <Button
            variant="ghost"
            size="icon-sm"
            type="button"
            aria-label="Previous day"
            @click="goToDate(addDaysISO(resolvedDate, -1))"
          >
            <ChevronLeft class="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            type="button"
            class="text-xs px-2.5"
            :disabled="isToday"
            @click="goToDate(todayDate)"
          >
            Today
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            type="button"
            aria-label="Next day"
            @click="goToDate(addDaysISO(resolvedDate, 1))"
          >
            <ChevronRight class="size-4" />
          </Button>
        </div>

        <label class="relative inline-flex items-center">
          <Calendar class="size-3.5 text-muted-foreground absolute left-2.5 pointer-events-none" />
          <input
            type="date"
            aria-label="Jump to date"
            :value="resolvedDate"
            class="h-9 rounded-lg border border-border bg-card pl-8 pr-2.5 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            @change="handleDateInput"
          />
        </label>

        <Button variant="outline" size="sm" type="button" @click="printPage">
          <Printer class="size-3.5" />
          <span class="hidden sm:inline">Print Day</span>
        </Button>
      </div>
    </header>

    <!-- Subtle Progress Bar -->
    <div class="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
      <div
        class="h-full rounded-full bg-primary transition-all duration-300"
        :style="{ width: `${store.completionStats.percent}%` }"
      />
    </div>

    <!-- Loading Skeleton -->
    <div v-if="store.loading && store.tasks.length === 0 && store.timeBlocks.length === 0" class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div class="lg:col-span-7 space-y-6">
        <Skeleton class="h-48 w-full rounded-xl" />
        <Skeleton class="h-72 w-full rounded-xl" />
      </div>
      <div class="lg:col-span-5 space-y-6">
        <Skeleton class="h-64 w-full rounded-xl" />
        <Skeleton class="h-64 w-full rounded-xl" />
      </div>
    </div>

    <!-- 2-Column Tactile Daily Grid -->
    <div v-else class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div class="lg:col-span-7 space-y-6">
        <TopPrioritiesCard />
        <TaskListCard />
      </div>
      <div class="lg:col-span-5 space-y-6">
        <TimeBlocksCard />
        <HighlightsAndCarryoverCard @navigate-date="goToDate" />
      </div>
    </div>
  </div>
</template>

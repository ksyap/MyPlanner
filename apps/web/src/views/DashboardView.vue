<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CalendarDays,
  Compass,
  Eye,
  EyeOff,
  Flag,
  RotateCcw,
  SlidersHorizontal,
  Wallet,
} from 'lucide-vue-next';
import {
  DASHBOARD_WIDGET_LABELS,
  DEFAULT_DASHBOARD_LAYOUT,
  formatDisplayDate,
  formatMYR,
  getDailyAffirmation,
  getMYTGreeting,
  isValidISODate,
  normalizeDashboardLayout,
  todayMYT,
  type CreateTaskInput,
  type CreateTimeBlockInput,
  type DashboardWidgetConfig,
  type DashboardWidgetId,
  type Task,
  type UpdateTimeBlockInput,
  type UpsertJournalEntryInput,
} from '@myplanner/shared';
import { useAppStore } from '@/stores/app.store';
import { useAuthStore } from '@/stores/auth.store';
import { useDashboardStore } from '@/stores/dashboard.store';
import { useSettingsStore } from '@/stores/settings.store';
import { useToast } from '@/composables/useToast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import WeeklyStripNav from '@/components/today/WeeklyStripNav.vue';
import TodayExecutionCard from '@/components/today/TodayExecutionCard.vue';
import TodayWeeklyHabitGrid from '@/components/today/TodayWeeklyHabitGrid.vue';
import PomodoroFocusCard from '@/components/today/PomodoroFocusCard.vue';
import DailyReflectionPreviewCard from '@/components/today/DailyReflectionPreviewCard.vue';
import { cn } from '@/lib/utils';

const route = useRoute();
const router = useRouter();
const appStore = useAppStore();
const authStore = useAuthStore();
const settingsStore = useSettingsStore();
const dashboardStore = useDashboardStore();
const toast = useToast();

const customizeOpen = ref(false);
const savingLayout = ref(false);
const seedingHabits = ref(false);

const todayDate = computed(() => todayMYT());

const selectedDate = computed(() => {
  const q = typeof route.query.date === 'string' ? route.query.date : '';
  if (q && isValidISODate(q)) return q;
  return dashboardStore.activeDate || appStore.currentDateMYT;
});

const isViewingToday = computed(() => selectedDate.value === todayDate.value);

const greeting = computed(() => {
  const base = getMYTGreeting();
  const name = settingsStore.settings?.displayName || authStore.user?.displayName;
  return name ? `${base}, ${name}` : base;
});

const displayDate = computed(() => formatDisplayDate(selectedDate.value));

const affirmation = computed(
  () =>
    settingsStore.settings?.customAffirmation?.trim() ||
    getDailyAffirmation(selectedDate.value),
);

const orderedLayout = computed<DashboardWidgetConfig[]>(() =>
  normalizeDashboardLayout(settingsStore.settings?.dashboardLayout),
);

const visibleWidgets = computed(() => orderedLayout.value.filter((w) => w.visible));

const budgetUsagePercent = computed(() => {
  const f = dashboardStore.summary?.finance;
  if (!f || f.budgetLimitSen <= 0) return 0;
  return Math.round((f.expenseSen / f.budgetLimitSen) * 100);
});

function isAlwaysFullWidget(id: DashboardWidgetId): boolean {
  return id === 'priorities' || id === 'habits';
}

const widgetSpanMap = computed<Record<string, 'full' | 'half'>>(() => {
  const spans: Record<string, 'full' | 'half'> = {};
  const list = visibleWidgets.value;
  let i = 0;

  while (i < list.length) {
    const current = list[i]!;
    if (isAlwaysFullWidget(current.id)) {
      spans[current.id] = 'full';
      i += 1;
      continue;
    }

    const next = list[i + 1];
    if (next && !isAlwaysFullWidget(next.id)) {
      spans[current.id] = 'half';
      spans[next.id] = 'half';
      i += 2;
    } else {
      spans[current.id] = 'full';
      i += 1;
    }
  }

  return spans;
});

function widgetColSpanClass(id: DashboardWidgetId): string {
  return widgetSpanMap.value[id] === 'full' ? 'lg:col-span-2' : 'lg:col-span-1';
}

async function selectDate(nextDate: string) {
  if (!isValidISODate(nextDate)) return;
  const targetQuery = nextDate === todayDate.value ? {} : { date: nextDate };
  await router.replace({ path: '/', query: targetQuery });
  if (dashboardStore.activeDate !== nextDate || !dashboardStore.summary) {
    try {
      await dashboardStore.loadSummary(nextDate);
    } catch (err) {
      toast.error('Could not load date', err instanceof Error ? err.message : undefined);
    }
  }
}

watch(
  () => (typeof route.query.date === 'string' ? route.query.date : ''),
  async (queryDate) => {
    const target = queryDate && isValidISODate(queryDate) ? queryDate : todayDate.value;
    try {
      await dashboardStore.loadSummary(target);
    } catch (err) {
      toast.error('Could not load Today view', err instanceof Error ? err.message : undefined);
    }
  },
  { immediate: true },
);

async function persistLayout(next: DashboardWidgetConfig[]) {
  const normalized = next.map((item, idx) => ({ ...item, order: idx }));
  savingLayout.value = true;
  try {
    await settingsStore.updateSettings({ dashboardLayout: normalized });
  } catch (err) {
    toast.error('Could not save layout', err instanceof Error ? err.message : undefined);
  } finally {
    savingLayout.value = false;
  }
}

async function toggleWidgetVisibility(id: DashboardWidgetId) {
  const next = orderedLayout.value.map((w) =>
    w.id === id ? { ...w, visible: !w.visible } : { ...w },
  );
  await persistLayout(next);
}

async function moveWidget(index: number, delta: -1 | 1) {
  const target = index + delta;
  if (target < 0 || target >= orderedLayout.value.length) return;
  const copy = orderedLayout.value.map((w) => ({ ...w }));
  const [moved] = copy.splice(index, 1);
  if (!moved) return;
  copy.splice(target, 0, moved);
  await persistLayout(copy);
}

async function resetLayout() {
  await persistLayout(DEFAULT_DASHBOARD_LAYOUT.map((w) => ({ ...w })));
  toast.success('Today layout reset');
}

async function handleAddTask(input: CreateTaskInput) {
  try {
    await dashboardStore.addTask(input);
  } catch (err) {
    toast.error('Could not add task', err instanceof Error ? err.message : undefined);
  }
}

async function handleToggleTask(task: Task) {
  try {
    await dashboardStore.toggleTaskStatus(task);
  } catch (err) {
    toast.error('Could not update task', err instanceof Error ? err.message : undefined);
  }
}

async function handleToggleTopPriority(task: Task) {
  try {
    await dashboardStore.toggleTopPriority(task);
  } catch (err) {
    toast.error('Could not update priority', err instanceof Error ? err.message : undefined);
  }
}

async function handleDeleteTask(id: string) {
  try {
    await dashboardStore.deleteTask(id);
    toast.push('Task deleted');
  } catch (err) {
    toast.error('Could not delete task', err instanceof Error ? err.message : undefined);
  }
}

async function handleCarryover() {
  try {
    const result = await dashboardStore.carryoverFromYesterday();
    toast.success(
      'Carried over from yesterday',
      `${result.movedCount} task(s) moved and ${result.promotedCount} priority item(s) added.`,
    );
  } catch (err) {
    toast.error('Carryover failed', err instanceof Error ? err.message : undefined);
  }
}

async function handleAddTimeBlock(input: CreateTimeBlockInput) {
  try {
    await dashboardStore.addTimeBlock(input);
  } catch (err) {
    toast.error('Could not add time block', err instanceof Error ? err.message : undefined);
  }
}

async function handleUpdateTimeBlock(blockId: string, input: UpdateTimeBlockInput) {
  try {
    await dashboardStore.updateTimeBlock(blockId, input);
  } catch (err) {
    toast.error('Could not update time block', err instanceof Error ? err.message : undefined);
  }
}

async function handleDeleteTimeBlock(blockId: string) {
  try {
    await dashboardStore.deleteTimeBlock(blockId);
    toast.push('Time block removed');
  } catch (err) {
    toast.error('Could not delete time block', err instanceof Error ? err.message : undefined);
  }
}

async function handleToggleHabit(habitId: string, date: string) {
  try {
    await dashboardStore.toggleHabitLog(habitId, date);
  } catch (err) {
    toast.error('Habit check-in failed', err instanceof Error ? err.message : undefined);
  }
}

async function handleSeedHabits() {
  seedingHabits.value = true;
  try {
    const created = await dashboardStore.seedStarterHabits();
    toast.success(
      created > 0 ? `Added ${created} starter habits` : 'Starter habits already present',
    );
  } catch (err) {
    toast.error('Could not load starter habits', err instanceof Error ? err.message : undefined);
  } finally {
    seedingHabits.value = false;
  }
}

async function handleSaveQuickReflection(input: UpsertJournalEntryInput) {
  try {
    await dashboardStore.saveQuickReflection(input);
    toast.success('Reflection saved', selectedDate.value);
  } catch (err) {
    toast.error('Could not save reflection', err instanceof Error ? err.message : undefined);
  }
}
</script>

<template>
  <div class="space-y-6">
    <!-- Hero Editorial Header & Context -->
    <section
      class="relative overflow-hidden rounded-2xl border border-border/80 bg-card bg-journal-dots p-5 sm:p-7"
    >
      <div class="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div class="space-y-2 max-w-2xl">
          <div class="flex flex-wrap items-center gap-2">
            <Badge :variant="isViewingToday ? 'default' : 'warm'" class="text-[11px] tabular-nums">
              {{ isViewingToday ? `Today · ${selectedDate}` : selectedDate }}
            </Badge>
            <Badge variant="outline" class="text-[11px]">
              Asia/Kuala_Lumpur · UTC+8
            </Badge>
          </div>

          <h2 class="font-editorial text-3xl sm:text-4xl font-medium tracking-tight text-foreground">
            {{ greeting }}.
          </h2>
          <p class="text-sm sm:text-base text-muted-foreground">
            {{ displayDate }}
          </p>
          <blockquote
            class="pt-1 border-l-2 border-primary/50 pl-3.5 text-sm sm:text-base italic font-editorial text-foreground/85"
          >
            “{{ affirmation }}”
          </blockquote>
        </div>

        <div class="flex flex-wrap items-center gap-2 no-print">
          <Button
            variant="outline"
            size="sm"
            type="button"
            @click="customizeOpen = !customizeOpen"
          >
            <SlidersHorizontal class="size-3.5" />
            <span>{{ customizeOpen ? 'Done' : 'Customize' }}</span>
          </Button>
          <Button as-child size="sm" variant="secondary">
            <RouterLink :to="`/day/${selectedDate}`">
              <span>Day Sheet</span>
              <ArrowRight class="size-3.5" />
            </RouterLink>
          </Button>
        </div>
      </div>

      <!-- Inline Widget Layout Customizer (Persisted in Settings) -->
      <div
        v-if="customizeOpen"
        class="no-print mt-5 pt-5 border-t border-border/80 space-y-3"
      >
        <div class="flex items-center justify-between gap-2">
          <p class="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Today Command Center Modules (Visibility &amp; Order)
          </p>
          <Button
            variant="ghost"
            size="sm"
            type="button"
            class="h-7 text-xs text-muted-foreground"
            :disabled="savingLayout"
            @click="resetLayout"
          >
            <RotateCcw class="size-3" />
            <span>Reset</span>
          </Button>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          <div
            v-for="(item, idx) in orderedLayout"
            :key="item.id"
            class="flex items-center justify-between gap-2 rounded-lg border border-border bg-background/90 px-3 py-2 text-xs"
          >
            <button
              type="button"
              class="inline-flex items-center gap-2 font-medium text-left truncate cursor-pointer"
              :class="item.visible ? 'text-foreground' : 'text-muted-foreground line-through'"
              :disabled="savingLayout"
              @click="toggleWidgetVisibility(item.id)"
            >
              <Eye v-if="item.visible" class="size-3.5 text-primary shrink-0" />
              <EyeOff v-else class="size-3.5 text-muted-foreground shrink-0" />
              <span class="truncate">{{ DASHBOARD_WIDGET_LABELS[item.id] }}</span>
            </button>

            <div class="flex items-center gap-0.5 shrink-0">
              <Button
                variant="ghost"
                size="icon-sm"
                type="button"
                class="size-6"
                :disabled="idx === 0 || savingLayout"
                aria-label="Move widget up"
                @click="moveWidget(idx, -1)"
              >
                <ArrowUp class="size-3" />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                type="button"
                class="size-6"
                :disabled="idx === orderedLayout.length - 1 || savingLayout"
                aria-label="Move widget down"
                @click="moveWidget(idx, 1)"
              >
                <ArrowDown class="size-3" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Weekly Strip Navigation -->
    <WeeklyStripNav :selected-date="selectedDate" @select-date="selectDate" />

    <!-- Loading Skeletons -->
    <div
      v-if="dashboardStore.loading && !dashboardStore.summary"
      class="grid grid-cols-1 lg:grid-cols-2 gap-5"
    >
      <Skeleton class="lg:col-span-2 h-72 w-full rounded-xl" />
      <Skeleton class="lg:col-span-2 h-60 w-full rounded-xl" />
      <Skeleton class="lg:col-span-1 h-52 w-full rounded-xl" />
      <Skeleton class="lg:col-span-1 h-52 w-full rounded-xl" />
    </div>

    <!-- Customizable Action & Summary Modules (Strictly Half or Full Width) -->
    <div
      v-else-if="dashboardStore.summary"
      class="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch"
    >
      <template v-for="widget in visibleWidgets" :key="widget.id">
        <!-- 1. Today's Priorities & Tasks + Time-Block Schedule -->
        <TodayExecutionCard
          v-if="widget.id === 'priorities'"
          :class="widgetColSpanClass(widget.id)"
          :active-date="dashboardStore.summary.date"
          :top-priorities="dashboardStore.summary.tasks.topPriorities"
          :all-tasks="dashboardStore.summary.tasks.allForDate"
          :time-blocks="dashboardStore.summary.timeBlocks"
          :today-completed="dashboardStore.summary.tasks.todayCompleted"
          :today-total="dashboardStore.summary.tasks.todayTotal"
          :yesterday-date="dashboardStore.summary.tasks.yesterdayDate"
          :yesterday-carryover-count="dashboardStore.summary.tasks.yesterdayCarryoverCount"
          :yesterday-incomplete-count="dashboardStore.summary.tasks.yesterdayIncompleteCount"
          :yesterday-queued-priorities-count="
            dashboardStore.summary.tasks.yesterdayQueuedPrioritiesCount
          "
          @add-task="handleAddTask"
          @toggle-task="handleToggleTask"
          @toggle-top-priority="handleToggleTopPriority"
          @delete-task="handleDeleteTask"
          @carryover="handleCarryover"
          @add-time-block="handleAddTimeBlock"
          @update-time-block="handleUpdateTimeBlock"
          @delete-time-block="handleDeleteTimeBlock"
        />

        <!-- 2. Interactive Weekly Habit Grid -->
        <TodayWeeklyHabitGrid
          v-else-if="widget.id === 'habits'"
          :class="widgetColSpanClass(widget.id)"
          :active-date="dashboardStore.summary.date"
          :week-dates="dashboardStore.summary.weekDates"
          :habits="dashboardStore.summary.habits.items"
          :completed-today="dashboardStore.summary.habits.completedToday"
          :total-active="dashboardStore.summary.habits.totalActive"
          :completion-rate-today="dashboardStore.summary.habits.completionRateToday"
          :is-completed="dashboardStore.isHabitCompleted"
          :seeding="seedingHabits"
          @toggle-log="handleToggleHabit"
          @seed-starters="handleSeedHabits"
        />

        <!-- 3. Focus Session (Pomodoro Tool) -->
        <PomodoroFocusCard
          v-else-if="widget.id === 'focus'"
          :class="widgetColSpanClass(widget.id)"
          :active-date="dashboardStore.summary.date"
          :tasks="dashboardStore.summary.tasks.allForDate"
          @toggle-task="handleToggleTask"
        />

        <!-- 4. Daily Reflection Preview & Journal Link -->
        <DailyReflectionPreviewCard
          v-else-if="widget.id === 'reflection'"
          :class="widgetColSpanClass(widget.id)"
          :reflection="dashboardStore.summary.reflection"
          @save-quick-reflection="handleSaveQuickReflection"
        />

        <!-- 5. Upcoming Events & Malaysian Holidays -->
        <Card
          v-else-if="widget.id === 'events'"
          :class="cn('flex flex-col', widgetColSpanClass(widget.id))"
        >
          <CardHeader class="flex-row items-start justify-between space-y-0 pb-3">
            <div class="space-y-0.5">
              <CardTitle class="flex items-center gap-2 text-sm">
                <CalendarDays class="size-4 text-primary" />
                <span>Upcoming Events &amp; Holidays</span>
              </CardTitle>
              <CardDescription class="text-xs">
                Next 14 days from {{ dashboardStore.summary.date }} · MYT
              </CardDescription>
            </div>
            <RouterLink to="/calendar" class="text-xs font-medium text-primary hover:underline">
              Calendar
            </RouterLink>
          </CardHeader>
          <CardContent class="flex-1 space-y-2">
            <div
              v-for="holiday in dashboardStore.summary.calendar.upcomingHolidays.slice(0, 3)"
              :key="holiday.id"
              class="flex items-center justify-between gap-2 rounded-lg bg-warm/12 px-2.5 py-2 text-xs"
            >
              <span class="flex items-center gap-1.5 font-medium text-warm truncate">
                <Flag class="size-3 shrink-0" />
                <span class="truncate">{{ holiday.name }}</span>
              </span>
              <span class="text-[11px] text-warm shrink-0 tabular-nums">{{ holiday.date }}</span>
            </div>

            <div
              v-for="evt in dashboardStore.summary.calendar.upcomingEvents.slice(0, 5)"
              :key="evt.occurrenceId"
              class="flex items-center justify-between gap-2 rounded-lg border border-border/70 px-2.5 py-2 text-xs"
            >
              <span class="flex items-center gap-2 min-w-0">
                <span
                  class="size-2 rounded-full shrink-0"
                  :style="{ backgroundColor: evt.color }"
                />
                <span class="truncate font-medium">{{ evt.title }}</span>
              </span>
              <span class="text-[11px] text-muted-foreground shrink-0 tabular-nums">
                {{ evt.startDate.slice(5) }}
                <template v-if="!evt.allDay && evt.startTime">· {{ evt.startTime }}</template>
              </span>
            </div>

            <p
              v-if="
                dashboardStore.summary.calendar.upcomingEvents.length === 0 &&
                dashboardStore.summary.calendar.upcomingHolidays.length === 0
              "
              class="text-xs text-muted-foreground py-4 text-center"
            >
              Your upcoming calendar is calm and open.
            </p>
          </CardContent>
        </Card>

        <!-- 6. Active Goal Progress -->
        <Card
          v-else-if="widget.id === 'goals'"
          :class="cn('flex flex-col', widgetColSpanClass(widget.id))"
        >
          <CardHeader class="flex-row items-start justify-between space-y-0 pb-3">
            <div class="space-y-0.5">
              <CardTitle class="flex items-center gap-2 text-sm">
                <Compass class="size-4 text-primary" />
                <span>Active Goal Progress</span>
              </CardTitle>
              <CardDescription class="text-xs">
                {{ dashboardStore.summary.goals.activeCount }} active ·
                {{ dashboardStore.summary.goals.completedCount }} completed · Q1–Q4 / 2027
              </CardDescription>
            </div>
            <RouterLink to="/goals" class="text-xs font-medium text-primary hover:underline">
              Goals
            </RouterLink>
          </CardHeader>
          <CardContent class="flex-1 space-y-2.5">
            <div
              v-for="goal in dashboardStore.summary.goals.highlights"
              :key="goal.id"
              class="space-y-1"
            >
              <div class="flex items-center justify-between gap-2 text-xs">
                <span class="truncate font-medium">{{ goal.title }}</span>
                <span class="text-[11px] text-muted-foreground shrink-0 tabular-nums">
                  {{ goal.progress }}%
                </span>
              </div>
              <div class="h-1.5 rounded-full bg-secondary overflow-hidden">
                <div
                  class="h-full rounded-full bg-primary transition-all duration-300"
                  :style="{ width: `${goal.progress}%` }"
                />
              </div>
            </div>

            <p
              v-if="dashboardStore.summary.goals.highlights.length === 0"
              class="text-xs text-muted-foreground py-4 text-center"
            >
              Set your 2027 annual, quarterly, and monthly goals to track milestones here.
            </p>
          </CardContent>
        </Card>

        <!-- 7. Current Month Financial Snapshot (MYR) -->
        <Card
          v-else-if="widget.id === 'finance'"
          :class="cn('flex flex-col', widgetColSpanClass(widget.id))"
        >
          <CardHeader class="flex-row items-start justify-between space-y-0 pb-3">
            <div class="space-y-0.5">
              <CardTitle class="flex items-center gap-2 text-sm">
                <Wallet class="size-4 text-primary" />
                <span>Financial Snapshot</span>
              </CardTitle>
              <CardDescription class="text-xs tabular-nums">
                {{ dashboardStore.summary.finance.month }} · MYR
              </CardDescription>
            </div>
            <RouterLink to="/finance" class="text-xs font-medium text-primary hover:underline">
              Finance
            </RouterLink>
          </CardHeader>
          <CardContent class="flex-1 flex flex-col justify-between space-y-4">
            <!-- Month-to-Date Spending vs Monthly Budget -->
            <div class="space-y-1.5">
              <div class="flex items-baseline justify-between gap-2 text-xs">
                <span class="text-muted-foreground">MTD Spending vs. Budget</span>
                <span
                  v-if="dashboardStore.summary.finance.budgetLimitSen > 0"
                  :class="
                    cn(
                      'font-medium tabular-nums',
                      budgetUsagePercent > 100
                        ? 'text-destructive'
                        : budgetUsagePercent >= 80
                          ? 'text-warm'
                          : 'text-foreground',
                    )
                  "
                >
                  {{ budgetUsagePercent }}%
                </span>
              </div>
              <div class="flex items-baseline justify-between gap-2 text-sm tabular-nums">
                <span class="font-semibold text-foreground">
                  {{ formatMYR(dashboardStore.summary.finance.expenseSen) }}
                </span>
                <span class="text-xs text-muted-foreground">
                  /
                  {{
                    dashboardStore.summary.finance.budgetLimitSen > 0
                      ? formatMYR(dashboardStore.summary.finance.budgetLimitSen)
                      : 'No budget cap'
                  }}
                </span>
              </div>
              <div class="h-2 rounded-full bg-secondary overflow-hidden">
                <div
                  :class="
                    cn(
                      'h-full rounded-full transition-all duration-300',
                      budgetUsagePercent > 100
                        ? 'bg-destructive'
                        : budgetUsagePercent >= 80
                          ? 'bg-warm'
                          : 'bg-primary',
                    )
                  "
                  :style="{
                    width: `${
                      dashboardStore.summary.finance.budgetLimitSen > 0
                        ? Math.min(100, budgetUsagePercent)
                        : 0
                    }%`,
                  }"
                />
              </div>
            </div>

            <!-- Net Savings & Income -->
            <div class="grid grid-cols-2 gap-3 pt-3 border-t border-border/60">
              <div>
                <p class="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  Net Savings
                </p>
                <p
                  :class="
                    cn(
                      'text-lg sm:text-xl font-semibold tabular-nums',
                      dashboardStore.summary.finance.netSavingsSen < 0
                        ? 'text-destructive'
                        : 'text-foreground',
                    )
                  "
                >
                  {{ formatMYR(dashboardStore.summary.finance.netSavingsSen) }}
                </p>
              </div>
              <div>
                <p class="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  Income
                </p>
                <p class="text-lg sm:text-xl font-semibold tabular-nums text-primary">
                  {{ formatMYR(dashboardStore.summary.finance.incomeSen) }}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </template>
    </div>
  </div>
</template>

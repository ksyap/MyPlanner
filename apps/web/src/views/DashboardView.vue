<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CalendarDays,
  Check,
  CheckSquare,
  Compass,
  Eye,
  EyeOff,
  Flag,
  Flame,
  RotateCcw,
  SlidersHorizontal,
  Star,
  Wallet,
} from 'lucide-vue-next';
import {
  DEFAULT_DASHBOARD_LAYOUT,
  formatDisplayDate,
  formatMYR,
  getDailyAffirmation,
  getMYTGreeting,
  type DashboardWidgetConfig,
  type DashboardWidgetId,
  type Task,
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
import { cn } from '@/lib/utils';

const appStore = useAppStore();
const authStore = useAuthStore();
const settingsStore = useSettingsStore();
const dashboardStore = useDashboardStore();
const toast = useToast();

const customizeOpen = ref(false);
const savingLayout = ref(false);

const WIDGET_LABELS: Record<DashboardWidgetId, string> = {
  priorities: "Today's Priorities & Tasks",
  events: 'Upcoming Events & Holidays',
  habits: 'Habit Check-in Summary',
  goals: 'Active Goal Progress',
  finance: 'Monthly Financial Snapshot (MYR)',
};

const activeDate = computed(() => dashboardStore.summary?.date ?? appStore.currentDateMYT);

const greeting = computed(() => {
  const base = getMYTGreeting();
  const name = settingsStore.settings?.displayName || authStore.user?.displayName;
  return name ? `${base}, ${name}` : base;
});

const displayDate = computed(() => formatDisplayDate(activeDate.value));

const affirmation = computed(
  () =>
    settingsStore.settings?.customAffirmation?.trim() ||
    getDailyAffirmation(activeDate.value),
);

const orderedLayout = computed<DashboardWidgetConfig[]>(() => {
  const saved = settingsStore.settings?.dashboardLayout;
  const base = saved && saved.length > 0 ? saved : DEFAULT_DASHBOARD_LAYOUT;
  return [...base].sort((a, b) => a.order - b.order);
});

const visibleWidgets = computed(() => orderedLayout.value.filter((w) => w.visible));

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
  toast.success('Dashboard layout reset');
}

async function handleToggleTask(task: Task) {
  try {
    await dashboardStore.toggleTaskStatus(task);
  } catch (err) {
    toast.error('Could not update task', err instanceof Error ? err.message : undefined);
  }
}

onMounted(async () => {
  try {
    await dashboardStore.loadSummary();
  } catch (err) {
    toast.error('Could not load dashboard', err instanceof Error ? err.message : undefined);
  }
});
</script>

<template>
  <div class="space-y-7">
    <!-- Hero Editorial Header -->
    <section
      class="relative overflow-hidden rounded-2xl border border-border/80 bg-card bg-journal-dots p-6 sm:p-8"
    >
      <div class="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div class="space-y-2.5 max-w-2xl">
          <div class="flex flex-wrap items-center gap-2">
            <Badge variant="default" class="font-mono text-[11px]">
              {{ activeDate }}
            </Badge>
            <Badge variant="outline" class="font-mono text-[11px]">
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
          <Button as-child size="sm">
            <RouterLink to="/today">
              <span>Plan Today</span>
              <ArrowRight class="size-3.5" />
            </RouterLink>
          </Button>
        </div>
      </div>

      <!-- Inline Widget Layout Customizer -->
      <div
        v-if="customizeOpen"
        class="no-print mt-6 pt-5 border-t border-border/80 space-y-3"
      >
        <div class="flex items-center justify-between gap-2">
          <p class="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Widget Visibility &amp; Order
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
              <span class="truncate">{{ WIDGET_LABELS[item.id] }}</span>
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

    <!-- Loading Skeletons -->
    <div
      v-if="dashboardStore.loading && !dashboardStore.summary"
      class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
    >
      <Skeleton v-for="n in 5" :key="n" class="h-52 w-full rounded-xl" />
    </div>

    <!-- Customizable Live Widgets Grid -->
    <div
      v-else-if="dashboardStore.summary"
      class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-stretch"
    >
      <template v-for="widget in visibleWidgets" :key="widget.id">
        <!-- 1. Today's Priorities & Tasks -->
        <Card v-if="widget.id === 'priorities'" class="flex flex-col">
          <CardHeader class="flex-row items-start justify-between space-y-0 pb-3">
            <div class="space-y-0.5">
              <CardTitle class="flex items-center gap-2 text-sm">
                <CheckSquare class="size-4 text-primary" />
                <span>Today's Priorities &amp; Tasks</span>
              </CardTitle>
              <CardDescription class="text-xs">
                {{ dashboardStore.summary.tasks.todayCompleted }} of
                {{ dashboardStore.summary.tasks.todayTotal }} completed
              </CardDescription>
            </div>
            <RouterLink to="/today" class="text-xs font-medium text-primary hover:underline">
              Open
            </RouterLink>
          </CardHeader>
          <CardContent class="flex-1 space-y-2">
            <div
              v-for="task in [
                ...dashboardStore.summary.tasks.topPriorities,
                ...dashboardStore.summary.tasks.upcomingIncomplete,
              ].slice(0, 5)"
              :key="task.id"
              class="flex items-center gap-2.5 rounded-lg border border-border/70 px-2.5 py-2 text-xs"
            >
              <button
                type="button"
                :class="
                  cn(
                    'flex size-4 shrink-0 items-center justify-center rounded border transition-colors cursor-pointer',
                    task.status === 'done'
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-input hover:border-primary',
                  )
                "
                @click="handleToggleTask(task)"
              >
                <Check v-if="task.status === 'done'" class="size-3" />
              </button>
              <Star v-if="task.isTopPriority" class="size-3 text-warm shrink-0" />
              <span
                :class="
                  cn('truncate flex-1', task.status === 'done' && 'line-through text-muted-foreground')
                "
              >
                {{ task.title }}
              </span>
            </div>

            <p
              v-if="dashboardStore.summary.tasks.todayTotal === 0"
              class="text-xs text-muted-foreground py-4 text-center"
            >
              No tasks scheduled for today yet.
            </p>
          </CardContent>
        </Card>

        <!-- 2. Upcoming Events & Malaysian Holidays -->
        <Card v-else-if="widget.id === 'events'" class="flex flex-col">
          <CardHeader class="flex-row items-start justify-between space-y-0 pb-3">
            <div class="space-y-0.5">
              <CardTitle class="flex items-center gap-2 text-sm">
                <CalendarDays class="size-4 text-primary" />
                <span>Upcoming Events &amp; Holidays</span>
              </CardTitle>
              <CardDescription class="text-xs">Next 14 days · MYT</CardDescription>
            </div>
            <RouterLink to="/calendar" class="text-xs font-medium text-primary hover:underline">
              Calendar
            </RouterLink>
          </CardHeader>
          <CardContent class="flex-1 space-y-2">
            <div
              v-for="holiday in dashboardStore.summary.calendar.upcomingHolidays.slice(0, 2)"
              :key="holiday.id"
              class="flex items-center justify-between gap-2 rounded-lg bg-warm/12 px-2.5 py-2 text-xs"
            >
              <span class="flex items-center gap-1.5 font-medium text-warm truncate">
                <Flag class="size-3 shrink-0" />
                <span class="truncate">{{ holiday.name }}</span>
              </span>
              <span class="font-mono text-[11px] text-warm shrink-0">{{ holiday.date }}</span>
            </div>

            <div
              v-for="evt in dashboardStore.summary.calendar.upcomingEvents.slice(0, 4)"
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
              <span class="font-mono text-[11px] text-muted-foreground shrink-0">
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

        <!-- 3. Habit Check-in Summary -->
        <Card v-else-if="widget.id === 'habits'" class="flex flex-col">
          <CardHeader class="flex-row items-start justify-between space-y-0 pb-3">
            <div class="space-y-0.5">
              <CardTitle class="flex items-center gap-2 text-sm">
                <Flame class="size-4 text-primary" />
                <span>Habit Check-in Summary</span>
              </CardTitle>
              <CardDescription class="text-xs">Daily &amp; weekly consistency</CardDescription>
            </div>
            <RouterLink to="/habits" class="text-xs font-medium text-primary hover:underline">
              Habits
            </RouterLink>
          </CardHeader>
          <CardContent class="flex-1 flex flex-col justify-between space-y-4">
            <div class="space-y-2">
              <div class="flex items-baseline justify-between">
                <span class="font-mono text-2xl font-medium tabular-nums">
                  {{ dashboardStore.summary.habits.completionRateToday }}%
                </span>
                <span class="text-xs text-muted-foreground font-mono">
                  {{ dashboardStore.summary.habits.completedToday }} /
                  {{ dashboardStore.summary.habits.totalActive }} today
                </span>
              </div>
              <div class="h-2 rounded-full bg-secondary overflow-hidden">
                <div
                  class="h-full rounded-full bg-primary transition-all duration-300"
                  :style="{ width: `${dashboardStore.summary.habits.completionRateToday}%` }"
                />
              </div>
            </div>
            <p class="text-xs text-muted-foreground">
              {{
                dashboardStore.summary.habits.totalActive === 0
                  ? 'Add daily or weekly habits in the Habit Tracker to build streaks.'
                  : 'Small daily votes build lasting momentum.'
              }}
            </p>
          </CardContent>
        </Card>

        <!-- 4. Active Goal Progress -->
        <Card v-else-if="widget.id === 'goals'" class="flex flex-col">
          <CardHeader class="flex-row items-start justify-between space-y-0 pb-3">
            <div class="space-y-0.5">
              <CardTitle class="flex items-center gap-2 text-sm">
                <Compass class="size-4 text-primary" />
                <span>Active Goal Progress</span>
              </CardTitle>
              <CardDescription class="text-xs">
                {{ dashboardStore.summary.goals.activeCount }} active ·
                {{ dashboardStore.summary.goals.completedCount }} completed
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
                <span class="font-mono text-[11px] text-muted-foreground shrink-0">
                  {{ goal.progress }}%
                </span>
              </div>
              <div class="h-1.5 rounded-full bg-secondary overflow-hidden">
                <div
                  class="h-full rounded-full bg-primary"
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

        <!-- 5. Current Month Financial Snapshot (MYR) -->
        <Card v-else-if="widget.id === 'finance'" class="flex flex-col">
          <CardHeader class="flex-row items-start justify-between space-y-0 pb-3">
            <div class="space-y-0.5">
              <CardTitle class="flex items-center gap-2 text-sm">
                <Wallet class="size-4 text-primary" />
                <span>Financial Snapshot</span>
              </CardTitle>
              <CardDescription class="text-xs font-mono">
                {{ dashboardStore.summary.finance.month }} · MYR
              </CardDescription>
            </div>
            <RouterLink to="/finance" class="text-xs font-medium text-primary hover:underline">
              Finance
            </RouterLink>
          </CardHeader>
          <CardContent class="flex-1 space-y-3">
            <div>
              <p class="text-[11px] uppercase tracking-wider text-muted-foreground">Net Savings</p>
              <p
                :class="
                  cn(
                    'font-mono text-2xl font-medium tabular-nums',
                    dashboardStore.summary.finance.netSavingsSen < 0
                      ? 'text-destructive'
                      : 'text-foreground',
                  )
                "
              >
                {{ formatMYR(dashboardStore.summary.finance.netSavingsSen) }}
              </p>
            </div>
            <div class="grid grid-cols-2 gap-2 pt-2 border-t border-border/60 text-xs">
              <div>
                <p class="text-muted-foreground">Income</p>
                <p class="font-mono font-medium tabular-nums text-primary">
                  {{ formatMYR(dashboardStore.summary.finance.incomeSen) }}
                </p>
              </div>
              <div>
                <p class="text-muted-foreground">Expenses</p>
                <p class="font-mono font-medium tabular-nums text-foreground">
                  {{ formatMYR(dashboardStore.summary.finance.expenseSen) }}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </template>
    </div>
  </div>
</template>

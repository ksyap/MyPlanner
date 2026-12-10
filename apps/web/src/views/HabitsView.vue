<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Pencil,
  Plus,
  Sparkles,
  Trophy,
} from 'lucide-vue-next';
import {
  addDaysISO,
  getWeekDatesISO,
  todayMYT,
  type CreateHabitInput,
  type Habit,
} from '@myplanner/shared';
import { useHabitsStore } from '@/stores/habits.store';
import { useToast } from '@/composables/useToast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import EmptyState from '@/components/shared/EmptyState.vue';
import HabitFormModal from '@/components/habits/HabitFormModal.vue';
import HabitHeatmap from '@/components/habits/HabitHeatmap.vue';
import HabitTrendChart from '@/components/habits/HabitTrendChart.vue';
import { cn } from '@/lib/utils';

const store = useHabitsStore();
const toast = useToast();

const activeTab = ref<'daily' | 'weekly' | 'insights'>('daily');
const weekAnchorDate = ref<string>(todayMYT());
const modalOpen = ref(false);
const editingHabit = ref<Habit | null>(null);
const saving = ref(false);
const seeding = ref(false);

const weekDates = computed(() => getWeekDatesISO(weekAnchorDate.value));
const WEEKDAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const summary = computed(() => {
  const total = store.habits.length;
  const doneToday = store.habits.filter((h) => h.stats.completedToday).length;
  const todayRate = total === 0 ? 0 : Math.round((doneToday / total) * 100);
  const topStreak = store.habits.reduce((max, h) => Math.max(max, h.stats.currentStreak), 0);
  const avg30 =
    total === 0
      ? 0
      : Math.round(store.habits.reduce((acc, h) => acc + h.stats.completionRate30d, 0) / total);
  return { total, doneToday, todayRate, topStreak, avg30 };
});

function openCreate() {
  editingHabit.value = null;
  modalOpen.value = true;
}

function openEdit(habit: Habit) {
  editingHabit.value = habit;
  modalOpen.value = true;
}

async function handleSave(payload: CreateHabitInput, existingId?: string) {
  saving.value = true;
  try {
    if (existingId) {
      await store.updateHabit(existingId, payload);
      toast.success('Habit updated');
    } else {
      await store.createHabit(payload);
      toast.success('Habit created');
    }
    modalOpen.value = false;
  } catch (err) {
    toast.error('Failed to save habit', err instanceof Error ? err.message : undefined);
  } finally {
    saving.value = false;
  }
}

async function handleDelete(id: string) {
  try {
    await store.deleteHabit(id);
    modalOpen.value = false;
    toast.push('Habit deleted');
  } catch (err) {
    toast.error('Failed to delete habit', err instanceof Error ? err.message : undefined);
  }
}

async function handleToggle(habitId: string, date: string) {
  try {
    await store.toggleLog(habitId, date);
  } catch (err) {
    toast.error('Check-in failed', err instanceof Error ? err.message : undefined);
  }
}

async function handleSeedStarters() {
  seeding.value = true;
  try {
    const created = await store.seedStarterHabits();
    toast.success(
      created > 0 ? `Added ${created} starter habits` : 'Starter habits already present',
    );
  } catch (err) {
    toast.error('Failed to load starter habits', err instanceof Error ? err.message : undefined);
  } finally {
    seeding.value = false;
  }
}

onMounted(async () => {
  try {
    await store.fetchHabits();
  } catch (err) {
    toast.error('Could not load habits', err instanceof Error ? err.message : undefined);
  }
});
</script>

<template>
  <div class="space-y-6">
    <!-- Header -->
    <header class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div class="space-y-1">
        <h2 class="font-editorial text-3xl sm:text-4xl font-medium tracking-tight">
          Habit Tracker
        </h2>
        <p class="text-sm text-muted-foreground">
          Build calm, repeatable routines and track daily &amp; weekly streaks across 2027.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          type="button"
          :disabled="seeding"
          @click="handleSeedStarters"
        >
          <Sparkles class="size-3.5 text-warm" />
          <span>{{ seeding ? 'Loading…' : 'Starter Habits' }}</span>
        </Button>
        <Button size="sm" type="button" @click="openCreate">
          <Plus class="size-3.5" />
          <span>New Habit</span>
        </Button>
      </div>
    </header>

    <!-- Summary Metrics -->
    <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <Card>
        <CardContent class="p-4">
          <p class="text-xs text-muted-foreground">Today's Check-ins</p>
          <p class="font-mono text-2xl font-medium tabular-nums mt-0.5 text-primary">
            {{ summary.doneToday }} / {{ summary.total }}
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardContent class="p-4">
          <p class="text-xs text-muted-foreground">Today Rate</p>
          <p class="font-mono text-2xl font-medium tabular-nums mt-0.5">{{ summary.todayRate }}%</p>
        </CardContent>
      </Card>
      <Card>
        <CardContent class="p-4">
          <p class="text-xs text-muted-foreground">30-Day Consistency</p>
          <p class="font-mono text-2xl font-medium tabular-nums mt-0.5">{{ summary.avg30 }}%</p>
        </CardContent>
      </Card>
      <Card>
        <CardContent class="p-4">
          <p class="text-xs text-muted-foreground">Top Active Streak</p>
          <p class="font-mono text-2xl font-medium tabular-nums mt-0.5 text-warm">
            {{ summary.topStreak }}
          </p>
        </CardContent>
      </Card>
    </div>

    <!-- View Tabs -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="inline-flex rounded-lg border border-border bg-card p-0.5">
        <Button
          type="button"
          size="sm"
          :variant="activeTab === 'daily' ? 'default' : 'ghost'"
          class="h-8 px-3 text-xs"
          @click="activeTab = 'daily'"
        >
          Daily Checklist
        </Button>
        <Button
          type="button"
          size="sm"
          :variant="activeTab === 'weekly' ? 'default' : 'ghost'"
          class="h-8 px-3 text-xs"
          @click="activeTab = 'weekly'"
        >
          Weekly Grid
        </Button>
        <Button
          type="button"
          size="sm"
          :variant="activeTab === 'insights' ? 'default' : 'ghost'"
          class="h-8 px-3 text-xs"
          @click="activeTab = 'insights'"
        >
          Heatmap &amp; Trends
        </Button>
      </div>

      <span class="font-mono text-xs text-muted-foreground">
        Today (MYT): {{ store.referenceDate }}
      </span>
    </div>

    <!-- Loading -->
    <div v-if="store.loading && store.habits.length === 0" class="space-y-3">
      <Skeleton v-for="n in 4" :key="n" class="h-16 w-full rounded-xl" />
    </div>

    <!-- Empty State -->
    <EmptyState
      v-else-if="store.habits.length === 0"
      :icon="Flame"
      title="No habits tracked yet"
      description="Create your own custom routines or load our 7 curated starter habits (Morning walk, Exercise, Reading, Meditation, Posture, Water, English)."
    >
      <template #action>
        <div class="flex items-center gap-2">
          <Button size="sm" variant="outline" type="button" :disabled="seeding" @click="handleSeedStarters">
            <Sparkles class="size-3.5 text-warm" />
            <span>Load 7 Starter Habits</span>
          </Button>
          <Button size="sm" type="button" @click="openCreate">
            <Plus class="size-3.5" />
            <span>Create Custom</span>
          </Button>
        </div>
      </template>
    </EmptyState>

    <!-- 1. Daily Checklist Tab -->
    <div v-else-if="activeTab === 'daily'" class="space-y-2.5">
      <div
        v-for="habit in store.habits"
        :key="habit.id"
        class="group flex items-center gap-4 rounded-xl border border-border/80 bg-card p-4 transition-colors hover:border-primary/35"
      >
        <button
          type="button"
          :aria-label="
            store.isCompleted(habit.id, store.referenceDate)
              ? `Uncheck ${habit.name}`
              : `Check in ${habit.name}`
          "
          class="flex size-8 shrink-0 items-center justify-center rounded-full border-2 transition-all cursor-pointer"
          :style="
            store.isCompleted(habit.id, store.referenceDate)
              ? { backgroundColor: habit.color, borderColor: habit.color, color: '#FFFFFF' }
              : { borderColor: habit.color }
          "
          @click="handleToggle(habit.id, store.referenceDate)"
        >
          <Check v-if="store.isCompleted(habit.id, store.referenceDate)" class="size-4" />
        </button>

        <div class="flex-1 min-w-0 space-y-1">
          <div class="flex items-center gap-2 flex-wrap">
            <p
              :class="
                cn(
                  'text-sm font-semibold',
                  store.isCompleted(habit.id, store.referenceDate) && 'text-muted-foreground',
                )
              "
            >
              {{ habit.name }}
            </p>
            <Badge variant="secondary" class="text-[10px] py-0 px-1.5">
              {{ habit.frequencyType === 'daily' ? 'Daily' : `${habit.targetPerWeek}× / week` }}
            </Badge>
            <Badge variant="outline" class="text-[10px] py-0 px-1.5">{{ habit.category }}</Badge>
          </div>
          <p v-if="habit.description" class="text-xs text-muted-foreground truncate">
            {{ habit.description }}
          </p>
        </div>

        <div class="hidden sm:flex items-center gap-4 shrink-0 text-xs font-mono">
          <div class="text-right">
            <p class="flex items-center justify-end gap-1 text-warm font-semibold">
              <Flame class="size-3.5" />
              <span>
                {{ habit.stats.currentStreak }}{{ habit.stats.streakUnit === 'days' ? 'd' : 'w' }}
              </span>
            </p>
            <p class="text-[10px] text-muted-foreground flex items-center justify-end gap-0.5">
              <Trophy class="size-2.5" />
              <span>Best {{ habit.stats.bestStreak }}</span>
            </p>
          </div>

          <div class="w-16 text-right">
            <p class="font-medium">{{ habit.stats.completionRate30d }}%</p>
            <p class="text-[10px] text-muted-foreground">30d rate</p>
          </div>
        </div>

        <Button
          variant="ghost"
          size="icon-sm"
          type="button"
          aria-label="Edit habit"
          class="text-muted-foreground hover:text-foreground shrink-0"
          @click="openEdit(habit)"
        >
          <Pencil class="size-3.5" />
        </Button>
      </div>
    </div>

    <!-- 2. Weekly Grid Tab -->
    <Card v-else-if="activeTab === 'weekly'">
      <CardContent class="p-4 sm:p-6 space-y-4">
        <div class="flex items-center justify-between gap-2">
          <p class="font-mono text-xs text-muted-foreground">
            Week: {{ weekDates[0] }} → {{ weekDates[6] }}
          </p>
          <div class="inline-flex items-center rounded-lg border border-border p-0.5">
            <Button
              variant="ghost"
              size="icon-sm"
              type="button"
              aria-label="Previous week"
              @click="weekAnchorDate = addDaysISO(weekAnchorDate, -7)"
            >
              <ChevronLeft class="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              type="button"
              class="text-xs px-2.5"
              @click="weekAnchorDate = store.referenceDate"
            >
              This Week
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              type="button"
              aria-label="Next week"
              @click="weekAnchorDate = addDaysISO(weekAnchorDate, 7)"
            >
              <ChevronRight class="size-4" />
            </Button>
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-sm border-collapse min-w-[560px]">
            <thead>
              <tr class="border-b border-border text-xs text-muted-foreground">
                <th class="text-left py-2 pr-4 font-medium">Habit</th>
                <th
                  v-for="(d, idx) in weekDates"
                  :key="d"
                  class="text-center py-2 px-1 font-mono font-normal"
                  :class="{ 'text-primary font-semibold': d === store.referenceDate }"
                >
                  <div>{{ WEEKDAY_SHORT[idx] }}</div>
                  <div class="text-[11px]">{{ d.slice(8, 10) }}</div>
                </th>
                <th class="text-right py-2 pl-3 font-medium">Week</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border/70">
              <tr v-for="habit in store.habits" :key="habit.id">
                <td class="py-3 pr-4">
                  <div class="flex items-center gap-2">
                    <span
                      class="size-2.5 rounded-full shrink-0"
                      :style="{ backgroundColor: habit.color }"
                    />
                    <span class="font-medium truncate max-w-[180px]">{{ habit.name }}</span>
                  </div>
                </td>
                <td v-for="d in weekDates" :key="`${habit.id}-${d}`" class="py-2 px-1 text-center">
                  <button
                    type="button"
                    :aria-label="`${habit.name} on ${d}`"
                    class="inline-flex size-7 items-center justify-center rounded-lg border transition-colors cursor-pointer"
                    :style="
                      store.isCompleted(habit.id, d)
                        ? { backgroundColor: habit.color, borderColor: habit.color, color: '#FFFFFF' }
                        : undefined
                    "
                    :class="!store.isCompleted(habit.id, d) && 'border-input hover:border-primary/60'"
                    @click="handleToggle(habit.id, d)"
                  >
                    <Check v-if="store.isCompleted(habit.id, d)" class="size-3.5" />
                  </button>
                </td>
                <td class="py-2 pl-3 text-right font-mono text-xs text-muted-foreground tabular-nums">
                  {{ weekDates.filter((d) => store.isCompleted(habit.id, d)).length }} /
                  {{ habit.targetPerWeek }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>

    <!-- 3. Heatmap & Chart.js Trends Tab -->
    <div v-else class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <HabitHeatmap :habits="store.habits" :logs="store.logs" />
      <HabitTrendChart :trend="store.dailyTrend" />
    </div>

    <HabitFormModal
      :open="modalOpen"
      :initial-habit="editingHabit"
      :saving="saving"
      @close="modalOpen = false"
      @save="handleSave"
      @delete="handleDelete"
    />
  </div>
</template>

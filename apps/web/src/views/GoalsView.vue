<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { Compass, Plus } from 'lucide-vue-next';
import type {
  CreateGoalInput,
  Goal,
  GoalCategory,
  GoalHorizon,
  GoalStatus,
} from '@myplanner/shared';
import { useGoalsStore } from '@/stores/goals.store';
import { useToast } from '@/composables/useToast';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import EmptyState from '@/components/shared/EmptyState.vue';
import GoalCard from '@/components/goals/GoalCard.vue';
import GoalFormModal from '@/components/goals/GoalFormModal.vue';

const store = useGoalsStore();
const toast = useToast();

const horizonFilter = ref<'all' | GoalHorizon>('all');
const categoryFilter = ref<'all' | GoalCategory>('all');
const statusFilter = ref<'all' | GoalStatus>('all');

const modalOpen = ref(false);
const editingGoal = ref<Goal | null>(null);
const saving = ref(false);

const filteredGoals = computed(() => {
  return store.goals.filter((g) => {
    if (horizonFilter.value !== 'all' && g.horizon !== horizonFilter.value) return false;
    if (categoryFilter.value !== 'all' && g.category !== categoryFilter.value) return false;
    if (statusFilter.value !== 'all' && g.status !== statusFilter.value) return false;
    return true;
  });
});

const summaryStats = computed(() => {
  const total = store.goals.length;
  const completed = store.goals.filter((g) => g.status === 'completed').length;
  const inProgress = store.goals.filter((g) => g.status === 'in_progress').length;
  const avg =
    total === 0
      ? 0
      : Math.round(store.goals.reduce((acc, g) => acc + g.progress, 0) / total);
  return { total, completed, inProgress, avg };
});

function openCreate() {
  editingGoal.value = null;
  modalOpen.value = true;
}

function openEdit(goal: Goal) {
  editingGoal.value = goal;
  modalOpen.value = true;
}

async function handleSave(payload: CreateGoalInput, existingId?: string) {
  saving.value = true;
  try {
    if (existingId) {
      await store.updateGoal(existingId, payload);
      toast.success('Goal updated');
    } else {
      await store.createGoal(payload);
      toast.success('Goal created');
    }
    modalOpen.value = false;
  } catch (err) {
    toast.error('Failed to save goal', err instanceof Error ? err.message : undefined);
  } finally {
    saving.value = false;
  }
}

async function handleDelete(id: string) {
  try {
    await store.deleteGoal(id);
    modalOpen.value = false;
    toast.push('Goal deleted');
  } catch (err) {
    toast.error('Failed to delete goal', err instanceof Error ? err.message : undefined);
  }
}

onMounted(async () => {
  try {
    await store.fetchGoals();
  } catch (err) {
    toast.error('Could not load goals', err instanceof Error ? err.message : undefined);
  }
});
</script>

<template>
  <div class="space-y-6">
    <!-- Header -->
    <header class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div class="space-y-1">
        <h2 class="font-editorial text-3xl sm:text-4xl font-medium tracking-tight">
          2027 Goals &amp; Resolutions
        </h2>
        <p class="text-sm text-muted-foreground">
          Align your Annual (2027), Quarterly (Q1–Q4), and Monthly milestones across life pillars.
        </p>
      </div>
      <Button size="sm" type="button" @click="openCreate">
        <Plus class="size-3.5" />
        <span>New Goal</span>
      </Button>
    </header>

    <!-- Summary Strip -->
    <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <Card>
        <CardContent class="p-4">
          <p class="text-xs text-muted-foreground">Total Goals</p>
          <p class="font-mono text-2xl font-medium tabular-nums mt-0.5">{{ summaryStats.total }}</p>
        </CardContent>
      </Card>
      <Card>
        <CardContent class="p-4">
          <p class="text-xs text-muted-foreground">In Progress</p>
          <p class="font-mono text-2xl font-medium tabular-nums mt-0.5 text-primary">
            {{ summaryStats.inProgress }}
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardContent class="p-4">
          <p class="text-xs text-muted-foreground">Completed</p>
          <p class="font-mono text-2xl font-medium tabular-nums mt-0.5">
            {{ summaryStats.completed }}
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardContent class="p-4">
          <p class="text-xs text-muted-foreground">Avg Progress</p>
          <p class="font-mono text-2xl font-medium tabular-nums mt-0.5">{{ summaryStats.avg }}%</p>
        </CardContent>
      </Card>
    </div>

    <!-- Filters -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="inline-flex rounded-lg border border-border bg-card p-0.5">
        <Button
          v-for="h in (['all', 'annual', 'quarterly', 'monthly'] as const)"
          :key="h"
          type="button"
          size="sm"
          :variant="horizonFilter === h ? 'default' : 'ghost'"
          class="h-8 px-3 text-xs capitalize"
          @click="horizonFilter = h"
        >
          {{ h === 'all' ? 'All Horizons' : h }}
        </Button>
      </div>

      <div class="flex items-center gap-2">
        <select
          v-model="categoryFilter"
          aria-label="Filter by category"
          class="h-9 rounded-lg border border-input bg-card px-2.5 text-xs capitalize"
        >
          <option value="all">All Categories</option>
          <option value="personal">Personal</option>
          <option value="health">Health</option>
          <option value="financial">Financial</option>
          <option value="learning">Learning</option>
          <option value="family">Family</option>
        </select>

        <select
          v-model="statusFilter"
          aria-label="Filter by status"
          class="h-9 rounded-lg border border-input bg-card px-2.5 text-xs"
        >
          <option value="all">All Status</option>
          <option value="not_started">Not Started</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
          <option value="paused">Paused</option>
        </select>
      </div>
    </div>

    <!-- Goals Grid -->
    <div v-if="store.loading && store.goals.length === 0" class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <Skeleton v-for="n in 4" :key="n" class="h-56 w-full rounded-xl" />
    </div>

    <div v-else-if="filteredGoals.length > 0" class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <GoalCard v-for="goal in filteredGoals" :key="goal.id" :goal="goal" @edit="openEdit" />
    </div>

    <EmptyState
      v-else
      :icon="Compass"
      :title="store.goals.length === 0 ? 'Define your 2027 direction' : 'No goals match these filters'"
      :description="
        store.goals.length === 0
          ? 'Start with 2–3 annual themes and break them into quarterly or monthly milestones.'
          : 'Try broadening your horizon, category, or status filter.'
      "
    >
      <template v-if="store.goals.length === 0" #action>
        <Button size="sm" type="button" @click="openCreate">
          <Plus class="size-3.5" />
          <span>Create First Goal</span>
        </Button>
      </template>
    </EmptyState>

    <GoalFormModal
      :open="modalOpen"
      :initial-goal="editingGoal"
      :saving="saving"
      @close="modalOpen = false"
      @save="handleSave"
      @delete="handleDelete"
    />
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, watch } from 'vue';
import { Trash2, X } from 'lucide-vue-next';
import type {
  CreateGoalInput,
  Goal,
  GoalCategory,
  GoalHorizon,
  GoalProgressMode,
  GoalStatus,
} from '@myplanner/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import ConfirmDialog from '@/components/shared/ConfirmDialog.vue';

const props = defineProps<{
  open: boolean;
  initialGoal?: Goal | null;
  saving?: boolean;
}>();

const emit = defineEmits<{
  close: [];
  save: [payload: CreateGoalInput, existingId?: string];
  delete: [id: string];
}>();

const confirmDeleteOpen = ref(false);

const MONTHS = [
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

const form = reactive({
  title: '',
  description: '',
  category: 'personal' as GoalCategory,
  horizon: 'annual' as GoalHorizon,
  quarter: 1,
  month: 1,
  startDate: '',
  targetDate: '',
  status: 'in_progress' as GoalStatus,
  progressMode: 'auto' as GoalProgressMode,
  manualProgress: 0,
  notes: '',
});

watch(
  () => [props.open, props.initialGoal] as const,
  ([isOpen, goal]) => {
    if (!isOpen) return;
    if (goal) {
      form.title = goal.title;
      form.description = goal.description;
      form.category = goal.category;
      form.horizon = goal.horizon;
      form.quarter = goal.quarter ?? 1;
      form.month = goal.month ?? 1;
      form.startDate = goal.startDate ?? '';
      form.targetDate = goal.targetDate ?? '';
      form.status = goal.status;
      form.progressMode = goal.progressMode;
      form.manualProgress = goal.manualProgress;
      form.notes = goal.notes;
    } else {
      form.title = '';
      form.description = '';
      form.category = 'personal';
      form.horizon = 'annual';
      form.quarter = 1;
      form.month = 1;
      form.startDate = '2027-01-01';
      form.targetDate = '2027-12-31';
      form.status = 'in_progress';
      form.progressMode = 'auto';
      form.manualProgress = 0;
      form.notes = '';
    }
  },
  { immediate: true },
);

function handleSubmit() {
  if (!form.title.trim()) return;
  const payload: CreateGoalInput = {
    title: form.title.trim(),
    description: form.description.trim(),
    category: form.category,
    horizon: form.horizon,
    year: 2027,
    quarter: form.horizon === 'quarterly' ? Number(form.quarter) : null,
    month: form.horizon === 'monthly' ? Number(form.month) : null,
    startDate: form.startDate || null,
    targetDate: form.targetDate || null,
    status: form.status,
    progressMode: form.progressMode,
    manualProgress: Number(form.manualProgress),
    notes: form.notes.trim(),
  };
  emit('save', payload, props.initialGoal?.id);
}

function handleConfirmedDelete() {
  confirmDeleteOpen.value = false;
  if (props.initialGoal) {
    emit('delete', props.initialGoal.id);
  }
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="props.open"
      role="dialog"
      aria-modal="true"
      class="no-print fixed inset-0 z-50 flex items-center justify-center bg-foreground/30 backdrop-blur-[2px] p-4 overflow-y-auto"
      @click.self="emit('close')"
    >
      <div class="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-xl space-y-4 my-auto">
        <div class="flex items-center justify-between">
          <h3 class="font-editorial text-2xl font-medium">
            {{ props.initialGoal ? 'Edit Goal' : 'New 2027 Goal' }}
          </h3>
          <button
            type="button"
            aria-label="Close modal"
            class="text-muted-foreground hover:text-foreground cursor-pointer"
            @click="emit('close')"
          >
            <X class="size-4" />
          </button>
        </div>

        <form class="space-y-3.5" @submit.prevent="handleSubmit">
          <div class="space-y-1.5">
            <Label for="goal-title">Goal Title</Label>
            <Input
              id="goal-title"
              v-model="form.title"
              type="text"
              placeholder="e.g. Run a half-marathon, Build RM 30,000 savings buffer"
              required
            />
          </div>

          <div class="space-y-1.5">
            <Label for="goal-desc">Why It Matters</Label>
            <Textarea
              id="goal-desc"
              v-model="form.description"
              placeholder="Describe the outcome and motivation…"
              class="min-h-[68px]"
            />
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div class="space-y-1">
              <Label for="goal-category">Category</Label>
              <select
                id="goal-category"
                v-model="form.category"
                class="flex h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm capitalize"
              >
                <option value="personal">Personal</option>
                <option value="health">Health</option>
                <option value="financial">Financial</option>
                <option value="learning">Learning</option>
                <option value="family">Family</option>
              </select>
            </div>

            <div class="space-y-1">
              <Label for="goal-horizon">Horizon</Label>
              <select
                id="goal-horizon"
                v-model="form.horizon"
                class="flex h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm"
              >
                <option value="annual">Annual (2027)</option>
                <option value="quarterly">Quarterly (Q1–Q4)</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>

            <div class="space-y-1">
              <Label for="goal-status">Status</Label>
              <select
                id="goal-status"
                v-model="form.status"
                class="flex h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm"
              >
                <option value="not_started">Not Started</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="paused">Paused</option>
              </select>
            </div>
          </div>

          <div v-if="form.horizon === 'quarterly'" class="space-y-1">
            <Label for="goal-quarter">Quarter (2027)</Label>
            <select
              id="goal-quarter"
              v-model.number="form.quarter"
              class="flex h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm"
            >
              <option :value="1">Q1 (Jan – Mar 2027)</option>
              <option :value="2">Q2 (Apr – Jun 2027)</option>
              <option :value="3">Q3 (Jul – Sep 2027)</option>
              <option :value="4">Q4 (Oct – Dec 2027)</option>
            </select>
          </div>

          <div v-if="form.horizon === 'monthly'" class="space-y-1">
            <Label for="goal-month">Month (2027)</Label>
            <select
              id="goal-month"
              v-model.number="form.month"
              class="flex h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm"
            >
              <option v-for="(m, idx) in MONTHS" :key="m" :value="idx + 1">
                {{ m }} 2027
              </option>
            </select>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div class="space-y-1">
              <Label for="goal-start">Start Date</Label>
              <Input id="goal-start" v-model="form.startDate" type="date" class="text-xs tabular-nums" />
            </div>
            <div class="space-y-1">
              <Label for="goal-target">Target Date</Label>
              <Input id="goal-target" v-model="form.targetDate" type="date" class="text-xs tabular-nums" />
            </div>
          </div>

          <div class="rounded-xl border border-border/80 bg-muted/35 p-3 space-y-2.5">
            <div class="flex items-center justify-between gap-2">
              <Label for="goal-progress-mode">Progress Calculation</Label>
              <select
                id="goal-progress-mode"
                v-model="form.progressMode"
                class="h-8 rounded-lg border border-input bg-background px-2 text-xs"
              >
                <option value="auto">Auto from milestones</option>
                <option value="manual">Manual percentage</option>
              </select>
            </div>
            <div v-if="form.progressMode === 'manual'" class="space-y-1">
              <div class="flex justify-between text-xs tabular-nums">
                <span class="text-muted-foreground">Manual Progress</span>
                <span>{{ form.manualProgress }}%</span>
              </div>
              <input
                v-model.number="form.manualProgress"
                type="range"
                min="0"
                max="100"
                step="5"
                class="w-full accent-primary"
              />
            </div>
          </div>

          <div class="space-y-1">
            <Label for="goal-notes">Notes</Label>
            <Textarea
              id="goal-notes"
              v-model="form.notes"
              placeholder="Reflections, obstacles, or key metrics…"
              class="min-h-[60px]"
            />
          </div>

          <div class="flex items-center justify-between pt-2">
            <Button
              v-if="props.initialGoal"
              type="button"
              variant="ghost"
              size="sm"
              class="text-destructive hover:text-destructive hover:bg-destructive/10"
              @click="confirmDeleteOpen = true"
            >
              <Trash2 class="size-3.5" />
              <span>Delete</span>
            </Button>
            <span v-else />

            <div class="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" @click="emit('close')">Cancel</Button>
              <Button type="submit" size="sm" :disabled="props.saving">
                {{ props.saving ? 'Saving…' : props.initialGoal ? 'Save Goal' : 'Create Goal' }}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>

    <ConfirmDialog
      :open="confirmDeleteOpen"
      title="Delete goal?"
      :description="
        props.initialGoal
          ? `Permanently delete '${props.initialGoal.title}' and all of its milestones?`
          : undefined
      "
      confirm-label="Delete"
      @cancel="confirmDeleteOpen = false"
      @confirm="handleConfirmedDelete"
    />
  </Teleport>
</template>

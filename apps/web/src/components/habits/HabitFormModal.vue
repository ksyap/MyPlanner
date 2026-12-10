<script setup lang="ts">
import { reactive, ref, watch } from 'vue';
import { Trash2, X } from 'lucide-vue-next';
import {
  HABIT_COLORS,
  type CreateHabitInput,
  type Habit,
  type HabitFrequency,
} from '@myplanner/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import ConfirmDialog from '@/components/shared/ConfirmDialog.vue';

const props = defineProps<{
  open: boolean;
  initialHabit?: Habit | null;
  saving?: boolean;
}>();

const emit = defineEmits<{
  close: [];
  save: [payload: CreateHabitInput, existingId?: string];
  delete: [id: string];
}>();

const confirmDeleteOpen = ref(false);

const form = reactive({
  name: '',
  description: '',
  category: 'Health',
  color: '#2E5E4E',
  frequencyType: 'daily' as HabitFrequency,
  targetPerWeek: 7,
});

watch(
  () => [props.open, props.initialHabit] as const,
  ([isOpen, habit]) => {
    if (!isOpen) return;
    if (habit) {
      form.name = habit.name;
      form.description = habit.description;
      form.category = habit.category;
      form.color = habit.color;
      form.frequencyType = habit.frequencyType;
      form.targetPerWeek = habit.targetPerWeek;
    } else {
      form.name = '';
      form.description = '';
      form.category = 'Health';
      form.color = '#2E5E4E';
      form.frequencyType = 'daily';
      form.targetPerWeek = 7;
    }
  },
  { immediate: true },
);

function handleSubmit() {
  if (!form.name.trim()) return;
  const payload: CreateHabitInput = {
    name: form.name.trim(),
    description: form.description.trim(),
    category: form.category.trim() || 'Health',
    color: form.color,
    icon: 'check-circle',
    frequencyType: form.frequencyType,
    targetPerWeek: form.frequencyType === 'daily' ? 7 : Number(form.targetPerWeek),
  };
  emit('save', payload, props.initialHabit?.id);
}

function handleConfirmedDelete() {
  confirmDeleteOpen.value = false;
  if (props.initialHabit) {
    emit('delete', props.initialHabit.id);
  }
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="props.open"
      role="dialog"
      aria-modal="true"
      class="no-print fixed inset-0 z-50 flex items-center justify-center bg-foreground/30 backdrop-blur-[2px] p-4"
      @click.self="emit('close')"
    >
      <div class="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl space-y-4">
        <div class="flex items-center justify-between">
          <h3 class="font-editorial text-2xl font-medium">
            {{ props.initialHabit ? 'Edit Habit' : 'New Habit' }}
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
            <Label for="habit-name">Habit Name</Label>
            <Input
              id="habit-name"
              v-model="form.name"
              type="text"
              placeholder="e.g. Morning walk, Reading, Water intake"
              required
            />
          </div>

          <div class="space-y-1.5">
            <Label for="habit-desc">Description (optional)</Label>
            <Textarea
              id="habit-desc"
              v-model="form.description"
              placeholder="Small cue or definition of done…"
              class="min-h-[64px]"
            />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div class="space-y-1">
              <Label for="habit-cat">Category</Label>
              <Input id="habit-cat" v-model="form.category" type="text" placeholder="Health" />
            </div>

            <div class="space-y-1">
              <Label for="habit-freq">Frequency</Label>
              <select
                id="habit-freq"
                v-model="form.frequencyType"
                class="flex h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm"
              >
                <option value="daily">Daily</option>
                <option value="weekly">X times / week</option>
              </select>
            </div>
          </div>

          <div v-if="form.frequencyType === 'weekly'" class="space-y-1">
            <Label for="habit-target">Weekly Target (days per week)</Label>
            <select
              id="habit-target"
              v-model.number="form.targetPerWeek"
              class="flex h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm"
            >
              <option v-for="n in 6" :key="n" :value="n">{{ n }} times per week</option>
            </select>
          </div>

          <div class="space-y-1.5">
            <Label>Accent Colour</Label>
            <div class="flex items-center gap-2">
              <button
                v-for="swatch in HABIT_COLORS"
                :key="swatch"
                type="button"
                class="size-6 rounded-full transition-transform cursor-pointer"
                :class="form.color === swatch ? 'scale-110 ring-2 ring-offset-2 ring-foreground' : 'opacity-80 hover:opacity-100'"
                :style="{ backgroundColor: swatch }"
                :aria-label="`Select color ${swatch}`"
                @click="form.color = swatch"
              />
            </div>
          </div>

          <div class="flex items-center justify-between pt-2">
            <Button
              v-if="props.initialHabit"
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
                {{ props.saving ? 'Saving…' : props.initialHabit ? 'Save Habit' : 'Create Habit' }}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>

    <ConfirmDialog
      :open="confirmDeleteOpen"
      title="Delete habit?"
      :description="
        props.initialHabit
          ? `Permanently delete '${props.initialHabit.name}' and its check-in history?`
          : undefined
      "
      confirm-label="Delete"
      @cancel="confirmDeleteOpen = false"
      @confirm="handleConfirmedDelete"
    />
  </Teleport>
</template>

<script setup lang="ts">
import { reactive, ref, watch } from 'vue';
import { Trash2, X } from 'lucide-vue-next';
import {
  EVENT_CATEGORY_PRESETS,
  REMINDER_OFFSET_OPTIONS,
  type CalendarEvent,
  type CreateEventInput,
  type RecurrenceRule,
} from '@myplanner/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import ConfirmDialog from '@/components/shared/ConfirmDialog.vue';

const props = defineProps<{
  open: boolean;
  initialEvent?: CalendarEvent | null;
  defaultDate?: string;
  saving?: boolean;
}>();

const emit = defineEmits<{
  close: [];
  save: [payload: CreateEventInput, existingId?: string];
  delete: [id: string];
}>();

const confirmDeleteOpen = ref(false);
const validationError = ref('');

const form = reactive({
  title: '',
  description: '',
  category: 'Personal',
  color: '#2E5E4E',
  startDate: '2027-01-01',
  endDate: '2027-01-01',
  startTime: '09:00',
  endTime: '10:00',
  allDay: true,
  recurrence: 'none' as RecurrenceRule,
  recurrenceUntil: '',
  reminderMinutes: '' as string,
  location: '',
});

watch(
  () => [props.open, props.initialEvent, props.defaultDate] as const,
  ([isOpen, evt, fallbackDate]) => {
    if (!isOpen) return;
    validationError.value = '';
    if (evt) {
      form.title = evt.title;
      form.description = evt.description ?? '';
      form.category = evt.category;
      form.color = evt.color;
      form.startDate = evt.startDate;
      form.endDate = evt.endDate;
      form.startTime = evt.startTime ?? '09:00';
      form.endTime = evt.endTime ?? '10:00';
      form.allDay = evt.allDay;
      form.recurrence = evt.recurrence;
      form.recurrenceUntil = evt.recurrenceUntil ?? '';
      form.reminderMinutes = evt.reminderMinutes !== null ? String(evt.reminderMinutes) : '';
      form.location = evt.location ?? '';
    } else {
      const d = fallbackDate || '2027-01-01';
      form.title = '';
      form.description = '';
      form.category = 'Personal';
      form.color = '#2E5E4E';
      form.startDate = d;
      form.endDate = d;
      form.startTime = '09:00';
      form.endTime = '10:00';
      form.allDay = false;
      form.recurrence = 'none';
      form.recurrenceUntil = '';
      form.reminderMinutes = '30';
      form.location = '';
    }
  },
  { immediate: true },
);

function selectCategoryPreset(name: string, color: string) {
  form.category = name;
  form.color = color;
}

function handleSubmit() {
  validationError.value = '';
  if (!form.title.trim()) {
    validationError.value = 'Event title is required.';
    return;
  }
  if (form.endDate < form.startDate) {
    validationError.value = 'End date cannot be before start date.';
    return;
  }
  if (!form.allDay && form.startDate === form.endDate && form.endTime <= form.startTime) {
    validationError.value = 'End time must be after start time.';
    return;
  }

  const payload: CreateEventInput = {
    title: form.title.trim(),
    description: form.description.trim() || null,
    category: form.category,
    color: form.color,
    startDate: form.startDate,
    endDate: form.endDate,
    startTime: form.allDay ? null : form.startTime,
    endTime: form.allDay ? null : form.endTime,
    allDay: form.allDay,
    recurrence: form.recurrence,
    recurrenceUntil: form.recurrence === 'none' ? null : form.recurrenceUntil || null,
    reminderMinutes: form.reminderMinutes === '' ? null : Number(form.reminderMinutes),
    location: form.location.trim() || null,
  };

  emit('save', payload, props.initialEvent?.id);
}

function handleConfirmedDelete() {
  confirmDeleteOpen.value = false;
  if (props.initialEvent) {
    emit('delete', props.initialEvent.id);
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
            {{ props.initialEvent ? 'Edit Event' : 'New Calendar Event' }}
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
            <Label for="evt-title">Title</Label>
            <Input
              id="evt-title"
              v-model="form.title"
              type="text"
              placeholder="e.g. Dentist appointment, Family dinner"
              required
            />
          </div>

          <!-- Colour-coded Category Chips -->
          <div class="space-y-1.5">
            <Label>Category &amp; Colour</Label>
            <div class="flex flex-wrap gap-1.5">
              <button
                v-for="preset in EVENT_CATEGORY_PRESETS"
                :key="preset.name"
                type="button"
                class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-all cursor-pointer"
                :class="
                  form.category === preset.name
                    ? 'border-foreground bg-accent text-foreground'
                    : 'border-border bg-background text-muted-foreground hover:text-foreground'
                "
                @click="selectCategoryPreset(preset.name, preset.color)"
              >
                <span class="size-2.5 rounded-full" :style="{ backgroundColor: preset.color }" />
                <span>{{ preset.name }}</span>
              </button>
            </div>
          </div>

          <label class="inline-flex items-center gap-2 text-sm cursor-pointer select-none">
            <input
              v-model="form.allDay"
              type="checkbox"
              class="size-4 rounded border-input accent-primary"
            />
            <span>All-day event</span>
          </label>

          <div class="grid grid-cols-2 gap-3">
            <div class="space-y-1">
              <Label for="evt-start-date">Start Date</Label>
              <Input id="evt-start-date" v-model="form.startDate" type="date" class="text-xs tabular-nums" required />
            </div>
            <div class="space-y-1">
              <Label for="evt-end-date">End Date</Label>
              <Input id="evt-end-date" v-model="form.endDate" type="date" class="text-xs tabular-nums" required />
            </div>
          </div>

          <div v-if="!form.allDay" class="grid grid-cols-2 gap-3">
            <div class="space-y-1">
              <Label for="evt-start-time">Start Time</Label>
              <Input id="evt-start-time" v-model="form.startTime" type="time" class="text-xs tabular-nums" required />
            </div>
            <div class="space-y-1">
              <Label for="evt-end-time">End Time</Label>
              <Input id="evt-end-time" v-model="form.endTime" type="time" class="text-xs tabular-nums" required />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="space-y-1">
              <Label for="evt-recurrence">Repeats</Label>
              <select
                id="evt-recurrence"
                v-model="form.recurrence"
                class="flex h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm"
              >
                <option value="none">Does not repeat</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>

            <div class="space-y-1">
              <Label for="evt-reminder">Reminder</Label>
              <select
                id="evt-reminder"
                v-model="form.reminderMinutes"
                class="flex h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm"
              >
                <option
                  v-for="opt in REMINDER_OFFSET_OPTIONS"
                  :key="opt.label"
                  :value="opt.value === null ? '' : String(opt.value)"
                >
                  {{ opt.label }}
                </option>
              </select>
            </div>
          </div>

          <div v-if="form.recurrence !== 'none'" class="space-y-1">
            <Label for="evt-until">Repeat Until (optional)</Label>
            <Input
              id="evt-until"
              v-model="form.recurrenceUntil"
              type="date"
              class="text-xs tabular-nums"
            />
          </div>

          <div class="space-y-1">
            <Label for="evt-location">Location (optional)</Label>
            <Input
              id="evt-location"
              v-model="form.location"
              type="text"
              placeholder="e.g. Bangsar, Online Meet"
            />
          </div>

          <div class="space-y-1">
            <Label for="evt-desc">Notes</Label>
            <Textarea
              id="evt-desc"
              v-model="form.description"
              placeholder="Additional context or checklist…"
              class="min-h-[68px]"
            />
          </div>

          <p
            v-if="validationError"
            role="alert"
            class="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            {{ validationError }}
          </p>

          <div class="flex items-center justify-between pt-2">
            <Button
              v-if="props.initialEvent"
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
              <Button type="button" variant="outline" size="sm" @click="emit('close')">
                Cancel
              </Button>
              <Button type="submit" size="sm" :disabled="props.saving">
                {{ props.saving ? 'Saving…' : props.initialEvent ? 'Save Event' : 'Create Event' }}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>

    <ConfirmDialog
      :open="confirmDeleteOpen"
      title="Delete calendar event?"
      :description="
        props.initialEvent
          ? `Permanently delete '${props.initialEvent.title}'${props.initialEvent.recurrence !== 'none' ? ' and all its recurring occurrences' : ''}?`
          : undefined
      "
      confirm-label="Delete"
      @cancel="confirmDeleteOpen = false"
      @confirm="handleConfirmedDelete"
    />
  </Teleport>
</template>

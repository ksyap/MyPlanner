<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { Check, Clock, Pencil, Plus, Trash2 } from 'lucide-vue-next';
import { TIME_BLOCK_CATEGORIES, type DailyTimeBlock } from '@myplanner/shared';
import { useDailyPlannerStore } from '@/stores/daily-planner.store';
import { useToast } from '@/composables/useToast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import EmptyState from '@/components/shared/EmptyState.vue';
import ConfirmDialog from '@/components/shared/ConfirmDialog.vue';
import { cn } from '@/lib/utils';

const store = useDailyPlannerStore();
const toast = useToast();

const showForm = ref(false);
const editingBlockId = ref<string | null>(null);
const submitting = ref(false);
const deletingBlock = ref<DailyTimeBlock | null>(null);

const form = reactive({
  startTime: '09:00',
  endTime: '10:00',
  title: '',
  category: 'Deep Focus',
  taskId: '',
});

const CATEGORY_COLORS: Record<string, string> = {
  'Deep Focus': 'bg-primary',
  Meeting: 'bg-warm',
  Admin: 'bg-muted-foreground',
  Health: 'bg-emerald-600 dark:bg-emerald-400',
  Learning: 'bg-sky-600 dark:bg-sky-400',
  Personal: 'bg-amber-600 dark:bg-amber-400',
  Rest: 'bg-stone-400',
};

const availableTasks = computed(() => store.tasks.filter((t) => t.status !== 'done'));

function openAddForm() {
  editingBlockId.value = null;
  const last = store.timeBlocks[store.timeBlocks.length - 1];
  if (last) {
    form.startTime = last.endTime;
    const [hStr, mStr] = last.endTime.split(':');
    const nextHour = Math.min(23, Number(hStr ?? 9) + 1);
    form.endTime = `${String(nextHour).padStart(2, '0')}:${mStr ?? '00'}`;
  } else {
    form.startTime = '09:00';
    form.endTime = '10:00';
  }
  form.title = '';
  form.category = 'Deep Focus';
  form.taskId = '';
  showForm.value = true;
}

function openEditForm(block: DailyTimeBlock) {
  editingBlockId.value = block.id;
  form.startTime = block.startTime;
  form.endTime = block.endTime;
  form.title = block.title;
  form.category = block.category;
  form.taskId = block.taskId ?? '';
  showForm.value = true;
}

function closeForm() {
  showForm.value = false;
  editingBlockId.value = null;
}

async function handleCreate() {
  if (!form.title.trim()) return;
  if (form.endTime <= form.startTime) {
    toast.error('End time must be after start time');
    return;
  }
  submitting.value = true;
  try {
    if (editingBlockId.value) {
      await store.updateTimeBlock(editingBlockId.value, {
        startTime: form.startTime,
        endTime: form.endTime,
        title: form.title.trim(),
        category: form.category,
        taskId: form.taskId || null,
      });
    } else {
      await store.addTimeBlock({
        startTime: form.startTime,
        endTime: form.endTime,
        title: form.title.trim(),
        category: form.category,
        taskId: form.taskId || null,
        completed: false,
      });
    }
    closeForm();
  } catch (err) {
    toast.error(
      editingBlockId.value ? 'Could not update time block' : 'Could not add time block',
      err instanceof Error ? err.message : undefined,
    );
  } finally {
    submitting.value = false;
  }
}

async function handleToggle(block: DailyTimeBlock) {
  try {
    await store.updateTimeBlock(block.id, { completed: !block.completed });
  } catch (err) {
    toast.error('Could not update time block', err instanceof Error ? err.message : undefined);
  }
}

async function confirmDelete() {
  if (!deletingBlock.value) return;
  const id = deletingBlock.value.id;
  deletingBlock.value = null;
  try {
    await store.removeTimeBlock(id);
    toast.push('Time block removed');
  } catch (err) {
    toast.error('Delete failed', err instanceof Error ? err.message : undefined);
  }
}

function linkedTaskTitle(taskId: string | null): string | null {
  if (!taskId) return null;
  return store.tasks.find((t) => t.id === taskId)?.title ?? null;
}
</script>

<template>
  <Card class="print-avoid-break">
    <CardHeader class="pb-3">
      <div class="flex items-center justify-between gap-2">
        <div class="space-y-0.5">
          <CardTitle class="flex items-center gap-2 text-base">
            <Clock class="size-4 text-primary" />
            <span>Time-Blocked Schedule</span>
          </CardTitle>
          <CardDescription>Protect focus blocks and rhythm across the day.</CardDescription>
        </div>
        <Button
          variant="outline"
          size="sm"
          type="button"
          class="no-print"
          @click="showForm ? closeForm() : openAddForm()"
        >
          <Plus class="size-3.5" />
          <span>{{ showForm ? 'Close' : 'Add Block' }}</span>
        </Button>
      </div>
    </CardHeader>

    <CardContent class="space-y-3">
      <!-- Add Time Block Form -->
      <form
        v-if="showForm"
        class="no-print rounded-xl border border-border bg-muted/35 p-3.5 space-y-3"
        @submit.prevent="handleCreate"
      >
        <div class="grid grid-cols-2 gap-2.5">
          <div class="space-y-1">
            <label class="text-xs font-medium text-muted-foreground">Start</label>
            <Input v-model="form.startTime" type="time" required class="tabular-nums text-xs" />
          </div>
          <div class="space-y-1">
            <label class="text-xs font-medium text-muted-foreground">End</label>
            <Input v-model="form.endTime" type="time" required class="tabular-nums text-xs" />
          </div>
        </div>

        <Input
          v-model="form.title"
          type="text"
          placeholder="What are you focusing on during this block?"
          required
        />

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <select
            v-model="form.category"
            class="flex h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <option v-for="cat in TIME_BLOCK_CATEGORIES" :key="cat" :value="cat">
              {{ cat }}
            </option>
          </select>

          <select
            v-model="form.taskId"
            class="flex h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <option value="">No linked task (optional)</option>
            <option v-for="t in availableTasks" :key="t.id" :value="t.id">
              Task: {{ t.title }}
            </option>
          </select>
        </div>

        <div class="flex justify-end gap-2">
          <Button type="button" variant="ghost" size="sm" @click="closeForm">Cancel</Button>
          <Button type="submit" size="sm" :disabled="submitting || !form.title.trim()">
            {{ submitting ? 'Saving…' : editingBlockId ? 'Update Block' : 'Save Block' }}
          </Button>
        </div>
      </form>

      <!-- Timeline List -->
      <div v-if="store.timeBlocks.length > 0" class="space-y-2">
        <div
          v-for="block in store.timeBlocks"
          :key="block.id"
          :class="
            cn(
              'group flex items-stretch gap-3 rounded-xl border p-3 transition-colors',
              block.completed
                ? 'border-border/60 bg-muted/35'
                : 'border-border/80 bg-background/60 hover:border-primary/35',
            )
          "
        >
          <div
            :class="
              cn(
                'w-1 rounded-full shrink-0',
                CATEGORY_COLORS[block.category] ?? 'bg-primary',
                block.completed && 'opacity-40',
              )
            "
          />

          <div class="flex-1 min-w-0 space-y-1">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="text-xs font-medium text-muted-foreground tabular-nums">
                {{ block.startTime }} – {{ block.endTime }}
              </span>
              <Badge variant="secondary" class="text-[10px] py-0 px-2">
                {{ block.category }}
              </Badge>
            </div>
            <p
              :class="
                cn(
                  'text-sm font-medium leading-snug',
                  block.completed && 'line-through text-muted-foreground',
                )
              "
            >
              {{ block.title }}
            </p>
            <p v-if="linkedTaskTitle(block.taskId)" class="text-xs text-muted-foreground truncate">
              Linked: {{ linkedTaskTitle(block.taskId) }}
            </p>
          </div>

          <div class="no-print flex items-center gap-1 shrink-0">
            <button
              type="button"
              :aria-label="block.completed ? 'Mark block incomplete' : 'Mark block complete'"
              :class="
                cn(
                  'flex size-6 items-center justify-center rounded-md border transition-colors cursor-pointer',
                  block.completed
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-input text-transparent hover:border-primary',
                )
              "
              @click="handleToggle(block)"
            >
              <Check class="size-3.5" />
            </button>
            <Button
              variant="ghost"
              size="icon-sm"
              type="button"
              aria-label="Edit time block"
              class="opacity-0 group-hover:opacity-100 focus:opacity-100 text-muted-foreground hover:text-foreground"
              @click="openEditForm(block)"
            >
              <Pencil class="size-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              type="button"
              aria-label="Delete time block"
              class="opacity-0 group-hover:opacity-100 focus:opacity-100 text-muted-foreground hover:text-destructive"
              @click="deletingBlock = block"
            >
              <Trash2 class="size-3.5" />
            </Button>
          </div>
        </div>
      </div>

      <EmptyState
        v-else-if="!showForm"
        :icon="Clock"
        title="No time blocks scheduled"
        description="Block out deep work, errands, or rest periods to anchor your day."
      >
        <template #action>
          <Button variant="outline" size="sm" type="button" class="no-print" @click="openAddForm">
            <Plus class="size-3.5" />
            <span>Add First Block</span>
          </Button>
        </template>
      </EmptyState>
    </CardContent>

    <ConfirmDialog
      :open="Boolean(deletingBlock)"
      title="Delete time block?"
      :description="
        deletingBlock
          ? `Remove '${deletingBlock.title}' (${deletingBlock.startTime}–${deletingBlock.endTime}) from today's schedule?`
          : undefined
      "
      confirm-label="Delete"
      @cancel="deletingBlock = null"
      @confirm="confirmDelete"
    />
  </Card>
</template>

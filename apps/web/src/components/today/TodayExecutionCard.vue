<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { RouterLink } from 'vue-router';
import {
  ArrowRightCircle,
  Check,
  CheckSquare,
  Clock,
  Pencil,
  Plus,
  Star,
  StarOff,
  Trash2,
  X,
} from 'lucide-vue-next';
import {
  TIME_BLOCK_CATEGORIES,
  type CreateTaskInput,
  type CreateTimeBlockInput,
  type DailyTimeBlock,
  type Task,
  type TaskPriority,
  type UpdateTimeBlockInput,
} from '@myplanner/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

const props = defineProps<{
  activeDate: string;
  topPriorities: Task[];
  allTasks: Task[];
  timeBlocks: DailyTimeBlock[];
  todayCompleted: number;
  todayTotal: number;
  yesterdayDate: string;
  yesterdayCarryoverCount: number;
  yesterdayIncompleteCount: number;
  yesterdayQueuedPrioritiesCount: number;
}>();

const emit = defineEmits<{
  addTask: [input: CreateTaskInput];
  toggleTask: [task: Task];
  toggleTopPriority: [task: Task];
  deleteTask: [id: string];
  carryover: [];
  addTimeBlock: [input: CreateTimeBlockInput];
  updateTimeBlock: [blockId: string, input: UpdateTimeBlockInput];
  deleteTimeBlock: [blockId: string];
}>();

const CATEGORY_COLORS: Record<string, string> = {
  'Deep Focus': 'bg-primary',
  Meeting: 'bg-warm',
  Admin: 'bg-muted-foreground',
  Health: 'bg-emerald-600 dark:bg-emerald-400',
  Learning: 'bg-sky-600 dark:bg-sky-400',
  Personal: 'bg-amber-600 dark:bg-amber-400',
  Rest: 'bg-stone-400',
};

const regularTasks = computed(() => props.allTasks.filter((t) => !t.isTopPriority));
const availableTasksForLink = computed(() => props.allTasks.filter((t) => t.status !== 'done'));

// Carryover banner state
const dismissedForDate = ref<string | null>(null);
const carryingOver = ref(false);
const showCarryoverBanner = computed(
  () => props.yesterdayCarryoverCount > 0 && dismissedForDate.value !== props.activeDate,
);

watch(
  () => props.activeDate,
  () => {
    carryingOver.value = false;
    showBlockForm.value = false;
    editingBlockId.value = null;
  },
);

async function handleCarryover() {
  carryingOver.value = true;
  emit('carryover');
}

// Inline add priority & task
const newPriorityTitle = ref('');
const newTaskTitle = ref('');
const newTaskPriority = ref<TaskPriority>('medium');

function handleAddPriority() {
  const title = newPriorityTitle.value.trim();
  if (!title) return;
  emit('addTask', {
    title,
    priority: 'high',
    category: 'Personal',
    status: 'todo',
    scheduledDate: props.activeDate,
    isTopPriority: true,
  });
  newPriorityTitle.value = '';
}

function handleAddTask() {
  const title = newTaskTitle.value.trim();
  if (!title) return;
  emit('addTask', {
    title,
    priority: newTaskPriority.value,
    category: 'Personal',
    status: 'todo',
    scheduledDate: props.activeDate,
    isTopPriority: false,
  });
  newTaskTitle.value = '';
}

// Time block inline add / edit
const showBlockForm = ref(false);
const editingBlockId = ref<string | null>(null);
const blockFormError = ref('');

const blockForm = reactive({
  startTime: '09:00',
  endTime: '10:00',
  title: '',
  category: 'Deep Focus',
  taskId: '',
});

function openAddBlockForm() {
  editingBlockId.value = null;
  blockFormError.value = '';
  const last = props.timeBlocks[props.timeBlocks.length - 1];
  if (last) {
    blockForm.startTime = last.endTime;
    const [hStr, mStr] = last.endTime.split(':');
    const nextHour = Math.min(23, Number(hStr ?? 9) + 1);
    blockForm.endTime = `${String(nextHour).padStart(2, '0')}:${mStr ?? '00'}`;
  } else {
    blockForm.startTime = '09:00';
    blockForm.endTime = '10:00';
  }
  blockForm.title = '';
  blockForm.category = 'Deep Focus';
  blockForm.taskId = '';
  showBlockForm.value = true;
}

function openEditBlockForm(block: DailyTimeBlock) {
  editingBlockId.value = block.id;
  blockFormError.value = '';
  blockForm.startTime = block.startTime;
  blockForm.endTime = block.endTime;
  blockForm.title = block.title;
  blockForm.category = block.category;
  blockForm.taskId = block.taskId ?? '';
  showBlockForm.value = true;
}

function closeBlockForm() {
  showBlockForm.value = false;
  editingBlockId.value = null;
  blockFormError.value = '';
}

function handleSubmitBlock() {
  const title = blockForm.title.trim();
  if (!title) return;
  if (blockForm.endTime <= blockForm.startTime) {
    blockFormError.value = 'End time must be after start time.';
    return;
  }
  blockFormError.value = '';

  if (editingBlockId.value) {
    emit('updateTimeBlock', editingBlockId.value, {
      startTime: blockForm.startTime,
      endTime: blockForm.endTime,
      title,
      category: blockForm.category,
      taskId: blockForm.taskId || null,
    });
  } else {
    emit('addTimeBlock', {
      startTime: blockForm.startTime,
      endTime: blockForm.endTime,
      title,
      category: blockForm.category,
      taskId: blockForm.taskId || null,
      completed: false,
    });
  }
  closeBlockForm();
}

function linkedTaskTitle(taskId: string | null): string | null {
  if (!taskId) return null;
  return props.allTasks.find((t) => t.id === taskId)?.title ?? null;
}

function priorityDotClass(priority: TaskPriority): string {
  if (priority === 'high') return 'bg-destructive';
  if (priority === 'medium') return 'bg-warm';
  return 'bg-muted-foreground/50';
}
</script>

<template>
  <Card class="flex flex-col">
    <CardHeader class="flex-row flex-wrap items-start justify-between gap-2 space-y-0 pb-3">
      <div class="space-y-0.5">
        <CardTitle class="flex items-center gap-2 text-base">
          <CheckSquare class="size-4 text-primary" />
          <span>Priorities, Tasks &amp; Time-Block Schedule</span>
        </CardTitle>
        <CardDescription class="text-xs">
          {{ todayCompleted }} of {{ todayTotal }} tasks done · {{ timeBlocks.length }} time
          block{{ timeBlocks.length === 1 ? '' : 's' }} scheduled
        </CardDescription>
      </div>

      <RouterLink
        :to="`/day/${activeDate}`"
        class="no-print text-xs font-medium text-primary hover:underline"
      >
        Full Printable Sheet
      </RouterLink>
    </CardHeader>

    <CardContent class="space-y-5">
      <!-- Yesterday Carryover Banner -->
      <div
        v-if="showCarryoverBanner"
        data-testid="carryover-banner"
        class="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-warm/40 bg-warm/10 px-3.5 py-2.5 text-xs"
      >
        <div class="flex items-start sm:items-center gap-2.5 min-w-0">
          <ArrowRightCircle class="size-4 text-warm shrink-0 mt-0.5 sm:mt-0" />
          <p class="text-foreground leading-snug">
            <span class="font-semibold">
              {{ yesterdayCarryoverCount }} item{{ yesterdayCarryoverCount === 1 ? '' : 's' }} from
              yesterday ({{ yesterdayDate }})
            </span>
            <span class="text-muted-foreground">
              —
              <template v-if="yesterdayIncompleteCount > 0">
                {{ yesterdayIncompleteCount }} unfinished task{{ yesterdayIncompleteCount === 1 ? '' : 's' }}
              </template>
              <template v-if="yesterdayIncompleteCount > 0 && yesterdayQueuedPrioritiesCount > 0">
                and
              </template>
              <template v-if="yesterdayQueuedPrioritiesCount > 0">
                {{ yesterdayQueuedPrioritiesCount }} queued priorit{{ yesterdayQueuedPrioritiesCount === 1 ? 'y' : 'ies' }}
              </template>
              ready to pull into this day.
            </span>
          </p>
        </div>

        <div class="flex items-center gap-1.5 shrink-0">
          <Button
            type="button"
            size="sm"
            class="h-7 text-xs px-2.5"
            :disabled="carryingOver"
            @click="handleCarryover"
          >
            <span>{{ carryingOver ? 'Moving…' : 'Carry Over' }}</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            class="size-7 text-muted-foreground"
            aria-label="Dismiss carryover banner"
            @click="dismissedForDate = activeDate"
          >
            <X class="size-3.5" />
          </Button>
        </div>
      </div>

      <!-- Two-Column Execution Layout -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <!-- Left Column (7 cols): Top 3 Priorities + Daily Task Checklist -->
        <div class="lg:col-span-7 space-y-5">
          <!-- Top 3 Priorities -->
          <div class="space-y-2.5">
            <div class="flex items-center justify-between gap-2">
              <h3 class="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                <Star class="size-3.5 text-warm fill-warm/20" />
                <span>Top 3 Daily Priorities</span>
              </h3>
              <Badge variant="warm" class="text-[10px] py-0 px-1.5 tabular-nums">
                {{ topPriorities.filter((t) => t.status === 'done').length }} /
                {{ Math.max(topPriorities.length, 3) }}
              </Badge>
            </div>

            <div class="space-y-2">
              <div
                v-for="(task, idx) in topPriorities"
                :key="task.id"
                :class="
                  cn(
                    'group flex items-center gap-2.5 rounded-xl border px-3 py-2.5 transition-colors',
                    task.status === 'done'
                      ? 'border-border/60 bg-muted/40'
                      : 'border-border bg-background/70 hover:border-primary/40',
                  )
                "
              >
                <button
                  type="button"
                  :aria-label="
                    task.status === 'done' ? `Reopen ${task.title}` : `Complete ${task.title}`
                  "
                  :class="
                    cn(
                      'flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer',
                      task.status === 'done'
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-input hover:border-primary',
                    )
                  "
                  @click="emit('toggleTask', task)"
                >
                  <Check v-if="task.status === 'done'" class="size-3" />
                  <span v-else class="text-[10px] font-medium text-muted-foreground tabular-nums">
                    {{ task.topPriorityRank ?? idx + 1 }}
                  </span>
                </button>

                <span
                  :class="
                    cn(
                      'flex-1 text-sm font-medium truncate',
                      task.status === 'done' && 'line-through text-muted-foreground',
                    )
                  "
                >
                  {{ task.title }}
                </span>

                <Button
                  variant="ghost"
                  size="icon-sm"
                  type="button"
                  title="Move to regular tasks"
                  aria-label="Remove from Top 3 Priorities"
                  class="no-print size-6 opacity-50 group-hover:opacity-100 text-muted-foreground hover:text-foreground"
                  @click="emit('toggleTopPriority', task)"
                >
                  <StarOff class="size-3" />
                </Button>
              </div>

              <form
                v-if="topPriorities.length < 3"
                class="no-print flex items-center gap-2"
                @submit.prevent="handleAddPriority"
              >
                <Input
                  v-model="newPriorityTitle"
                  type="text"
                  :placeholder="`Add priority #${topPriorities.length + 1}…`"
                  class="h-8 text-xs"
                />
                <Button
                  type="submit"
                  size="sm"
                  variant="secondary"
                  class="h-8 text-xs"
                  :disabled="!newPriorityTitle.trim()"
                >
                  <Plus class="size-3.5" />
                  <span>Add</span>
                </Button>
              </form>
            </div>
          </div>

          <!-- Daily Task Checklist -->
          <div class="space-y-2.5 pt-2 border-t border-border/70">
            <div class="flex items-center justify-between gap-2">
              <h3 class="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Daily Task Checklist
              </h3>
              <span class="text-[11px] text-muted-foreground tabular-nums">
                {{ regularTasks.filter((t) => t.status === 'done').length }} /
                {{ regularTasks.length }}
              </span>
            </div>

            <form class="no-print flex items-center gap-2" @submit.prevent="handleAddTask">
              <Input
                v-model="newTaskTitle"
                type="text"
                placeholder="Capture a task for this day…"
                class="h-8 text-xs flex-1"
              />
              <select
                v-model="newTaskPriority"
                aria-label="New task priority"
                class="h-8 rounded-lg border border-input bg-background px-2 text-xs text-foreground"
              >
                <option value="low">Low</option>
                <option value="medium">Med</option>
                <option value="high">High</option>
              </select>
              <Button
                type="submit"
                size="sm"
                class="h-8 text-xs"
                :disabled="!newTaskTitle.trim()"
              >
                <Plus class="size-3.5" />
                <span>Add</span>
              </Button>
            </form>

            <div
              v-if="regularTasks.length > 0"
              class="divide-y divide-border/70 rounded-xl border border-border/75 overflow-hidden"
            >
              <div
                v-for="task in regularTasks"
                :key="task.id"
                :class="
                  cn(
                    'group flex items-center gap-2.5 px-3 py-2 text-xs transition-colors',
                    task.status === 'done' ? 'bg-muted/35' : 'bg-background/50 hover:bg-muted/25',
                  )
                "
              >
                <button
                  type="button"
                  :aria-label="
                    task.status === 'done' ? `Reopen ${task.title}` : `Complete ${task.title}`
                  "
                  :class="
                    cn(
                      'flex size-4 shrink-0 items-center justify-center rounded border transition-colors cursor-pointer',
                      task.status === 'done'
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-input hover:border-primary',
                    )
                  "
                  @click="emit('toggleTask', task)"
                >
                  <Check v-if="task.status === 'done'" class="size-3" />
                </button>

                <span
                  :class="cn('size-1.5 rounded-full shrink-0', priorityDotClass(task.priority))"
                  :title="`Priority: ${task.priority}`"
                />

                <span
                  :class="
                    cn(
                      'flex-1 truncate text-sm',
                      task.status === 'done' && 'line-through text-muted-foreground',
                    )
                  "
                >
                  {{ task.title }}
                </span>

                <span class="hidden sm:inline text-[11px] text-muted-foreground shrink-0">
                  {{ task.category }}
                </span>

                <div class="no-print flex items-center gap-0.5 shrink-0 opacity-60 group-hover:opacity-100">
                  <Button
                    v-if="topPriorities.length < 3"
                    variant="ghost"
                    size="icon-sm"
                    type="button"
                    class="size-6 text-muted-foreground hover:text-warm"
                    title="Promote to Top 3"
                    aria-label="Promote to Top 3"
                    @click="emit('toggleTopPriority', task)"
                  >
                    <Star class="size-3" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    type="button"
                    class="size-6 text-muted-foreground hover:text-destructive"
                    title="Delete task"
                    aria-label="Delete task"
                    @click="emit('deleteTask', task.id)"
                  >
                    <Trash2 class="size-3" />
                  </Button>
                </div>
              </div>
            </div>

            <p v-else class="text-xs text-muted-foreground py-3 text-center">
              No additional tasks scheduled for {{ activeDate }}.
            </p>
          </div>
        </div>

        <!-- Right Column (5 cols): Integrated Time-Block Schedule -->
        <div
          class="lg:col-span-5 lg:border-l lg:border-border/70 lg:pl-6 space-y-3"
        >
          <div class="flex items-center justify-between gap-2">
            <h3 class="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              <Clock class="size-3.5 text-primary" />
              <span>Time-Block Schedule</span>
            </h3>

            <Button
              variant="outline"
              size="sm"
              type="button"
              class="no-print h-7 text-xs px-2.5"
              @click="showBlockForm ? closeBlockForm() : openAddBlockForm()"
            >
              <Plus class="size-3" />
              <span>{{ showBlockForm ? 'Close' : 'Add Block' }}</span>
            </Button>
          </div>

          <!-- Inline Add / Edit Time Block Form -->
          <form
            v-if="showBlockForm"
            class="no-print rounded-xl border border-border bg-muted/35 p-3 space-y-2.5"
            @submit.prevent="handleSubmitBlock"
          >
            <div class="flex items-center justify-between">
              <span class="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                {{ editingBlockId ? 'Edit Time Block' : 'New Time Block' }}
              </span>
              <button
                type="button"
                aria-label="Close time block form"
                class="text-muted-foreground hover:text-foreground cursor-pointer"
                @click="closeBlockForm"
              >
                <X class="size-3.5" />
              </button>
            </div>

            <div class="grid grid-cols-2 gap-2">
              <Input
                v-model="blockForm.startTime"
                type="time"
                aria-label="Block start time"
                required
                class="h-8 tabular-nums text-xs"
              />
              <Input
                v-model="blockForm.endTime"
                type="time"
                aria-label="Block end time"
                required
                class="h-8 tabular-nums text-xs"
              />
            </div>

            <Input
              v-model="blockForm.title"
              type="text"
              placeholder="Focus block or activity…"
              required
              class="h-8 text-xs"
            />

            <div class="grid grid-cols-2 gap-2">
              <select
                v-model="blockForm.category"
                aria-label="Block category"
                class="h-8 rounded-lg border border-input bg-background px-2 text-xs text-foreground"
              >
                <option v-for="cat in TIME_BLOCK_CATEGORIES" :key="cat" :value="cat">
                  {{ cat }}
                </option>
              </select>

              <select
                v-model="blockForm.taskId"
                aria-label="Linked task"
                class="h-8 rounded-lg border border-input bg-background px-2 text-xs text-foreground"
              >
                <option value="">No linked task</option>
                <option v-for="t in availableTasksForLink" :key="t.id" :value="t.id">
                  {{ t.title }}
                </option>
              </select>
            </div>

            <p v-if="blockFormError" class="text-[11px] text-destructive">
              {{ blockFormError }}
            </p>

            <div class="flex justify-end gap-1.5">
              <Button type="button" variant="ghost" size="sm" class="h-7 text-xs" @click="closeBlockForm">
                Cancel
              </Button>
              <Button type="submit" size="sm" class="h-7 text-xs" :disabled="!blockForm.title.trim()">
                {{ editingBlockId ? 'Update' : 'Save Block' }}
              </Button>
            </div>
          </form>

          <!-- Scheduled Blocks Timeline -->
          <div v-if="timeBlocks.length > 0" class="space-y-2">
            <div
              v-for="block in timeBlocks"
              :key="block.id"
              :class="
                cn(
                  'group flex items-stretch gap-2.5 rounded-xl border p-2.5 transition-colors',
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

              <div class="flex-1 min-w-0 space-y-0.5">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="text-[11px] font-medium text-muted-foreground tabular-nums">
                    {{ block.startTime }} – {{ block.endTime }}
                  </span>
                  <Badge variant="secondary" class="text-[10px] py-0 px-1.5">
                    {{ block.category }}
                  </Badge>
                </div>
                <p
                  :class="
                    cn(
                      'text-sm font-medium leading-snug truncate',
                      block.completed && 'line-through text-muted-foreground',
                    )
                  "
                >
                  {{ block.title }}
                </p>
                <p v-if="linkedTaskTitle(block.taskId)" class="text-[11px] text-muted-foreground truncate">
                  Linked: {{ linkedTaskTitle(block.taskId) }}
                </p>
              </div>

              <div class="no-print flex items-center gap-0.5 shrink-0">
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
                  @click="emit('updateTimeBlock', block.id, { completed: !block.completed })"
                >
                  <Check class="size-3.5" />
                </button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  type="button"
                  aria-label="Edit time block"
                  class="size-6 opacity-60 group-hover:opacity-100 text-muted-foreground hover:text-foreground"
                  @click="openEditBlockForm(block)"
                >
                  <Pencil class="size-3" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  type="button"
                  aria-label="Delete time block"
                  class="size-6 opacity-60 group-hover:opacity-100 text-muted-foreground hover:text-destructive"
                  @click="emit('deleteTimeBlock', block.id)"
                >
                  <Trash2 class="size-3" />
                </Button>
              </div>
            </div>
          </div>

          <div
            v-else-if="!showBlockForm"
            class="rounded-xl border border-dashed border-border/80 px-4 py-6 text-center space-y-2"
          >
            <p class="text-xs text-muted-foreground">
              No focus blocks scheduled for {{ activeDate }}.
            </p>
            <Button
              variant="outline"
              size="sm"
              type="button"
              class="no-print h-7 text-xs"
              @click="openAddBlockForm"
            >
              <Plus class="size-3" />
              <span>Schedule First Block</span>
            </Button>
          </div>
        </div>
      </div>
    </CardContent>
  </Card>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import {
  Check,
  CheckSquare,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-vue-next';
import {
  TASK_CATEGORIES,
  type Task,
  type TaskPriority,
  type TaskStatus,
} from '@myplanner/shared';
import { useDailyPlannerStore } from '@/stores/daily-planner.store';
import { useToast } from '@/composables/useToast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import EmptyState from '@/components/shared/EmptyState.vue';
import ConfirmDialog from '@/components/shared/ConfirmDialog.vue';
import { cn } from '@/lib/utils';

const store = useDailyPlannerStore();
const toast = useToast();

const quickTitle = ref('');
const quickPriority = ref<TaskPriority>('medium');
const quickCategory = ref<string>('Personal');
const adding = ref(false);

const searchQuery = ref('');
const statusFilter = ref<'all' | TaskStatus>('all');
const priorityFilter = ref<'all' | TaskPriority>('all');

const editingTask = ref<Task | null>(null);
const deletingTask = ref<Task | null>(null);
const savingEdit = ref(false);

const editForm = reactive({
  title: '',
  notes: '',
  priority: 'medium' as TaskPriority,
  category: 'Personal',
  status: 'todo' as TaskStatus,
  scheduledDate: '',
  dueDate: '',
  isTopPriority: false,
});

const filteredTasks = computed(() => {
  return store.regularTasks.filter((task) => {
    if (statusFilter.value !== 'all' && task.status !== statusFilter.value) return false;
    if (priorityFilter.value !== 'all' && task.priority !== priorityFilter.value) return false;
    if (searchQuery.value.trim()) {
      const needle = searchQuery.value.trim().toLowerCase();
      const match =
        task.title.toLowerCase().includes(needle) ||
        (task.notes?.toLowerCase().includes(needle) ?? false) ||
        task.category.toLowerCase().includes(needle);
      if (!match) return false;
    }
    return true;
  });
});

function priorityBadgeVariant(priority: TaskPriority) {
  if (priority === 'high') return 'destructive' as const;
  if (priority === 'medium') return 'warm' as const;
  return 'secondary' as const;
}

async function handleQuickAdd() {
  const title = quickTitle.value.trim();
  if (!title) return;
  adding.value = true;
  try {
    await store.addTask({
      title,
      priority: quickPriority.value,
      category: quickCategory.value,
      status: 'todo',
      scheduledDate: store.activeDate,
      isTopPriority: false,
    });
    quickTitle.value = '';
  } catch (err) {
    toast.error('Could not add task', err instanceof Error ? err.message : undefined);
  } finally {
    adding.value = false;
  }
}

async function handleToggle(task: Task) {
  try {
    await store.toggleTaskDone(task);
  } catch (err) {
    toast.error('Could not update task', err instanceof Error ? err.message : undefined);
  }
}

async function handlePromote(task: Task) {
  try {
    await store.toggleTopPriority(task);
    toast.success('Promoted to Top 3 Priorities');
  } catch (err) {
    toast.error('Could not promote task', err instanceof Error ? err.message : undefined);
  }
}

function openEdit(task: Task) {
  editingTask.value = task;
  editForm.title = task.title;
  editForm.notes = task.notes ?? '';
  editForm.priority = task.priority;
  editForm.category = task.category;
  editForm.status = task.status;
  editForm.scheduledDate = task.scheduledDate ?? '';
  editForm.dueDate = task.dueDate ?? '';
  editForm.isTopPriority = task.isTopPriority;
}

async function saveEdit() {
  if (!editingTask.value || !editForm.title.trim()) return;
  savingEdit.value = true;
  try {
    await store.updateTask(editingTask.value.id, {
      title: editForm.title.trim(),
      notes: editForm.notes.trim() || null,
      priority: editForm.priority,
      category: editForm.category,
      status: editForm.status,
      scheduledDate: editForm.scheduledDate || null,
      dueDate: editForm.dueDate || null,
      isTopPriority: editForm.isTopPriority,
    });
    editingTask.value = null;
    toast.success('Task updated');
  } catch (err) {
    toast.error('Save failed', err instanceof Error ? err.message : undefined);
  } finally {
    savingEdit.value = false;
  }
}

async function confirmDelete() {
  if (!deletingTask.value) return;
  const id = deletingTask.value.id;
  deletingTask.value = null;
  try {
    await store.removeTask(id);
    toast.push('Task deleted');
  } catch (err) {
    toast.error('Delete failed', err instanceof Error ? err.message : undefined);
  }
}
</script>

<template>
  <Card>
    <CardHeader class="pb-3">
      <div class="flex items-center justify-between gap-2">
        <div class="space-y-0.5">
          <CardTitle class="flex items-center gap-2 text-base">
            <CheckSquare class="size-4 text-primary" />
            <span>Tasks for the Day</span>
          </CardTitle>
          <CardDescription>Capture actions, set priority, and check them off calmly.</CardDescription>
        </div>
        <Badge variant="outline" class="font-mono text-[11px] tabular-nums">
          {{ store.regularTasks.filter((t) => t.status === 'done').length }} /
          {{ store.regularTasks.length }}
        </Badge>
      </div>
    </CardHeader>

    <CardContent class="space-y-4">
      <!-- Quick Add Form -->
      <form
        class="no-print flex flex-col sm:flex-row gap-2"
        @submit.prevent="handleQuickAdd"
      >
        <Input
          v-model="quickTitle"
          type="text"
          placeholder="Add a task for this day…"
          class="flex-1"
        />
        <div class="flex items-center gap-2">
          <select
            v-model="quickPriority"
            aria-label="Task priority"
            class="h-9 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
          <select
            v-model="quickCategory"
            aria-label="Task category"
            class="h-9 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <option v-for="cat in TASK_CATEGORIES" :key="cat" :value="cat">
              {{ cat }}
            </option>
          </select>
          <Button type="submit" size="sm" :disabled="adding || !quickTitle.trim()">
            <Plus class="size-3.5" />
            <span>Add</span>
          </Button>
        </div>
      </form>

      <!-- Search & Filter Bar -->
      <div
        v-if="store.regularTasks.length > 0"
        class="no-print flex flex-col sm:flex-row gap-2 items-stretch sm:items-center"
      >
        <div class="relative flex-1">
          <Search class="size-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            v-model="searchQuery"
            type="search"
            placeholder="Filter tasks…"
            class="pl-8 h-8 text-xs"
          />
        </div>
        <div class="flex items-center gap-1.5">
          <select
            v-model="statusFilter"
            aria-label="Filter by status"
            class="h-8 rounded-lg border border-input bg-background px-2 text-xs text-foreground"
          >
            <option value="all">All Status</option>
            <option value="todo">To Do</option>
            <option value="in_progress">In Progress</option>
            <option value="done">Completed</option>
          </select>
          <select
            v-model="priorityFilter"
            aria-label="Filter by priority"
            class="h-8 rounded-lg border border-input bg-background px-2 text-xs text-foreground"
          >
            <option value="all">All Priority</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
      </div>

      <!-- Task List -->
      <div v-if="filteredTasks.length > 0" class="divide-y divide-border/70 border border-border/75 rounded-xl overflow-hidden">
        <div
          v-for="task in filteredTasks"
          :key="task.id"
          :class="
            cn(
              'group flex items-start gap-3 px-3.5 py-3 transition-colors',
              task.status === 'done' ? 'bg-muted/35' : 'bg-background/50 hover:bg-muted/25',
            )
          "
        >
          <button
            type="button"
            :aria-label="task.status === 'done' ? `Reopen ${task.title}` : `Complete ${task.title}`"
            :class="
              cn(
                'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer',
                task.status === 'done'
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-input hover:border-primary',
              )
            "
            @click="handleToggle(task)"
          >
            <Check v-if="task.status === 'done'" class="size-3.5" />
          </button>

          <div class="flex-1 min-w-0 space-y-1">
            <div class="flex items-center gap-2 flex-wrap">
              <span
                :class="
                  cn(
                    'text-sm font-medium leading-snug',
                    task.status === 'done' && 'line-through text-muted-foreground',
                  )
                "
              >
                {{ task.title }}
              </span>
              <Badge :variant="priorityBadgeVariant(task.priority)" class="text-[10px] py-0 px-1.5 capitalize">
                {{ task.priority }}
              </Badge>
              <Badge v-if="task.status === 'in_progress'" variant="default" class="text-[10px] py-0 px-1.5">
                In Progress
              </Badge>
            </div>
            <div class="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-muted-foreground">
              <span>{{ task.category }}</span>
              <span v-if="task.dueDate" class="font-mono text-[11px]">Due {{ task.dueDate }}</span>
              <span v-if="task.notes" class="truncate max-w-md">{{ task.notes }}</span>
            </div>
          </div>

          <div class="no-print flex items-center gap-0.5 shrink-0 opacity-75 group-hover:opacity-100">
            <Button
              v-if="store.topPriorities.length < 3"
              variant="ghost"
              size="icon-sm"
              type="button"
              title="Promote to Top 3 Priorities"
              aria-label="Promote to Top 3 Priorities"
              class="text-muted-foreground hover:text-warm"
              @click="handlePromote(task)"
            >
              <Star class="size-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              type="button"
              title="Edit task"
              aria-label="Edit task"
              class="text-muted-foreground hover:text-foreground"
              @click="openEdit(task)"
            >
              <Pencil class="size-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              type="button"
              title="Delete task"
              aria-label="Delete task"
              class="text-muted-foreground hover:text-destructive"
              @click="deletingTask = task"
            >
              <Trash2 class="size-3.5" />
            </Button>
          </div>
        </div>
      </div>

      <EmptyState
        v-else
        :icon="CheckSquare"
        :title="store.regularTasks.length === 0 ? 'No tasks scheduled yet' : 'No tasks match your filter'"
        :description="
          store.regularTasks.length === 0
            ? 'Add a task above to start organising your day.'
            : 'Try clearing the search or changing your status/priority filters.'
        "
      />
    </CardContent>

    <!-- Edit Task Modal -->
    <Teleport to="body">
      <div
        v-if="editingTask"
        role="dialog"
        aria-modal="true"
        class="no-print fixed inset-0 z-50 flex items-center justify-center bg-foreground/30 backdrop-blur-[2px] p-4"
        @click.self="editingTask = null"
      >
        <div class="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-xl space-y-4">
          <div class="flex items-center justify-between">
            <h3 class="font-editorial text-xl font-medium">Edit Task</h3>
            <button
              type="button"
              aria-label="Close modal"
              class="text-muted-foreground hover:text-foreground cursor-pointer"
              @click="editingTask = null"
            >
              <X class="size-4" />
            </button>
          </div>

          <form class="space-y-3.5" @submit.prevent="saveEdit">
            <div class="space-y-1.5">
              <Label for="edit-task-title">Title</Label>
              <Input id="edit-task-title" v-model="editForm.title" type="text" required />
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div class="space-y-1.5">
                <Label for="edit-task-status">Status</Label>
                <select
                  id="edit-task-status"
                  v-model="editForm.status"
                  class="flex h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm"
                >
                  <option value="todo">To Do</option>
                  <option value="in_progress">In Progress</option>
                  <option value="done">Done</option>
                </select>
              </div>
              <div class="space-y-1.5">
                <Label for="edit-task-priority">Priority</Label>
                <select
                  id="edit-task-priority"
                  v-model="editForm.priority"
                  class="flex h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <div class="space-y-1.5">
                <Label for="edit-task-category">Category</Label>
                <select
                  id="edit-task-category"
                  v-model="editForm.category"
                  class="flex h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm"
                >
                  <option v-for="cat in TASK_CATEGORIES" :key="cat" :value="cat">
                    {{ cat }}
                  </option>
                </select>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div class="space-y-1.5">
                <Label for="edit-task-scheduled">Scheduled Date</Label>
                <Input
                  id="edit-task-scheduled"
                  v-model="editForm.scheduledDate"
                  type="date"
                  class="font-mono text-xs"
                />
              </div>
              <div class="space-y-1.5">
                <Label for="edit-task-due">Due Date (optional)</Label>
                <Input
                  id="edit-task-due"
                  v-model="editForm.dueDate"
                  type="date"
                  class="font-mono text-xs"
                />
              </div>
            </div>

            <div class="space-y-1.5">
              <Label for="edit-task-notes">Notes</Label>
              <Textarea
                id="edit-task-notes"
                v-model="editForm.notes"
                placeholder="Context, links, or next steps…"
              />
            </div>

            <div class="flex items-center justify-end gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" @click="editingTask = null">
                Cancel
              </Button>
              <Button type="submit" size="sm" :disabled="savingEdit">
                {{ savingEdit ? 'Saving…' : 'Save Changes' }}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <ConfirmDialog
      :open="Boolean(deletingTask)"
      title="Delete task?"
      :description="deletingTask ? `Permanently delete '${deletingTask.title}'?` : undefined"
      confirm-label="Delete"
      @cancel="deletingTask = null"
      @confirm="confirmDelete"
    />
  </Card>
</template>

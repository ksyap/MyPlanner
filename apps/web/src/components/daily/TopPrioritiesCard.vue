<script setup lang="ts">
import { ref } from 'vue';
import { Check, Plus, Star, StarOff } from 'lucide-vue-next';
import type { Task } from '@myplanner/shared';
import { useDailyPlannerStore } from '@/stores/daily-planner.store';
import { useToast } from '@/composables/useToast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

const store = useDailyPlannerStore();
const toast = useToast();

const newTitle = ref('');
const adding = ref(false);

async function handleAddPriority() {
  const title = newTitle.value.trim();
  if (!title) return;
  adding.value = true;
  try {
    await store.addTask({
      title,
      priority: 'high',
      category: 'Personal',
      status: 'todo',
      scheduledDate: store.activeDate,
      isTopPriority: true,
    });
    newTitle.value = '';
  } catch (err) {
    toast.error('Could not add priority', err instanceof Error ? err.message : undefined);
  } finally {
    adding.value = false;
  }
}

async function handleToggle(task: Task) {
  try {
    await store.toggleTaskDone(task);
  } catch (err) {
    toast.error('Update failed', err instanceof Error ? err.message : undefined);
  }
}

async function handleDemote(task: Task) {
  try {
    await store.toggleTopPriority(task);
  } catch (err) {
    toast.error('Update failed', err instanceof Error ? err.message : undefined);
  }
}
</script>

<template>
  <Card class="print-avoid-break">
    <CardHeader class="pb-3">
      <div class="flex items-center justify-between gap-2">
        <div class="space-y-0.5">
          <CardTitle class="flex items-center gap-2 text-base">
            <Star class="size-4 text-warm fill-warm/20" />
            <span>Top 3 Daily Priorities</span>
          </CardTitle>
          <CardDescription>
            Choose the three outcomes that would make today meaningful.
          </CardDescription>
        </div>
        <Badge variant="warm" class="text-[11px] tabular-nums">
          {{ store.topPriorities.filter((t) => t.status === 'done').length }} /
          {{ Math.max(store.topPriorities.length, 3) }}
        </Badge>
      </div>
    </CardHeader>

    <CardContent class="space-y-2.5">
      <div
        v-for="(task, idx) in store.topPriorities"
        :key="task.id"
        :class="
          cn(
            'group flex items-start gap-3 rounded-xl border p-3 transition-colors',
            task.status === 'done'
              ? 'border-border/60 bg-muted/40'
              : 'border-border bg-background/60 hover:border-primary/35',
          )
        "
      >
        <button
          type="button"
          :aria-label="task.status === 'done' ? `Mark ${task.title} incomplete` : `Complete ${task.title}`"
          :class="
            cn(
              'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer',
              task.status === 'done'
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-input hover:border-primary',
            )
          "
          @click="handleToggle(task)"
        >
          <Check v-if="task.status === 'done'" class="size-3" />
          <span v-else class="text-[10px] font-medium text-muted-foreground tabular-nums">
            {{ task.topPriorityRank ?? idx + 1 }}
          </span>
        </button>

        <div class="flex-1 min-w-0">
          <p
            :class="
              cn(
                'text-sm font-medium leading-snug',
                task.status === 'done' && 'line-through text-muted-foreground',
              )
            "
          >
            {{ task.title }}
          </p>
          <div class="flex flex-wrap items-center gap-2 mt-1">
            <span class="text-[11px] text-muted-foreground">{{ task.category }}</span>
            <span v-if="task.notes" class="text-[11px] text-muted-foreground truncate max-w-xs">
              · {{ task.notes }}
            </span>
          </div>
        </div>

        <Button
          variant="ghost"
          size="icon-sm"
          type="button"
          title="Move to regular tasks"
          aria-label="Remove from Top 3 Priorities"
          class="no-print opacity-60 group-hover:opacity-100 text-muted-foreground hover:text-foreground"
          @click="handleDemote(task)"
        >
          <StarOff class="size-3.5" />
        </Button>
      </div>

      <!-- Empty slots preview -->
      <div
        v-for="slot in Math.max(0, 3 - store.topPriorities.length)"
        :key="`empty-${slot}`"
        class="hidden print:flex items-center gap-3 rounded-xl border border-dashed border-border/80 px-3 py-2.5 text-xs text-muted-foreground"
      >
        <span class="tabular-nums">{{ store.topPriorities.length + slot }}.</span>
        <span class="flex-1 border-b border-dotted border-border h-3" />
      </div>

      <form
        v-if="store.topPriorities.length < 3"
        class="no-print flex items-center gap-2 pt-1"
        @submit.prevent="handleAddPriority"
      >
        <Input
          v-model="newTitle"
          type="text"
          :placeholder="`Add priority #${store.topPriorities.length + 1}…`"
          class="h-9"
        />
        <Button type="submit" size="sm" :disabled="adding || !newTitle.trim()">
          <Plus class="size-3.5" />
          <span>Add</span>
        </Button>
      </form>
    </CardContent>
  </Card>
</template>

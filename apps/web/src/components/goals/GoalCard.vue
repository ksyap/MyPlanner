<script setup lang="ts">
import { computed, ref } from 'vue';
import { Check, ChevronDown, ChevronUp, Pencil, Plus, Trash2 } from 'lucide-vue-next';
import type { Goal, GoalMilestone } from '@myplanner/shared';
import { useGoalsStore } from '@/stores/goals.store';
import { useToast } from '@/composables/useToast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

const props = defineProps<{
  goal: Goal;
}>();

const emit = defineEmits<{
  edit: [goal: Goal];
}>();

const store = useGoalsStore();
const toast = useToast();

const expanded = ref(true);
const newMilestoneTitle = ref('');
const addingMilestone = ref(false);

const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const horizonBadge = computed(() => {
  if (props.goal.horizon === 'annual') return `Annual ${props.goal.year}`;
  if (props.goal.horizon === 'quarterly') return `Q${props.goal.quarter ?? 1} ${props.goal.year}`;
  const m = MONTH_SHORT[(props.goal.month ?? 1) - 1] ?? 'Jan';
  return `${m} ${props.goal.year}`;
});

const statusLabel = computed(() => {
  const map: Record<Goal['status'], string> = {
    not_started: 'Not Started',
    in_progress: 'In Progress',
    completed: 'Completed',
    paused: 'Paused',
  };
  return map[props.goal.status];
});

async function handleAddMilestone() {
  const title = newMilestoneTitle.value.trim();
  if (!title) return;
  addingMilestone.value = true;
  try {
    await store.addMilestone(props.goal.id, { title, completed: false });
    newMilestoneTitle.value = '';
  } catch (err) {
    toast.error('Could not add milestone', err instanceof Error ? err.message : undefined);
  } finally {
    addingMilestone.value = false;
  }
}

async function toggleMilestone(m: GoalMilestone) {
  try {
    await store.updateMilestone(props.goal.id, m.id, { completed: !m.completed });
  } catch (err) {
    toast.error('Update failed', err instanceof Error ? err.message : undefined);
  }
}

async function removeMilestone(m: GoalMilestone) {
  try {
    await store.deleteMilestone(props.goal.id, m.id);
  } catch (err) {
    toast.error('Delete failed', err instanceof Error ? err.message : undefined);
  }
}
</script>

<template>
  <Card class="flex flex-col">
    <CardHeader class="pb-3 space-y-2.5">
      <div class="flex items-start justify-between gap-2">
        <div class="flex flex-wrap items-center gap-1.5">
          <Badge variant="default" class="text-[10px] font-mono">{{ horizonBadge }}</Badge>
          <Badge variant="secondary" class="text-[10px] capitalize">{{ props.goal.category }}</Badge>
          <Badge
            :variant="props.goal.status === 'completed' ? 'default' : 'outline'"
            class="text-[10px]"
          >
            {{ statusLabel }}
          </Badge>
        </div>

        <Button
          variant="ghost"
          size="icon-sm"
          type="button"
          aria-label="Edit goal"
          class="text-muted-foreground hover:text-foreground shrink-0"
          @click="emit('edit', props.goal)"
        >
          <Pencil class="size-3.5" />
        </Button>
      </div>

      <div>
        <CardTitle class="text-base leading-snug">{{ props.goal.title }}</CardTitle>
        <CardDescription v-if="props.goal.description" class="mt-1 line-clamp-2">
          {{ props.goal.description }}
        </CardDescription>
      </div>

      <!-- Progress Bar -->
      <div class="space-y-1 pt-1">
        <div class="flex items-center justify-between text-xs">
          <span class="text-muted-foreground">
            {{
              props.goal.progressMode === 'auto' && props.goal.milestones.length > 0
                ? `${props.goal.milestones.filter((m) => m.completed).length} / ${props.goal.milestones.length} milestones`
                : 'Progress'
            }}
          </span>
          <span class="font-mono font-medium tabular-nums">{{ props.goal.progress }}%</span>
        </div>
        <div class="h-2 rounded-full bg-secondary overflow-hidden">
          <div
            class="h-full rounded-full bg-primary transition-all duration-300"
            :style="{ width: `${props.goal.progress}%` }"
          />
        </div>
      </div>
    </CardHeader>

    <CardContent class="pt-0 space-y-3 flex-1 flex flex-col">
      <div class="flex items-center justify-between text-xs text-muted-foreground border-t border-border/60 pt-2.5">
        <span v-if="props.goal.targetDate" class="font-mono text-[11px]">
          Target: {{ props.goal.targetDate }}
        </span>
        <span v-else class="text-[11px]">No target date</span>

        <button
          type="button"
          class="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
          @click="expanded = !expanded"
        >
          <span>Milestones ({{ props.goal.milestones.length }})</span>
          <ChevronUp v-if="expanded" class="size-3.5" />
          <ChevronDown v-else class="size-3.5" />
        </button>
      </div>

      <div v-if="expanded" class="space-y-2">
        <div
          v-for="m in props.goal.milestones"
          :key="m.id"
          class="group flex items-center gap-2 rounded-lg border border-border/70 px-2.5 py-1.5 text-xs"
        >
          <button
            type="button"
            :aria-label="m.completed ? `Reopen ${m.title}` : `Complete ${m.title}`"
            :class="
              cn(
                'flex size-4 shrink-0 items-center justify-center rounded border transition-colors cursor-pointer',
                m.completed
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-input hover:border-primary',
              )
            "
            @click="toggleMilestone(m)"
          >
            <Check v-if="m.completed" class="size-3" />
          </button>
          <span :class="cn('flex-1 truncate', m.completed && 'line-through text-muted-foreground')">
            {{ m.title }}
          </span>
          <button
            type="button"
            aria-label="Delete milestone"
            class="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive cursor-pointer"
            @click="removeMilestone(m)"
          >
            <Trash2 class="size-3" />
          </button>
        </div>

        <form class="flex items-center gap-1.5 pt-1" @submit.prevent="handleAddMilestone">
          <Input
            v-model="newMilestoneTitle"
            type="text"
            placeholder="Add milestone step…"
            class="h-8 text-xs"
          />
          <Button
            type="submit"
            size="sm"
            variant="secondary"
            class="h-8 px-2.5"
            :disabled="addingMilestone || !newMilestoneTitle.trim()"
          >
            <Plus class="size-3.5" />
          </Button>
        </form>
      </div>
    </CardContent>
  </Card>
</template>

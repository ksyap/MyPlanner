<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue';
import { Check, Coffee, Pause, Play, RotateCcw, SkipForward, Timer } from 'lucide-vue-next';
import type { Task } from '@myplanner/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

type PomodoroPreset = '25-5' | '50-10';
type TimerPhase = 'focus' | 'break';

const props = defineProps<{
  activeDate: string;
  tasks: Task[];
}>();

const emit = defineEmits<{
  toggleTask: [task: Task];
}>();

const PRESETS: Record<PomodoroPreset, { label: string; focusMin: number; breakMin: number }> = {
  '25-5': { label: '25 / 5', focusMin: 25, breakMin: 5 },
  '50-10': { label: '50 / 10', focusMin: 50, breakMin: 10 },
};

const preset = ref<PomodoroPreset>('25-5');
const phase = ref<TimerPhase>('focus');
const isRunning = ref(false);
const remainingSeconds = ref(PRESETS['25-5'].focusMin * 60);
const linkedTaskId = ref<string>('');
const completedSessions = ref(0);

let intervalId: ReturnType<typeof setInterval> | null = null;

function storageKey(date: string) {
  return `myplanner-pomodoro-sessions-${date}`;
}

function loadSessionCount(date: string) {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(storageKey(date));
    const parsed = raw ? Number.parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function saveSessionCount(date: string, count: number) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(storageKey(date), String(count));
  } catch {
    // Ignore storage quota errors
  }
}

watch(
  () => props.activeDate,
  (nextDate) => {
    completedSessions.value = loadSessionCount(nextDate);
  },
  { immediate: true },
);

const linkableTasks = computed(() =>
  [...props.tasks]
    .filter((t) => t.status !== 'done')
    .sort((a, b) => Number(b.isTopPriority) - Number(a.isTopPriority)),
);

const linkedTask = computed(() =>
  props.tasks.find((t) => t.id === linkedTaskId.value) ?? null,
);

const totalPhaseSeconds = computed(() => {
  const cfg = PRESETS[preset.value];
  return (phase.value === 'focus' ? cfg.focusMin : cfg.breakMin) * 60;
});

const progressPercent = computed(() => {
  if (totalPhaseSeconds.value === 0) return 0;
  const elapsed = totalPhaseSeconds.value - remainingSeconds.value;
  return Math.max(0, Math.min(100, Math.round((elapsed / totalPhaseSeconds.value) * 100)));
});

const formattedTime = computed(() => {
  const mins = Math.floor(remainingSeconds.value / 60);
  const secs = remainingSeconds.value % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
});

function stopInterval() {
  if (intervalId !== null) {
    clearInterval(intervalId);
    intervalId = null;
  }
  isRunning.value = false;
}

function completePhase(autoCount: boolean) {
  stopInterval();
  if (phase.value === 'focus') {
    if (autoCount) {
      completedSessions.value += 1;
      saveSessionCount(props.activeDate, completedSessions.value);
    }
    phase.value = 'break';
    remainingSeconds.value = PRESETS[preset.value].breakMin * 60;
  } else {
    phase.value = 'focus';
    remainingSeconds.value = PRESETS[preset.value].focusMin * 60;
  }
}

function toggleRun() {
  if (isRunning.value) {
    stopInterval();
    return;
  }
  isRunning.value = true;
  intervalId = setInterval(() => {
    if (remainingSeconds.value <= 1) {
      completePhase(true);
    } else {
      remainingSeconds.value -= 1;
    }
  }, 1000);
}

function resetTimer() {
  stopInterval();
  remainingSeconds.value = totalPhaseSeconds.value;
}

function selectPreset(next: PomodoroPreset) {
  preset.value = next;
  stopInterval();
  remainingSeconds.value =
    (phase.value === 'focus' ? PRESETS[next].focusMin : PRESETS[next].breakMin) * 60;
}

function switchPhase(next: TimerPhase) {
  phase.value = next;
  stopInterval();
  remainingSeconds.value =
    (next === 'focus' ? PRESETS[preset.value].focusMin : PRESETS[preset.value].breakMin) * 60;
}

onUnmounted(() => {
  stopInterval();
});
</script>

<template>
  <Card class="flex flex-col">
    <CardHeader class="pb-3">
      <div class="flex items-start justify-between gap-2">
        <div class="space-y-0.5">
          <CardTitle class="flex items-center gap-2 text-sm">
            <Timer class="size-4 text-primary" />
            <span>Focus Session</span>
          </CardTitle>
          <CardDescription class="text-xs">
            Pomodoro rhythm · {{ completedSessions }} session{{ completedSessions === 1 ? '' : 's' }} done
          </CardDescription>
        </div>

        <div class="inline-flex shrink-0 rounded-lg border border-border bg-muted/40 p-0.5">
          <button
            v-for="(cfg, key) in PRESETS"
            :key="key"
            type="button"
            :class="
              cn(
                'whitespace-nowrap px-2.5 py-0.5 rounded-md text-[11px] font-medium tabular-nums transition-colors cursor-pointer',
                preset === key
                  ? 'bg-card text-foreground shadow-2xs'
                  : 'text-muted-foreground hover:text-foreground',
              )
            "
            @click="selectPreset(key as PomodoroPreset)"
          >
            {{ cfg.label }}
          </button>
        </div>
      </div>
    </CardHeader>

    <CardContent class="flex-1 flex flex-col justify-between space-y-4">
      <!-- Phase Pills -->
      <div class="flex items-center justify-center gap-1.5">
        <button
          type="button"
          :class="
            cn(
              'inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
              phase === 'focus'
                ? 'bg-primary/14 text-primary'
                : 'text-muted-foreground hover:bg-muted',
            )
          "
          @click="switchPhase('focus')"
        >
          <Timer class="size-3" />
          <span>Focus</span>
        </button>
        <button
          type="button"
          :class="
            cn(
              'inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
              phase === 'break'
                ? 'bg-warm/15 text-warm'
                : 'text-muted-foreground hover:bg-muted',
            )
          "
          @click="switchPhase('break')"
        >
          <Coffee class="size-3" />
          <span>Break</span>
        </button>
      </div>

      <!-- Countdown Clock -->
      <div class="text-center space-y-2.5 py-1">
        <p
          data-testid="pomodoro-time"
          class="text-4xl sm:text-5xl font-semibold tracking-tight tabular-nums text-foreground"
        >
          {{ formattedTime }}
        </p>
        <div class="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
          <div
            :class="
              cn(
                'h-full rounded-full transition-all duration-300',
                phase === 'focus' ? 'bg-primary' : 'bg-warm',
              )
            "
            :style="{ width: `${progressPercent}%` }"
          />
        </div>
      </div>

      <!-- Controls -->
      <div class="flex items-center justify-center gap-2">
        <Button type="button" size="sm" class="min-w-[96px]" @click="toggleRun">
          <Pause v-if="isRunning" class="size-3.5" />
          <Play v-else class="size-3.5" />
          <span>{{ isRunning ? 'Pause' : 'Start' }}</span>
        </Button>

        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          aria-label="Reset timer"
          title="Reset timer"
          @click="resetTimer"
        >
          <RotateCcw class="size-3.5" />
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Skip to next phase"
          title="Skip phase"
          @click="completePhase(false)"
        >
          <SkipForward class="size-3.5" />
        </Button>
      </div>

      <!-- Linked Priority / Task -->
      <div class="space-y-2 pt-2 border-t border-border/70">
        <label class="block text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          Linked Priority / Task
        </label>
        <select
          v-model="linkedTaskId"
          aria-label="Link task to focus session"
          class="flex h-8 w-full rounded-lg border border-input bg-background px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          <option value="">Free focus (no task linked)</option>
          <option v-for="task in linkableTasks" :key="task.id" :value="task.id">
            {{ task.isTopPriority ? '★ ' : '' }}{{ task.title }}
          </option>
        </select>

        <div
          v-if="linkedTask"
          class="flex items-center justify-between gap-2 rounded-lg border border-primary/25 bg-primary/6 px-2.5 py-1.5 text-xs"
        >
          <span
            :class="
              cn(
                'truncate font-medium',
                linkedTask.status === 'done' && 'line-through text-muted-foreground',
              )
            "
          >
            {{ linkedTask.title }}
          </span>
          <Button
            variant="ghost"
            size="sm"
            type="button"
            class="h-6 px-2 text-[11px] shrink-0"
            @click="emit('toggleTask', linkedTask)"
          >
            <Check class="size-3" />
            <span>{{ linkedTask.status === 'done' ? 'Done' : 'Complete' }}</span>
          </Button>
        </div>

        <div class="flex items-center justify-between text-[11px] text-muted-foreground">
          <span>Completed today</span>
          <Badge variant="secondary" class="text-[10px] py-0 px-1.5 tabular-nums">
            {{ completedSessions }}
          </Badge>
        </div>
      </div>
    </CardContent>
  </Card>
</template>

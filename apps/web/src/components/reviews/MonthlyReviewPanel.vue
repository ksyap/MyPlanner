<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { Save } from 'lucide-vue-next';
import { formatMYR, PLANNER_YEAR } from '@myplanner/shared';
import { useReviewsStore } from '@/stores/reviews.store';
import { useToast } from '@/composables/useToast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

const store = useReviewsStore();
const toast = useToast();

const MONTHS_2027 = [
  { key: `${PLANNER_YEAR}-01`, short: 'Jan', full: 'January 2027' },
  { key: `${PLANNER_YEAR}-02`, short: 'Feb', full: 'February 2027' },
  { key: `${PLANNER_YEAR}-03`, short: 'Mar', full: 'March 2027' },
  { key: `${PLANNER_YEAR}-04`, short: 'Apr', full: 'April 2027' },
  { key: `${PLANNER_YEAR}-05`, short: 'May', full: 'May 2027' },
  { key: `${PLANNER_YEAR}-06`, short: 'Jun', full: 'June 2027' },
  { key: `${PLANNER_YEAR}-07`, short: 'Jul', full: 'July 2027' },
  { key: `${PLANNER_YEAR}-08`, short: 'Aug', full: 'August 2027' },
  { key: `${PLANNER_YEAR}-09`, short: 'Sep', full: 'September 2027' },
  { key: `${PLANNER_YEAR}-10`, short: 'Oct', full: 'October 2027' },
  { key: `${PLANNER_YEAR}-11`, short: 'Nov', full: 'November 2027' },
  { key: `${PLANNER_YEAR}-12`, short: 'Dec', full: 'December 2027' },
];

const selectedMonth = ref<string>(`${PLANNER_YEAR}-01`);

const form = reactive({
  achievements: '',
  goalsSummary: '',
  memorableMoments: '',
  challenges: '',
  improvements: '',
  nextMonthFocus: '',
  rating: null as number | null,
});

const selectedMonthLabel = computed(
  () => MONTHS_2027.find((m) => m.key === selectedMonth.value)?.full ?? selectedMonth.value,
);

const reviewStatusMap = computed(() => {
  const map = new Map<string, number | null>();
  for (const r of store.yearReviews) {
    map.set(r.month, r.rating);
  }
  return map;
});

function hydrateForm() {
  const rev = store.activeReview;
  if (!rev) return;
  form.achievements = rev.achievements;
  form.goalsSummary = rev.goalsSummary;
  form.memorableMoments = rev.memorableMoments;
  form.challenges = rev.challenges;
  form.improvements = rev.improvements;
  form.nextMonthFocus = rev.nextMonthFocus;
  form.rating = rev.rating;
}

async function selectMonth(monthKey: string) {
  selectedMonth.value = monthKey;
  try {
    await store.fetchMonthDetail(monthKey);
    hydrateForm();
  } catch (err) {
    toast.error('Could not load month review', err instanceof Error ? err.message : undefined);
  }
}

async function handleSave() {
  try {
    await store.saveMonthlyReview(selectedMonth.value, {
      achievements: form.achievements,
      goalsSummary: form.goalsSummary,
      memorableMoments: form.memorableMoments,
      challenges: form.challenges,
      improvements: form.improvements,
      nextMonthFocus: form.nextMonthFocus,
      rating: form.rating,
    });
    toast.success('Monthly review saved', selectedMonthLabel.value);
  } catch (err) {
    toast.error('Save failed', err instanceof Error ? err.message : undefined);
  }
}

onMounted(async () => {
  await store.fetchYearReviews(PLANNER_YEAR).catch(() => {});
  await selectMonth(selectedMonth.value);
});
</script>

<template>
  <div class="space-y-6">
    <!-- Jan-Dec 2027 Month Selector Strip -->
    <div class="no-print grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-12 gap-1.5">
      <button
        v-for="m in MONTHS_2027"
        :key="m.key"
        type="button"
        :class="
          cn(
            'flex flex-col items-center justify-center rounded-xl border py-2 px-1.5 transition-colors cursor-pointer',
            selectedMonth === m.key
              ? 'border-primary bg-primary text-primary-foreground'
              : reviewStatusMap.has(m.key)
                ? 'border-primary/35 bg-primary/8 text-foreground hover:bg-primary/14'
                : 'border-border bg-card text-muted-foreground hover:text-foreground hover:bg-accent/60',
          )
        "
        @click="selectMonth(m.key)"
      >
        <span class="text-xs font-medium">{{ m.short }}</span>
        <span class="font-mono text-[10px] opacity-80">
          {{
            reviewStatusMap.has(m.key)
              ? reviewStatusMap.get(m.key) !== null
                ? `${reviewStatusMap.get(m.key)}/10`
                : '✓'
              : '—'
          }}
        </span>
      </button>
    </div>

    <!-- Auto-Aggregated Monthly Snapshot -->
    <div v-if="store.loadingMonth && !store.activeSnapshot" class="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <Skeleton v-for="n in 4" :key="n" class="h-20 rounded-xl" />
    </div>

    <div v-else-if="store.activeSnapshot" class="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <Card>
        <CardContent class="p-4">
          <p class="text-xs text-muted-foreground">Tasks Completed</p>
          <p class="font-mono text-xl font-medium tabular-nums mt-0.5">
            {{ store.activeSnapshot.tasksCompleted }} / {{ store.activeSnapshot.tasksTotal }}
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardContent class="p-4">
          <p class="text-xs text-muted-foreground">Habit Check-ins</p>
          <p class="font-mono text-xl font-medium tabular-nums mt-0.5 text-primary">
            {{ store.activeSnapshot.habitCheckIns }}
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardContent class="p-4">
          <p class="text-xs text-muted-foreground">Journal &amp; Avg Mood</p>
          <p class="font-mono text-xl font-medium tabular-nums mt-0.5">
            {{ store.activeSnapshot.journalEntriesCount }}
            <span class="text-xs text-muted-foreground">
              ({{ store.activeSnapshot.averageMood ? `${store.activeSnapshot.averageMood}/5` : '—' }})
            </span>
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardContent class="p-4">
          <p class="text-xs text-muted-foreground">Net Savings (MYR)</p>
          <p class="font-mono text-xl font-medium tabular-nums mt-0.5">
            {{ formatMYR(store.activeSnapshot.netSavingsSen) }}
          </p>
        </CardContent>
      </Card>
    </div>

    <!-- Monthly Reflection Template -->
    <Card>
      <CardHeader class="border-b border-border/70 pb-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <Badge variant="outline" class="font-mono text-[11px] mb-1">{{ selectedMonth }}</Badge>
            <CardTitle class="font-editorial text-2xl font-medium">
              {{ selectedMonthLabel }} Review
            </CardTitle>
            <CardDescription>
              Reflect honestly on progress, challenges, and intentions for the month ahead.
            </CardDescription>
          </div>
          <Button size="sm" type="button" class="no-print" :disabled="store.saving" @click="handleSave">
            <Save class="size-3.5" />
            <span>{{ store.saving ? 'Saving…' : 'Save Review' }}</span>
          </Button>
        </div>
      </CardHeader>

      <CardContent class="p-5 sm:p-6 space-y-5">
        <!-- 1-10 Rating -->
        <div class="space-y-2">
          <Label>Overall Month Rating (1–10)</Label>
          <div class="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
            <button
              v-for="score in 10"
              :key="score"
              type="button"
              :class="
                cn(
                  'h-9 rounded-lg border font-mono text-xs font-medium transition-colors cursor-pointer',
                  form.rating === score
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-input bg-background text-muted-foreground hover:text-foreground',
                )
              "
              @click="form.rating = form.rating === score ? null : score"
            >
              {{ score }}
            </button>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="space-y-1.5">
            <Label for="rev-achievements">Key Achievements</Label>
            <Textarea
              id="rev-achievements"
              v-model="form.achievements"
              placeholder="What wins or milestones are you proud of this month?"
              class="min-h-[96px]"
            />
          </div>

          <div class="space-y-1.5">
            <Label for="rev-goals">Goals Completed &amp; Progress</Label>
            <Textarea
              id="rev-goals"
              v-model="form.goalsSummary"
              placeholder="Which annual, quarterly, or monthly goals moved forward?"
              class="min-h-[96px]"
            />
          </div>

          <div class="space-y-1.5">
            <Label for="rev-moments">Memorable Moments</Label>
            <Textarea
              id="rev-moments"
              v-model="form.memorableMoments"
              placeholder="Highlights with family, friends, travel, or quiet personal moments…"
              class="min-h-[96px]"
            />
          </div>

          <div class="space-y-1.5">
            <Label for="rev-challenges">Challenges Faced</Label>
            <Textarea
              id="rev-challenges"
              v-model="form.challenges"
              placeholder="Where did friction, stress, or distractions show up?"
              class="min-h-[96px]"
            />
          </div>

          <div class="space-y-1.5">
            <Label for="rev-improvements">What to Improve</Label>
            <Textarea
              id="rev-improvements"
              v-model="form.improvements"
              placeholder="Small system tweaks or habits to refine…"
              class="min-h-[96px]"
            />
          </div>

          <div class="space-y-1.5">
            <Label for="rev-next">Focus Notes for Next Month</Label>
            <Textarea
              id="rev-next"
              v-model="form.nextMonthFocus"
              placeholder="Top 2–3 priorities and energy intentions for next month…"
              class="min-h-[96px]"
            />
          </div>
        </div>

        <div class="no-print flex justify-end pt-2">
          <Button size="sm" type="button" :disabled="store.saving" @click="handleSave">
            <Save class="size-3.5" />
            <span>{{ store.saving ? 'Saving…' : 'Save Monthly Review' }}</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  </div>
</template>

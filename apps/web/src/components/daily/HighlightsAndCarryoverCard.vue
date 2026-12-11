<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { ArrowRightCircle, Plus, Save, Sparkles, X } from 'lucide-vue-next';
import { addDaysISO } from '@myplanner/shared';
import { useDailyPlannerStore } from '@/stores/daily-planner.store';
import { useToast } from '@/composables/useToast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';

const emit = defineEmits<{
  navigateDate: [date: string];
}>();

const store = useDailyPlannerStore();
const toast = useToast();

const highlights = ref('');
const notes = ref('');
const tomorrowItems = ref<string[]>([]);
const newTomorrowItem = ref('');
const carryingOver = ref(false);

watch(
  () => store.plan,
  (next) => {
    highlights.value = next.highlights;
    notes.value = next.notes;
    tomorrowItems.value = [...next.tomorrowPriorities];
  },
  { immediate: true, deep: true },
);

const isDirty = computed(() => {
  return (
    highlights.value !== store.plan.highlights ||
    notes.value !== store.plan.notes ||
    JSON.stringify(tomorrowItems.value) !== JSON.stringify(store.plan.tomorrowPriorities)
  );
});

const incompleteTaskCount = computed(
  () => store.tasks.filter((t) => t.status !== 'done' && t.scheduledDate === store.activeDate).length,
);

const tomorrowDate = computed(() => addDaysISO(store.activeDate, 1));

function addTomorrowPriority() {
  const value = newTomorrowItem.value.trim();
  if (!value) return;
  tomorrowItems.value = [...tomorrowItems.value, value];
  newTomorrowItem.value = '';
}

function removeTomorrowPriority(index: number) {
  tomorrowItems.value = tomorrowItems.value.filter((_, i) => i !== index);
}

async function handleSave() {
  try {
    await store.savePlan({
      highlights: highlights.value,
      notes: notes.value,
      tomorrowPriorities: tomorrowItems.value,
    });
    toast.success('Daily reflection saved');
  } catch (err) {
    toast.error('Could not save notes', err instanceof Error ? err.message : undefined);
  }
}

async function handleCarryover() {
  carryingOver.value = true;
  try {
    if (isDirty.value) {
      await store.savePlan({
        highlights: highlights.value,
        notes: notes.value,
        tomorrowPriorities: tomorrowItems.value,
      });
    }
    const result = await store.carryoverToTomorrow({
      includeIncompleteTasks: true,
      promoteTomorrowPriorities: true,
    });
    toast.success(
      `Carried over to ${result.toDate}`,
      `${result.movedCount} incomplete task(s) moved and ${result.promotedCount} priority item(s) created.`,
    );
    emit('navigateDate', result.toDate);
  } catch (err) {
    toast.error('Carryover failed', err instanceof Error ? err.message : undefined);
  } finally {
    carryingOver.value = false;
  }
}
</script>

<template>
  <Card class="print-avoid-break">
    <CardHeader class="pb-3">
      <div class="flex items-center justify-between gap-2">
        <div class="space-y-0.5">
          <CardTitle class="flex items-center gap-2 text-base">
            <Sparkles class="size-4 text-primary" />
            <span>Highlights &amp; Tomorrow Carryover</span>
          </CardTitle>
          <CardDescription>Capture wins and prepare a smooth handoff for tomorrow.</CardDescription>
        </div>
        <Button
          variant="outline"
          size="sm"
          type="button"
          class="no-print"
          :disabled="!isDirty || store.savingPlan"
          @click="handleSave"
        >
          <Save class="size-3.5" />
          <span>{{ store.savingPlan ? 'Saving…' : isDirty ? 'Save' : 'Saved' }}</span>
        </Button>
      </div>
    </CardHeader>

    <CardContent class="space-y-4">
      <div class="space-y-1.5">
        <Label for="daily-highlights">Daily Highlights</Label>
        <Textarea
          id="daily-highlights"
          v-model="highlights"
          placeholder="What went well today? Any meaningful moments or breakthroughs?"
          class="min-h-[76px]"
        />
      </div>

      <div class="space-y-1.5">
        <Label for="daily-notes">Scratchpad &amp; Notes</Label>
        <Textarea
          id="daily-notes"
          v-model="notes"
          placeholder="Quick meeting notes, ideas, or reminders…"
          class="min-h-[72px]"
        />
      </div>

      <Separator />

      <div class="space-y-2.5">
        <div class="flex items-center justify-between">
          <Label>Tomorrow's Priorities ({{ tomorrowDate }})</Label>
          <span class="text-xs text-muted-foreground tabular-nums">
            {{ tomorrowItems.length }} queued
          </span>
        </div>

        <ul v-if="tomorrowItems.length > 0" class="space-y-1.5">
          <li
            v-for="(item, index) in tomorrowItems"
            :key="`${item}-${index}`"
            class="flex items-center justify-between gap-2 rounded-lg border border-border/80 bg-background/60 px-3 py-1.5 text-sm"
          >
            <span class="truncate">{{ index + 1 }}. {{ item }}</span>
            <button
              type="button"
              aria-label="Remove tomorrow priority"
              class="no-print text-muted-foreground hover:text-destructive cursor-pointer"
              @click="removeTomorrowPriority(index)"
            >
              <X class="size-3.5" />
            </button>
          </li>
        </ul>

        <form class="no-print flex items-center gap-2" @submit.prevent="addTomorrowPriority">
          <Input
            v-model="newTomorrowItem"
            type="text"
            placeholder="Jot down a priority for tomorrow…"
            class="h-8 text-xs"
          />
          <Button
            type="submit"
            variant="secondary"
            size="sm"
            :disabled="!newTomorrowItem.trim()"
          >
            <Plus class="size-3.5" />
            <span>Queue</span>
          </Button>
        </form>

        <div
          class="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl bg-secondary/70 p-3 mt-2"
        >
          <p class="text-xs text-muted-foreground">
            Move {{ incompleteTaskCount }} unfinished task(s) &amp; promote
            {{ tomorrowItems.length }} queued item(s) into {{ tomorrowDate }}.
          </p>
          <Button
            type="button"
            size="sm"
            variant="default"
            class="shrink-0"
            :disabled="carryingOver || (incompleteTaskCount === 0 && tomorrowItems.length === 0)"
            @click="handleCarryover"
          >
            <ArrowRightCircle class="size-3.5" />
            <span>{{ carryingOver ? 'Moving…' : 'Carry Over to Tomorrow' }}</span>
          </Button>
        </div>
      </div>
    </CardContent>
  </Card>
</template>

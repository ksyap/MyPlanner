<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { RouterLink } from 'vue-router';
import { ArrowRight, BookOpen, Heart, PenLine, Save } from 'lucide-vue-next';
import {
  MOOD_LEVELS,
  type DashboardReflectionPreview,
  type UpsertJournalEntryInput,
} from '@myplanner/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

const props = defineProps<{
  reflection: DashboardReflectionPreview;
}>();

const emit = defineEmits<{
  saveQuickReflection: [input: UpsertJournalEntryInput];
}>();

const quickMode = ref(false);
const saving = ref(false);

const quickForm = reactive({
  mood: null as number | null,
  reflection: '',
  gratitudeLine: '',
});

watch(
  () => props.reflection,
  (next) => {
    quickForm.mood = next.mood;
    quickForm.reflection = next.reflection;
    quickForm.gratitudeLine = next.gratitude[0] ?? '';
    quickMode.value = false;
    saving.value = false;
  },
  { immediate: true, deep: true },
);

const moodMeta = computed(() =>
  MOOD_LEVELS.find((m) => m.value === props.reflection.mood) ?? null,
);

const journalLink = computed(() => ({
  path: '/journal',
  query: { date: props.reflection.date },
}));

function handleQuickSave() {
  saving.value = true;
  const gratitudeList = quickForm.gratitudeLine.trim()
    ? Array.from(new Set([quickForm.gratitudeLine.trim(), ...props.reflection.gratitude.slice(1)]))
    : props.reflection.gratitude;

  emit('saveQuickReflection', {
    mood: quickForm.mood,
    reflection: quickForm.reflection.trim(),
    gratitude: gratitudeList,
  });
}
</script>

<template>
  <Card class="flex flex-col">
    <CardHeader class="flex-row items-start justify-between gap-2 space-y-0 pb-3">
      <div class="space-y-0.5">
        <CardTitle class="flex items-center gap-2 text-sm">
          <BookOpen class="size-4 text-primary" />
          <span>Daily Reflection &amp; Journal</span>
        </CardTitle>
        <CardDescription class="text-xs tabular-nums">
          {{ reflection.date }}
        </CardDescription>
      </div>

      <div class="flex items-center gap-2">
        <Button
          v-if="reflection.exists && !quickMode"
          variant="ghost"
          size="sm"
          type="button"
          class="no-print h-7 px-2 text-xs text-muted-foreground"
          @click="quickMode = true"
        >
          <PenLine class="size-3" />
          <span>Quick Edit</span>
        </Button>
        <RouterLink
          :to="journalLink"
          class="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
        >
          <span>{{ reflection.exists ? 'Open Journal' : 'Write Full Entry' }}</span>
          <ArrowRight class="size-3" />
        </RouterLink>
      </div>
    </CardHeader>

    <CardContent class="flex-1 flex flex-col justify-between space-y-3">
      <!-- Existing Entry Preview -->
      <div v-if="reflection.exists && !quickMode" class="space-y-3">
        <div class="flex flex-wrap items-center gap-2">
          <Badge v-if="moodMeta" variant="warm" class="text-[11px] tabular-nums">
            Mood {{ reflection.mood }}/5 · {{ moodMeta.label }}
          </Badge>
          <span v-if="reflection.title" class="text-sm font-medium text-foreground">
            {{ reflection.title }}
          </span>
        </div>

        <p
          v-if="reflection.snippet"
          class="text-sm text-foreground/85 leading-relaxed border-l-2 border-primary/40 pl-3 italic font-editorial"
        >
          {{ reflection.snippet }}
        </p>

        <div v-if="reflection.gratitude.length > 0" class="space-y-1.5">
          <p class="flex items-center gap-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            <Heart class="size-3 text-warm" />
            <span>Gratitude</span>
          </p>
          <div class="flex flex-wrap gap-1.5">
            <Badge
              v-for="(item, idx) in reflection.gratitude.slice(0, 3)"
              :key="`${item}-${idx}`"
              variant="secondary"
              class="text-[11px] font-normal max-w-full truncate"
            >
              {{ item }}
            </Badge>
          </div>
        </div>
      </div>

      <!-- Quick-Entry Prompt (when no entry yet OR in Quick Edit mode) -->
      <form v-else class="space-y-3" @submit.prevent="handleQuickSave">
        <div class="space-y-1">
          <span class="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            How does {{ reflection.date }} feel? (Mood 1–5)
          </span>
          <div class="flex items-center gap-1.5">
            <button
              v-for="m in MOOD_LEVELS"
              :key="m.value"
              type="button"
              :title="`${m.value} - ${m.label}`"
              :class="
                cn(
                  'flex-1 h-8 rounded-lg border text-xs font-medium tabular-nums transition-colors cursor-pointer',
                  quickForm.mood === m.value
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-input bg-background text-muted-foreground hover:text-foreground',
                )
              "
              @click="quickForm.mood = quickForm.mood === m.value ? null : m.value"
            >
              {{ m.value }}
            </button>
          </div>
        </div>

        <Textarea
          v-model="quickForm.reflection"
          placeholder="Capture a quick reflection, highlight, or thought for today…"
          class="min-h-[68px] text-xs"
        />

        <div class="flex items-center gap-2">
          <Input
            v-model="quickForm.gratitudeLine"
            type="text"
            placeholder="One thing you're grateful for…"
            class="h-8 text-xs flex-1"
          />
          <Button
            type="submit"
            size="sm"
            class="h-8 text-xs shrink-0"
            :disabled="
              saving ||
              (quickForm.mood === null &&
                !quickForm.reflection.trim() &&
                !quickForm.gratitudeLine.trim())
            "
          >
            <Save class="size-3.5" />
            <span>{{ saving ? 'Saving…' : 'Save' }}</span>
          </Button>
        </div>

        <div v-if="quickMode" class="flex justify-end">
          <button
            type="button"
            class="text-[11px] text-muted-foreground hover:text-foreground cursor-pointer"
            @click="quickMode = false"
          >
            Cancel quick edit
          </button>
        </div>
      </form>
    </CardContent>
  </Card>
</template>

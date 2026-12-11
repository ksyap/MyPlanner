<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import {
  BookOpen,
  Calendar,
  Heart,
  Plus,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-vue-next';
import {
  MOOD_LEVELS,
  formatDisplayDate,
  isValidISODate,
  todayMYT,
} from '@myplanner/shared';
import { useJournalStore } from '@/stores/journal.store';
import { useToast } from '@/composables/useToast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import MarkdownEditor from '@/components/shared/MarkdownEditor.vue';
import ConfirmDialog from '@/components/shared/ConfirmDialog.vue';
import EmptyState from '@/components/shared/EmptyState.vue';
import { cn } from '@/lib/utils';

const route = useRoute();
const store = useJournalStore();
const toast = useToast();

const initialQueryDate =
  typeof route.query.date === 'string' && isValidISODate(route.query.date)
    ? route.query.date
    : todayMYT();

const selectedDate = ref<string>(initialQueryDate);
const confirmDeleteOpen = ref(false);
const newGratitude = ref('');
const tagsInput = ref('');

const filters = reactive({
  search: '',
  mood: '' as string,
  from: '',
  to: '',
});

const form = reactive({
  title: '',
  contentMarkdown: '',
  mood: null as number | null,
  gratitude: [] as string[],
  reflection: '',
  memorableMoments: '',
  lessonsLearned: '',
});

const displaySelectedDate = computed(() => formatDisplayDate(selectedDate.value));

function populateFormFromActive() {
  const entry = store.activeEntry;
  if (entry && entry.date === selectedDate.value) {
    form.title = entry.title;
    form.contentMarkdown = entry.contentMarkdown;
    form.mood = entry.mood;
    form.gratitude = [...entry.gratitude];
    form.reflection = entry.reflection;
    form.memorableMoments = entry.memorableMoments;
    form.lessonsLearned = entry.lessonsLearned;
    tagsInput.value = entry.tags.join(', ');
  } else {
    form.title = '';
    form.contentMarkdown = '';
    form.mood = null;
    form.gratitude = [];
    form.reflection = '';
    form.memorableMoments = '';
    form.lessonsLearned = '';
    tagsInput.value = '';
  }
}

async function selectDate(date: string) {
  if (!isValidISODate(date)) return;
  selectedDate.value = date;
  try {
    await store.fetchEntryByDate(date);
    populateFormFromActive();
  } catch (err) {
    toast.error('Could not load entry', err instanceof Error ? err.message : undefined);
  }
}

async function applyFilters() {
  try {
    await store.fetchEntries({
      search: filters.search || undefined,
      mood: filters.mood ? Number(filters.mood) : undefined,
      from: filters.from || undefined,
      to: filters.to || undefined,
    });
  } catch (err) {
    toast.error('Search failed', err instanceof Error ? err.message : undefined);
  }
}

function clearFilters() {
  filters.search = '';
  filters.mood = '';
  filters.from = '';
  filters.to = '';
  void applyFilters();
}

function addGratitudeItem() {
  const value = newGratitude.value.trim();
  if (!value) return;
  form.gratitude = [...form.gratitude, value];
  newGratitude.value = '';
}

function removeGratitudeItem(index: number) {
  form.gratitude = form.gratitude.filter((_, i) => i !== index);
}

async function handleSave() {
  const tags = tagsInput.value
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  try {
    await store.saveEntry(selectedDate.value, {
      title: form.title.trim(),
      contentMarkdown: form.contentMarkdown,
      mood: form.mood,
      gratitude: form.gratitude,
      reflection: form.reflection,
      memorableMoments: form.memorableMoments,
      lessonsLearned: form.lessonsLearned,
      tags,
    });
    toast.success('Journal entry saved', selectedDate.value);
  } catch (err) {
    toast.error('Save failed', err instanceof Error ? err.message : undefined);
  }
}

async function handleDelete() {
  confirmDeleteOpen.value = false;
  try {
    await store.deleteEntry(selectedDate.value);
    populateFormFromActive();
    toast.push('Journal entry deleted');
  } catch (err) {
    toast.error('Delete failed', err instanceof Error ? err.message : undefined);
  }
}

function moodMeta(mood: number | null) {
  return MOOD_LEVELS.find((m) => m.value === mood) ?? null;
}

watch(
  () => (typeof route.query.date === 'string' ? route.query.date : ''),
  (queryDate) => {
    if (queryDate && isValidISODate(queryDate) && queryDate !== selectedDate.value) {
      void selectDate(queryDate);
    }
  },
);

onMounted(async () => {
  await Promise.all([
    store.fetchEntries().catch(() => {}),
    selectDate(selectedDate.value),
  ]);
});
</script>

<template>
  <div class="space-y-6">
    <!-- Header -->
    <header class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div class="space-y-1">
        <h2 class="font-editorial text-3xl sm:text-4xl font-medium tracking-tight">
          Private Journal
        </h2>
        <p class="text-sm text-muted-foreground">
          Daily Markdown reflections, mood, gratitude, and quiet lessons learned.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <label class="relative inline-flex items-center">
          <Calendar class="size-3.5 text-muted-foreground absolute left-2.5 pointer-events-none" />
          <input
            type="date"
            aria-label="Select journal date"
            :value="selectedDate"
            class="h-9 rounded-lg border border-border bg-card pl-8 pr-2.5 text-xs tabular-nums"
            @change="selectDate(($event.target as HTMLInputElement).value)"
          />
        </label>
        <Button size="sm" type="button" :disabled="store.saving" @click="handleSave">
          <Save class="size-3.5" />
          <span>{{ store.saving ? 'Saving…' : 'Save Entry' }}</span>
        </Button>
      </div>
    </header>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <!-- Left: Search & Archive List -->
      <aside class="lg:col-span-4 space-y-4">
        <Card>
          <CardHeader class="pb-3">
            <CardTitle class="text-sm">Entries &amp; Search</CardTitle>
            <CardDescription class="text-xs">Filter by keyword, mood, or date range.</CardDescription>
          </CardHeader>
          <CardContent class="space-y-3">
            <form class="space-y-2" @submit.prevent="applyFilters">
              <div class="relative">
                <Search class="size-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
                <Input
                  v-model="filters.search"
                  type="search"
                  placeholder="Search entries, gratitude, tags…"
                  class="pl-8 h-8 text-xs"
                />
              </div>

              <div class="grid grid-cols-2 gap-2">
                <select
                  v-model="filters.mood"
                  aria-label="Filter by mood"
                  class="h-8 rounded-lg border border-input bg-background px-2 text-xs"
                >
                  <option value="">All Moods</option>
                  <option v-for="m in MOOD_LEVELS" :key="m.value" :value="String(m.value)">
                    {{ m.value }}/5 · {{ m.label }}
                  </option>
                </select>

                <div class="flex gap-1">
                  <Button type="submit" size="sm" variant="secondary" class="h-8 flex-1 text-xs">
                    Filter
                  </Button>
                  <Button
                    v-if="filters.search || filters.mood || filters.from || filters.to"
                    type="button"
                    size="sm"
                    variant="ghost"
                    class="h-8 px-2 text-xs"
                    @click="clearFilters"
                  >
                    Clear
                  </Button>
                </div>
              </div>

              <div class="grid grid-cols-2 gap-2">
                <Input v-model="filters.from" type="date" aria-label="From date" class="h-8 text-[11px] tabular-nums" />
                <Input v-model="filters.to" type="date" aria-label="To date" class="h-8 text-[11px] tabular-nums" />
              </div>
            </form>

            <div v-if="store.entries.length > 0" class="space-y-1.5 max-h-[520px] overflow-y-auto pt-1">
              <button
                v-for="entry in store.entries"
                :key="entry.id"
                type="button"
                :class="
                  cn(
                    'w-full text-left rounded-xl border p-3 transition-colors cursor-pointer space-y-1',
                    selectedDate === entry.date
                      ? 'border-primary/45 bg-primary/8'
                      : 'border-border/75 bg-background/60 hover:bg-accent/60',
                  )
                "
                @click="selectDate(entry.date)"
              >
                <div class="flex items-center justify-between gap-2">
                  <span class="text-xs font-medium text-foreground tabular-nums">{{ entry.date }}</span>
                  <Badge
                    v-if="moodMeta(entry.mood)"
                    variant="outline"
                    class="text-[10px] py-0 px-1.5"
                  >
                    {{ entry.mood }}/5 · {{ moodMeta(entry.mood)?.label }}
                  </Badge>
                </div>
                <p class="text-sm font-medium truncate">
                  {{ entry.title || 'Untitled Reflection' }}
                </p>
                <p
                  v-if="entry.contentMarkdown || entry.reflection"
                  class="text-xs text-muted-foreground line-clamp-2"
                >
                  {{ entry.reflection || entry.contentMarkdown }}
                </p>
              </button>
            </div>

            <EmptyState
              v-else
              :icon="BookOpen"
              title="No matching entries"
              description="Write your first private journal entry on the right."
            />
          </CardContent>
        </Card>
      </aside>

      <!-- Right: Structured Daily Journal Editor -->
      <section class="lg:col-span-8 space-y-4">
        <Card>
          <CardHeader class="pb-4 border-b border-border/70">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="space-y-0.5">
                <p class="text-xs font-medium text-primary tabular-nums">{{ selectedDate }}</p>
                <CardTitle class="font-editorial text-2xl font-medium">
                  {{ displaySelectedDate }}
                </CardTitle>
              </div>
              <Button
                v-if="store.activeEntry && store.activeEntry.date === selectedDate"
                variant="ghost"
                size="sm"
                type="button"
                class="text-muted-foreground hover:text-destructive"
                @click="confirmDeleteOpen = true"
              >
                <Trash2 class="size-3.5" />
                <span>Delete</span>
              </Button>
            </div>
          </CardHeader>

          <CardContent class="p-5 sm:p-6 space-y-5">
            <!-- Title & Mood -->
            <div class="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
              <div class="sm:col-span-7 space-y-1.5">
                <Label for="journal-title">Entry Title</Label>
                <Input
                  id="journal-title"
                  v-model="form.title"
                  type="text"
                  placeholder="Give today a quiet headline…"
                />
              </div>

              <div class="sm:col-span-5 space-y-1.5">
                <Label>Mood Rating (1–5)</Label>
                <div class="flex items-center gap-1.5">
                  <button
                    v-for="m in MOOD_LEVELS"
                    :key="m.value"
                    type="button"
                    :title="`${m.value} - ${m.label}`"
                    :class="
                      cn(
                        'flex-1 h-9 rounded-lg border text-xs font-medium tabular-nums transition-colors cursor-pointer',
                        form.mood === m.value
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-input bg-background text-muted-foreground hover:text-foreground',
                      )
                    "
                    @click="form.mood = form.mood === m.value ? null : m.value"
                  >
                    {{ m.value }}
                  </button>
                </div>
              </div>
            </div>

            <!-- Markdown Body -->
            <div class="space-y-1.5">
              <Label>Journal Notes (Markdown)</Label>
              <MarkdownEditor v-model="form.contentMarkdown" />
            </div>

            <!-- Gratitude List -->
            <div class="space-y-2">
              <Label class="flex items-center gap-1.5">
                <Heart class="size-3.5 text-warm" />
                <span>Gratitude</span>
              </Label>

              <ul v-if="form.gratitude.length > 0" class="space-y-1.5">
                <li
                  v-for="(item, idx) in form.gratitude"
                  :key="`${item}-${idx}`"
                  class="flex items-center justify-between gap-2 rounded-lg border border-border/80 bg-muted/30 px-3 py-1.5 text-sm"
                >
                  <span>{{ idx + 1 }}. {{ item }}</span>
                  <button
                    type="button"
                    aria-label="Remove gratitude item"
                    class="text-muted-foreground hover:text-destructive cursor-pointer"
                    @click="removeGratitudeItem(idx)"
                  >
                    <X class="size-3.5" />
                  </button>
                </li>
              </ul>

              <form class="flex items-center gap-2" @submit.prevent="addGratitudeItem">
                <Input
                  v-model="newGratitude"
                  type="text"
                  placeholder="Something you're grateful for today…"
                  class="h-8 text-xs"
                />
                <Button type="submit" variant="secondary" size="sm" :disabled="!newGratitude.trim()">
                  <Plus class="size-3.5" />
                  <span>Add</span>
                </Button>
              </form>
            </div>

            <!-- Structured Prompts -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div class="space-y-1.5">
                <Label for="journal-reflection">Daily Reflection</Label>
                <Textarea
                  id="journal-reflection"
                  v-model="form.reflection"
                  placeholder="How did your energy, focus, and pace feel today?"
                  class="min-h-[84px]"
                />
              </div>

              <div class="space-y-1.5">
                <Label for="journal-moments">Memorable Moments</Label>
                <Textarea
                  id="journal-moments"
                  v-model="form.memorableMoments"
                  placeholder="A conversation, laugh, or detail worth remembering…"
                  class="min-h-[84px]"
                />
              </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div class="space-y-1.5">
                <Label for="journal-lessons">Lessons Learned</Label>
                <Textarea
                  id="journal-lessons"
                  v-model="form.lessonsLearned"
                  placeholder="One insight to carry forward…"
                  class="min-h-[76px]"
                />
              </div>

              <div class="space-y-1.5">
                <Label for="journal-tags">Tags (comma-separated)</Label>
                <Input
                  id="journal-tags"
                  v-model="tagsInput"
                  type="text"
                  placeholder="e.g. family, health, work, travel"
                />
              </div>
            </div>

            <div class="flex justify-end pt-2">
              <Button type="button" size="sm" :disabled="store.saving" @click="handleSave">
                <Save class="size-3.5" />
                <span>{{ store.saving ? 'Saving…' : 'Save Entry' }}</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>

    <ConfirmDialog
      :open="confirmDeleteOpen"
      title="Delete journal entry?"
      :description="`Permanently delete your journal entry for ${selectedDate}?`"
      confirm-label="Delete"
      @cancel="confirmDeleteOpen = false"
      @confirm="handleDelete"
    />
  </div>
</template>

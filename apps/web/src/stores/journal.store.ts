import { defineStore } from 'pinia';
import { ref } from 'vue';
import type {
  JournalEntry,
  ListJournalQuery,
  UpsertJournalEntryInput,
} from '@myplanner/shared';
import { apiClient, extractApiError } from '@/lib/api';

export const useJournalStore = defineStore('journal', () => {
  const entries = ref<JournalEntry[]>([]);
  const activeEntry = ref<JournalEntry | null>(null);
  const loadingList = ref(false);
  const loadingEntry = ref(false);
  const saving = ref(false);

  async function fetchEntries(filters?: Partial<ListJournalQuery>) {
    loadingList.value = true;
    try {
      const query: Record<string, string> = {};
      if (filters?.search?.trim()) query.search = filters.search.trim();
      if (filters?.mood) query.mood = String(filters.mood);
      if (filters?.from) query.from = filters.from;
      if (filters?.to) query.to = filters.to;

      const res = await apiClient.api.journal.$get({ query });
      if (!res.ok) {
        throw new Error(await extractApiError(res, 'Failed to load journal entries'));
      }
      const data = await res.json();
      entries.value = data.entries;
    } finally {
      loadingList.value = false;
    }
  }

  async function fetchEntryByDate(date: string) {
    loadingEntry.value = true;
    try {
      const res = await apiClient.api.journal[':date'].$get({ param: { date } });
      if (!res.ok) {
        throw new Error(await extractApiError(res, 'Failed to load journal entry'));
      }
      const data = await res.json();
      activeEntry.value = data.entry;
      return data.entry;
    } finally {
      loadingEntry.value = false;
    }
  }

  async function saveEntry(date: string, input: UpsertJournalEntryInput): Promise<JournalEntry> {
    saving.value = true;
    try {
      const res = await apiClient.api.journal[':date'].$put({
        param: { date },
        json: input,
      });
      if (!res.ok) {
        throw new Error(await extractApiError(res, 'Failed to save journal entry'));
      }
      const { entry } = await res.json();
      activeEntry.value = entry;
      const idx = entries.value.findIndex((e) => e.date === entry.date);
      if (idx >= 0) {
        entries.value[idx] = entry;
      } else {
        entries.value = [entry, ...entries.value].sort((a, b) => b.date.localeCompare(a.date));
      }
      return entry;
    } finally {
      saving.value = false;
    }
  }

  async function deleteEntry(date: string): Promise<void> {
    const res = await apiClient.api.journal[':date'].$delete({ param: { date } });
    if (!res.ok) {
      throw new Error(await extractApiError(res, 'Failed to delete journal entry'));
    }
    entries.value = entries.value.filter((e) => e.date !== date);
    if (activeEntry.value?.date === date) {
      activeEntry.value = null;
    }
  }

  return {
    entries,
    activeEntry,
    loadingList,
    loadingEntry,
    saving,
    fetchEntries,
    fetchEntryByDate,
    saveEntry,
    deleteEntry,
  };
});

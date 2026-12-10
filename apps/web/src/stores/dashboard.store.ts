import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { DashboardSummary, Task } from '@myplanner/shared';
import { apiClient, extractApiError } from '@/lib/api';

export const useDashboardStore = defineStore('dashboard', () => {
  const summary = ref<DashboardSummary | null>(null);
  const loading = ref(false);

  async function loadSummary(date?: string) {
    loading.value = true;
    try {
      const res = await apiClient.api.dashboard.$get(
        date ? { query: { date } } : {},
      );
      if (!res.ok) {
        throw new Error(await extractApiError(res, 'Failed to load dashboard summary'));
      }
      const data = await res.json();
      summary.value = data.summary;
      return data.summary;
    } finally {
      loading.value = false;
    }
  }

  async function toggleTaskStatus(task: Task) {
    const nextStatus = task.status === 'done' ? 'todo' : 'done';
    const res = await apiClient.api.tasks[':id'].$patch({
      param: { id: task.id },
      json: { status: nextStatus },
    });
    if (!res.ok) {
      throw new Error(await extractApiError(res, 'Failed to update task'));
    }
    await loadSummary(summary.value?.date);
  }

  return {
    summary,
    loading,
    loadSummary,
    toggleTaskStatus,
  };
});

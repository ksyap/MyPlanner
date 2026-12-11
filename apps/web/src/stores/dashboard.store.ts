import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import {
  addDaysISO,
  todayMYT,
  type CreateTaskInput,
  type CreateTimeBlockInput,
  type DashboardSummary,
  type Task,
  type UpdateTaskInput,
  type UpdateTimeBlockInput,
  type UpsertJournalEntryInput,
} from '@myplanner/shared';
import { apiClient, extractApiError } from '@/lib/api';

export const useDashboardStore = defineStore('dashboard', () => {
  const activeDate = ref<string>(todayMYT());
  const summary = ref<DashboardSummary | null>(null);
  const loading = ref(false);

  const habitLogSet = computed(() => {
    const set = new Set<string>();
    const logs = summary.value?.habits.weekLogs ?? [];
    for (const log of logs) {
      if (log.completed) {
        set.add(`${log.habitId}_${log.date}`);
      }
    }
    return set;
  });

  function isHabitCompleted(habitId: string, date: string): boolean {
    return habitLogSet.value.has(`${habitId}_${date}`);
  }

  async function loadSummary(date?: string) {
    const targetDate = date ?? activeDate.value;
    activeDate.value = targetDate;
    loading.value = true;
    try {
      const res = await apiClient.api.dashboard.$get({
        query: { date: targetDate },
      });
      if (!res.ok) {
        throw new Error(await extractApiError(res, 'Failed to load Today view'));
      }
      const data = await res.json();
      summary.value = data.summary;
      activeDate.value = data.summary.date;
      return data.summary;
    } finally {
      loading.value = false;
    }
  }

  async function addTask(input: CreateTaskInput) {
    const res = await apiClient.api.tasks.$post({
      json: {
        ...input,
        scheduledDate: input.scheduledDate === undefined ? activeDate.value : input.scheduledDate,
      },
    });
    if (!res.ok) {
      throw new Error(await extractApiError(res, 'Failed to add task'));
    }
    await loadSummary(activeDate.value);
  }

  async function updateTask(id: string, input: UpdateTaskInput) {
    const res = await apiClient.api.tasks[':id'].$patch({
      param: { id },
      json: input,
    });
    if (!res.ok) {
      throw new Error(await extractApiError(res, 'Failed to update task'));
    }
    await loadSummary(activeDate.value);
  }

  async function toggleTaskStatus(task: Task) {
    const nextStatus = task.status === 'done' ? 'todo' : 'done';
    await updateTask(task.id, { status: nextStatus });
  }

  async function toggleTopPriority(task: Task) {
    await updateTask(task.id, {
      isTopPriority: !task.isTopPriority,
      topPriorityRank: task.isTopPriority ? null : undefined,
    });
  }

  async function deleteTask(id: string) {
    const res = await apiClient.api.tasks[':id'].$delete({
      param: { id },
    });
    if (!res.ok) {
      throw new Error(await extractApiError(res, 'Failed to delete task'));
    }
    await loadSummary(activeDate.value);
  }

  async function carryoverFromYesterday() {
    const toDate = activeDate.value;
    const fromDate = summary.value?.tasks.yesterdayDate ?? addDaysISO(toDate, -1);
    const res = await apiClient.api.tasks.carryover.$post({
      json: {
        fromDate,
        toDate,
        includeIncompleteTasks: true,
        promoteTomorrowPriorities: true,
      },
    });
    if (!res.ok) {
      throw new Error(await extractApiError(res, 'Failed to carry over tasks'));
    }
    const result = await res.json();
    await loadSummary(toDate);
    return result;
  }

  async function addTimeBlock(input: CreateTimeBlockInput) {
    const res = await apiClient.api['daily-plans'][':date']['time-blocks'].$post({
      param: { date: activeDate.value },
      json: input,
    });
    if (!res.ok) {
      throw new Error(await extractApiError(res, 'Failed to add time block'));
    }
    await loadSummary(activeDate.value);
  }

  async function updateTimeBlock(blockId: string, input: UpdateTimeBlockInput) {
    const res = await apiClient.api['daily-plans'][':date']['time-blocks'][':blockId'].$patch({
      param: { date: activeDate.value, blockId },
      json: input,
    });
    if (!res.ok) {
      throw new Error(await extractApiError(res, 'Failed to update time block'));
    }
    await loadSummary(activeDate.value);
  }

  async function deleteTimeBlock(blockId: string) {
    const res = await apiClient.api['daily-plans'][':date']['time-blocks'][':blockId'].$delete({
      param: { date: activeDate.value, blockId },
    });
    if (!res.ok) {
      throw new Error(await extractApiError(res, 'Failed to delete time block'));
    }
    await loadSummary(activeDate.value);
  }

  async function toggleHabitLog(habitId: string, date: string) {
    const nextCompleted = !isHabitCompleted(habitId, date);
    const prevSummary = summary.value;

    // Optimistic local log update for crisp one-click responsiveness
    if (summary.value) {
      const prevLogs = summary.value.habits.weekLogs;
      const nextLogs = nextCompleted
        ? [
            ...prevLogs,
            {
              id: `optimistic_${habitId}_${date}`,
              habitId,
              date,
              completed: true,
              count: 1,
              note: null,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
          ]
        : prevLogs.filter((l) => !(l.habitId === habitId && l.date === date));

      summary.value = {
        ...summary.value,
        habits: {
          ...summary.value.habits,
          weekLogs: nextLogs,
        },
      };
    }

    try {
      const res = await apiClient.api.habits[':id'].logs.$put({
        param: { id: habitId },
        json: { date, completed: nextCompleted },
      });
      if (!res.ok) {
        throw new Error(await extractApiError(res, 'Failed to update habit check-in'));
      }
      await loadSummary(activeDate.value);
    } catch (err) {
      if (prevSummary) {
        summary.value = prevSummary;
      }
      throw err;
    }
  }

  async function seedStarterHabits() {
    const res = await apiClient.api.habits['seed-starters'].$post();
    if (!res.ok) {
      throw new Error(await extractApiError(res, 'Failed to load starter habits'));
    }
    const result = await res.json();
    await loadSummary(activeDate.value);
    return result.created;
  }

  async function saveQuickReflection(input: UpsertJournalEntryInput) {
    const res = await apiClient.api.journal[':date'].$put({
      param: { date: activeDate.value },
      json: input,
    });
    if (!res.ok) {
      throw new Error(await extractApiError(res, 'Failed to save reflection'));
    }
    await loadSummary(activeDate.value);
  }

  return {
    activeDate,
    summary,
    loading,
    isHabitCompleted,
    loadSummary,
    addTask,
    updateTask,
    toggleTaskStatus,
    toggleTopPriority,
    deleteTask,
    carryoverFromYesterday,
    addTimeBlock,
    updateTimeBlock,
    deleteTimeBlock,
    toggleHabitLog,
    seedStarterHabits,
    saveQuickReflection,
  };
});

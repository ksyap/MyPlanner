import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import {
  todayMYT,
  type CreateHabitInput,
  type Habit,
  type HabitDailyTrendPoint,
  type HabitLog,
  type UpdateHabitInput,
} from '@myplanner/shared';
import { apiClient, extractApiError } from '@/lib/api';

export const useHabitsStore = defineStore('habits', () => {
  const referenceDate = ref<string>(todayMYT());
  const habits = ref<Habit[]>([]);
  const logs = ref<HabitLog[]>([]);
  const dailyTrend = ref<HabitDailyTrendPoint[]>([]);
  const loading = ref(false);

  const logLookup = computed(() => {
    const set = new Set<string>();
    for (const log of logs.value) {
      if (log.completed) {
        set.add(`${log.habitId}_${log.date}`);
      }
    }
    return set;
  });

  function isCompleted(habitId: string, date: string): boolean {
    return logLookup.value.has(`${habitId}_${date}`);
  }

  async function fetchHabits(date?: string, trendDays = 14) {
    loading.value = true;
    try {
      const targetDate = date ?? referenceDate.value;
      const res = await apiClient.api.habits.$get({
        query: {
          date: targetDate,
          trendDays: String(trendDays),
        },
      });
      if (!res.ok) {
        throw new Error(await extractApiError(res, 'Failed to load habits'));
      }
      const data = await res.json();
      referenceDate.value = data.referenceDate;
      habits.value = data.habits;
      logs.value = data.logs;
      dailyTrend.value = data.dailyTrend;
    } finally {
      loading.value = false;
    }
  }

  async function createHabit(input: CreateHabitInput) {
    const res = await apiClient.api.habits.$post({ json: input });
    if (!res.ok) {
      throw new Error(await extractApiError(res, 'Failed to create habit'));
    }
    await fetchHabits(referenceDate.value);
  }

  async function updateHabit(id: string, input: UpdateHabitInput) {
    const res = await apiClient.api.habits[':id'].$patch({
      param: { id },
      json: input,
    });
    if (!res.ok) {
      throw new Error(await extractApiError(res, 'Failed to update habit'));
    }
    await fetchHabits(referenceDate.value);
  }

  async function deleteHabit(id: string) {
    const res = await apiClient.api.habits[':id'].$delete({ param: { id } });
    if (!res.ok) {
      throw new Error(await extractApiError(res, 'Failed to delete habit'));
    }
    await fetchHabits(referenceDate.value);
  }

  async function toggleLog(habitId: string, date: string) {
    const nextCompleted = !isCompleted(habitId, date);

    // Optimistic local log update
    const prevLogs = [...logs.value];
    if (nextCompleted) {
      logs.value = [
        ...logs.value,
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
      ];
    } else {
      logs.value = logs.value.filter((l) => !(l.habitId === habitId && l.date === date));
    }

    try {
      const res = await apiClient.api.habits[':id'].logs.$put({
        param: { id: habitId },
        json: { date, completed: nextCompleted },
      });
      if (!res.ok) {
        throw new Error(await extractApiError(res, 'Failed to save check-in'));
      }
      await fetchHabits(referenceDate.value);
    } catch (err) {
      logs.value = prevLogs;
      throw err;
    }
  }

  async function seedStarterHabits() {
    const res = await apiClient.api.habits['seed-starters'].$post();
    if (!res.ok) {
      throw new Error(await extractApiError(res, 'Failed to seed starter habits'));
    }
    const result = await res.json();
    await fetchHabits(referenceDate.value);
    return result.created;
  }

  return {
    referenceDate,
    habits,
    logs,
    dailyTrend,
    loading,
    isCompleted,
    fetchHabits,
    createHabit,
    updateHabit,
    deleteHabit,
    toggleLog,
    seedStarterHabits,
  };
});

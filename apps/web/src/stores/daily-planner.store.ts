import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import {
  addDaysISO,
  todayMYT,
  type CreateTaskInput,
  type CreateTimeBlockInput,
  type DailyPlan,
  type DailyTimeBlock,
  type Task,
  type TaskStatus,
  type UpdateTaskInput,
  type UpdateTimeBlockInput,
  type UpsertDailyPlanInput,
} from '@myplanner/shared';
import { apiClient, extractApiError } from '@/lib/api';

export const useDailyPlannerStore = defineStore('daily-planner', () => {
  const activeDate = ref<string>(todayMYT());
  const loading = ref(false);
  const savingPlan = ref(false);

  const plan = ref<DailyPlan>({
    id: null,
    date: activeDate.value,
    highlights: '',
    tomorrowPriorities: [],
    notes: '',
    createdAt: null,
    updatedAt: null,
  });
  const timeBlocks = ref<DailyTimeBlock[]>([]);
  const tasks = ref<Task[]>([]);

  const topPriorities = computed(() =>
    tasks.value
      .filter((t) => t.isTopPriority)
      .sort((a, b) => (a.topPriorityRank ?? 9) - (b.topPriorityRank ?? 9)),
  );

  const regularTasks = computed(() => tasks.value.filter((t) => !t.isTopPriority));

  const completionStats = computed(() => {
    const total = tasks.value.length;
    const completed = tasks.value.filter((t) => t.status === 'done').length;
    const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
    return { total, completed, percent };
  });

  async function loadDay(date: string) {
    activeDate.value = date;
    loading.value = true;
    try {
      const res = await apiClient.api['daily-plans'][':date'].$get({
        param: { date },
      });
      if (!res.ok) {
        throw new Error(await extractApiError(res, 'Failed to load daily planner'));
      }
      const data = await res.json();
      plan.value = data.plan;
      timeBlocks.value = data.timeBlocks;
      tasks.value = data.tasks;
    } finally {
      loading.value = false;
    }
  }

  async function addTask(input: CreateTaskInput): Promise<Task> {
    const res = await apiClient.api.tasks.$post({
      json: {
        ...input,
        scheduledDate: input.scheduledDate === undefined ? activeDate.value : input.scheduledDate,
      },
    });
    if (!res.ok) {
      throw new Error(await extractApiError(res, 'Failed to create task'));
    }
    const { task } = await res.json();
    if (task.scheduledDate === activeDate.value || task.dueDate === activeDate.value) {
      tasks.value = [...tasks.value, task];
    }
    return task;
  }

  async function updateTask(id: string, input: UpdateTaskInput): Promise<Task> {
    const index = tasks.value.findIndex((t) => t.id === id);
    const snapshot = index >= 0 ? { ...tasks.value[index]! } : null;

    // Optimistic update for responsive UX
    if (index >= 0 && snapshot) {
      tasks.value[index] = {
        ...snapshot,
        ...input,
        notes: input.notes !== undefined ? input.notes : snapshot.notes,
        scheduledDate:
          input.scheduledDate !== undefined ? input.scheduledDate : snapshot.scheduledDate,
        dueDate: input.dueDate !== undefined ? input.dueDate : snapshot.dueDate,
        topPriorityRank:
          input.isTopPriority === false
            ? null
            : input.topPriorityRank !== undefined
              ? input.topPriorityRank
              : snapshot.topPriorityRank,
      };
    }

    try {
      const res = await apiClient.api.tasks[':id'].$patch({
        param: { id },
        json: input,
      });
      if (!res.ok) {
        throw new Error(await extractApiError(res, 'Failed to update task'));
      }
      const { task } = await res.json();
      const idx = tasks.value.findIndex((t) => t.id === id);
      if (idx >= 0) {
        if (task.scheduledDate !== activeDate.value && task.dueDate !== activeDate.value) {
          tasks.value.splice(idx, 1);
        } else {
          tasks.value[idx] = task;
        }
      }
      return task;
    } catch (err) {
      if (index >= 0 && snapshot) {
        tasks.value[index] = snapshot;
      }
      throw err;
    }
  }

  async function toggleTaskDone(task: Task): Promise<Task> {
    const nextStatus: TaskStatus = task.status === 'done' ? 'todo' : 'done';
    return updateTask(task.id, { status: nextStatus });
  }

  async function toggleTopPriority(task: Task): Promise<Task> {
    return updateTask(task.id, {
      isTopPriority: !task.isTopPriority,
      topPriorityRank: task.isTopPriority ? null : undefined,
    });
  }

  async function removeTask(id: string): Promise<void> {
    const snapshot = [...tasks.value];
    tasks.value = tasks.value.filter((t) => t.id !== id);
    try {
      const res = await apiClient.api.tasks[':id'].$delete({
        param: { id },
      });
      if (!res.ok) {
        throw new Error(await extractApiError(res, 'Failed to delete task'));
      }
    } catch (err) {
      tasks.value = snapshot;
      throw err;
    }
  }

  async function savePlan(input: UpsertDailyPlanInput): Promise<DailyPlan> {
    savingPlan.value = true;
    try {
      const res = await apiClient.api['daily-plans'][':date'].$put({
        param: { date: activeDate.value },
        json: input,
      });
      if (!res.ok) {
        throw new Error(await extractApiError(res, 'Failed to save daily notes'));
      }
      const data = await res.json();
      plan.value = data.plan;
      return data.plan;
    } finally {
      savingPlan.value = false;
    }
  }

  async function addTimeBlock(input: CreateTimeBlockInput): Promise<DailyTimeBlock> {
    const res = await apiClient.api['daily-plans'][':date']['time-blocks'].$post({
      param: { date: activeDate.value },
      json: input,
    });
    if (!res.ok) {
      throw new Error(await extractApiError(res, 'Failed to add time block'));
    }
    const { timeBlock } = await res.json();
    timeBlocks.value = [...timeBlocks.value, timeBlock].sort((a, b) =>
      a.startTime.localeCompare(b.startTime),
    );
    return timeBlock;
  }

  async function updateTimeBlock(
    blockId: string,
    input: UpdateTimeBlockInput,
  ): Promise<DailyTimeBlock> {
    const index = timeBlocks.value.findIndex((b) => b.id === blockId);
    const snapshot = index >= 0 ? { ...timeBlocks.value[index]! } : null;

    if (index >= 0 && snapshot) {
      timeBlocks.value[index] = {
        ...snapshot,
        ...input,
        taskId: input.taskId !== undefined ? input.taskId : snapshot.taskId,
      };
    }

    try {
      const res = await apiClient.api['daily-plans'][':date']['time-blocks'][':blockId'].$patch({
        param: { date: activeDate.value, blockId },
        json: input,
      });
      if (!res.ok) {
        throw new Error(await extractApiError(res, 'Failed to update time block'));
      }
      const { timeBlock } = await res.json();
      const idx = timeBlocks.value.findIndex((b) => b.id === blockId);
      if (idx >= 0) {
        timeBlocks.value[idx] = timeBlock;
        timeBlocks.value = [...timeBlocks.value].sort((a, b) =>
          a.startTime.localeCompare(b.startTime),
        );
      }
      return timeBlock;
    } catch (err) {
      if (index >= 0 && snapshot) {
        timeBlocks.value[index] = snapshot;
      }
      throw err;
    }
  }

  async function removeTimeBlock(blockId: string): Promise<void> {
    const snapshot = [...timeBlocks.value];
    timeBlocks.value = timeBlocks.value.filter((b) => b.id !== blockId);
    try {
      const res = await apiClient.api['daily-plans'][':date']['time-blocks'][':blockId'].$delete({
        param: { date: activeDate.value, blockId },
      });
      if (!res.ok) {
        throw new Error(await extractApiError(res, 'Failed to delete time block'));
      }
    } catch (err) {
      timeBlocks.value = snapshot;
      throw err;
    }
  }

  async function carryoverToTomorrow(options?: {
    includeIncompleteTasks?: boolean;
    promoteTomorrowPriorities?: boolean;
  }) {
    const toDate = addDaysISO(activeDate.value, 1);
    const res = await apiClient.api.tasks.carryover.$post({
      json: {
        fromDate: activeDate.value,
        toDate,
        includeIncompleteTasks: options?.includeIncompleteTasks ?? true,
        promoteTomorrowPriorities: options?.promoteTomorrowPriorities ?? true,
      },
    });
    if (!res.ok) {
      throw new Error(await extractApiError(res, 'Carryover failed'));
    }
    const result = await res.json();
    await loadDay(activeDate.value);
    return { ...result, toDate };
  }

  return {
    activeDate,
    loading,
    savingPlan,
    plan,
    timeBlocks,
    tasks,
    topPriorities,
    regularTasks,
    completionStats,
    loadDay,
    addTask,
    updateTask,
    toggleTaskDone,
    toggleTopPriority,
    removeTask,
    savePlan,
    addTimeBlock,
    updateTimeBlock,
    removeTimeBlock,
    carryoverToTomorrow,
  };
});

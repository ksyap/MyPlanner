import { defineStore } from 'pinia';
import { ref } from 'vue';
import type {
  CreateGoalInput,
  CreateMilestoneInput,
  Goal,
  UpdateGoalInput,
  UpdateMilestoneInput,
} from '@myplanner/shared';
import { apiClient, extractApiError } from '@/lib/api';

export const useGoalsStore = defineStore('goals', () => {
  const goals = ref<Goal[]>([]);
  const loading = ref(false);

  async function fetchGoals() {
    loading.value = true;
    try {
      const res = await apiClient.api.goals.$get({ query: {} });
      if (!res.ok) {
        throw new Error(await extractApiError(res, 'Failed to load goals'));
      }
      const data = await res.json();
      goals.value = data.goals;
    } finally {
      loading.value = false;
    }
  }

  function replaceGoal(updated: Goal | null) {
    if (!updated) return;
    const idx = goals.value.findIndex((g) => g.id === updated.id);
    if (idx >= 0) {
      goals.value[idx] = updated;
    }
  }

  async function createGoal(input: CreateGoalInput): Promise<Goal> {
    const res = await apiClient.api.goals.$post({ json: input });
    if (!res.ok) {
      throw new Error(await extractApiError(res, 'Failed to create goal'));
    }
    const { goal } = await res.json();
    goals.value = [...goals.value, goal];
    return goal;
  }

  async function updateGoal(id: string, input: UpdateGoalInput): Promise<Goal> {
    const res = await apiClient.api.goals[':id'].$patch({
      param: { id },
      json: input,
    });
    if (!res.ok) {
      throw new Error(await extractApiError(res, 'Failed to update goal'));
    }
    const { goal } = await res.json();
    replaceGoal(goal);
    return goal;
  }

  async function deleteGoal(id: string): Promise<void> {
    const snapshot = [...goals.value];
    goals.value = goals.value.filter((g) => g.id !== id);
    try {
      const res = await apiClient.api.goals[':id'].$delete({ param: { id } });
      if (!res.ok) {
        throw new Error(await extractApiError(res, 'Failed to delete goal'));
      }
    } catch (err) {
      goals.value = snapshot;
      throw err;
    }
  }

  async function addMilestone(goalId: string, input: CreateMilestoneInput) {
    const res = await apiClient.api.goals[':id'].milestones.$post({
      param: { id: goalId },
      json: input,
    });
    if (!res.ok) {
      throw new Error(await extractApiError(res, 'Failed to add milestone'));
    }
    const data = await res.json();
    replaceGoal(data.goal);
    return data.milestone;
  }

  async function updateMilestone(
    goalId: string,
    milestoneId: string,
    input: UpdateMilestoneInput,
  ) {
    const res = await apiClient.api.goals[':id'].milestones[':milestoneId'].$patch({
      param: { id: goalId, milestoneId },
      json: input,
    });
    if (!res.ok) {
      throw new Error(await extractApiError(res, 'Failed to update milestone'));
    }
    const data = await res.json();
    replaceGoal(data.goal);
    return data.milestone;
  }

  async function deleteMilestone(goalId: string, milestoneId: string) {
    const res = await apiClient.api.goals[':id'].milestones[':milestoneId'].$delete({
      param: { id: goalId, milestoneId },
    });
    if (!res.ok) {
      throw new Error(await extractApiError(res, 'Failed to delete milestone'));
    }
    const data = await res.json();
    replaceGoal(data.goal);
  }

  return {
    goals,
    loading,
    fetchGoals,
    createGoal,
    updateGoal,
    deleteGoal,
    addMilestone,
    updateMilestone,
    deleteMilestone,
  };
});

import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { UpdateSettingsInput, UserSettings } from '@myplanner/shared';
import { apiClient, extractApiError } from '@/lib/api';
import { useTheme } from '@/composables/useTheme';
import { useAuthStore } from './auth.store';

export const useSettingsStore = defineStore('settings', () => {
  const settings = ref<UserSettings | null>(null);
  const loading = ref(false);
  const saving = ref(false);

  async function fetchSettings() {
    loading.value = true;
    try {
      const res = await apiClient.api.settings.$get();
      if (!res.ok) {
        throw new Error(await extractApiError(res, 'Failed to load settings'));
      }
      const data = await res.json();
      settings.value = data.settings;
      const theme = useTheme();
      theme.setTheme(data.settings.theme);
      return data.settings;
    } finally {
      loading.value = false;
    }
  }

  async function updateSettings(input: UpdateSettingsInput) {
    saving.value = true;
    try {
      const res = await apiClient.api.settings.$patch({ json: input });
      if (!res.ok) {
        throw new Error(await extractApiError(res, 'Failed to save settings'));
      }
      const data = await res.json();
      settings.value = data.settings;

      if (input.theme) {
        const theme = useTheme();
        theme.setTheme(data.settings.theme);
      }

      if (input.displayName) {
        const authStore = useAuthStore();
        if (authStore.user) {
          authStore.user = { ...authStore.user, displayName: data.settings.displayName };
        }
      }

      return data.settings;
    } finally {
      saving.value = false;
    }
  }

  async function seedDefaults() {
    const res = await apiClient.api.settings['seed-defaults'].$post();
    if (!res.ok) {
      throw new Error(await extractApiError(res, 'Failed to seed defaults'));
    }
    return res.json();
  }

  function clear() {
    settings.value = null;
  }

  return {
    settings,
    loading,
    saving,
    fetchSettings,
    updateSettings,
    seedDefaults,
    clear,
  };
});

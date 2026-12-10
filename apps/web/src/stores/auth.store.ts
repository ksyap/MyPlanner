import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { AuthUser, ChangePassphraseInput, SetupAuthInput } from '@myplanner/shared';
import { apiClient, extractApiError } from '@/lib/api';

export const useAuthStore = defineStore('auth', () => {
  const checked = ref(false);
  const loading = ref(false);
  const initialized = ref(false);
  const authenticated = ref(false);
  const cfAccessMode = ref(false);
  const user = ref<AuthUser | null>(null);

  async function fetchStatus(force = false) {
    if (checked.value && !force) return;
    loading.value = true;
    try {
      const res = await apiClient.api.auth.status.$get();
      if (!res.ok) {
        throw new Error(await extractApiError(res, 'Failed to check auth status'));
      }
      const data = await res.json();
      initialized.value = data.initialized;
      authenticated.value = data.authenticated;
      cfAccessMode.value = data.cfAccessMode;
      user.value = data.user;
    } catch {
      authenticated.value = false;
      user.value = null;
    } finally {
      checked.value = true;
      loading.value = false;
    }
  }

  async function setup(input: SetupAuthInput) {
    const res = await apiClient.api.auth.setup.$post({ json: input });
    if (!res.ok) {
      throw new Error(await extractApiError(res, 'Failed to initialize account'));
    }
    const data = await res.json();
    initialized.value = true;
    authenticated.value = true;
    user.value = data.user;
    checked.value = true;
    return data;
  }

  async function login(passphrase: string) {
    const res = await apiClient.api.auth.login.$post({ json: { passphrase } });
    if (!res.ok) {
      throw new Error(await extractApiError(res, 'Sign-in failed'));
    }
    const data = await res.json();
    initialized.value = true;
    authenticated.value = true;
    user.value = data.user;
    checked.value = true;
    return data;
  }

  async function logout() {
    try {
      await apiClient.api.auth.logout.$post();
    } finally {
      authenticated.value = false;
      user.value = null;
    }
  }

  async function changePassphrase(input: ChangePassphraseInput) {
    const res = await apiClient.api.auth['change-passphrase'].$post({ json: input });
    if (!res.ok) {
      throw new Error(await extractApiError(res, 'Failed to update passphrase'));
    }
    return res.json();
  }

  return {
    checked,
    loading,
    initialized,
    authenticated,
    cfAccessMode,
    user,
    fetchStatus,
    setup,
    login,
    logout,
    changePassphrase,
  };
});

import { defineStore } from 'pinia';
import { ref } from 'vue';
import { todayMYT, type HealthResponse } from '@myplanner/shared';
import { fetchApiHealth } from '@/lib/api';

const SIDEBAR_STORAGE_KEY = 'myplanner-sidebar-collapsed';

function readInitialSidebarCollapsed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export const useAppStore = defineStore('app', () => {
  const sidebarCollapsed = ref<boolean>(readInitialSidebarCollapsed());
  const mobileDrawerOpen = ref<boolean>(false);
  const currentDateMYT = ref<string>(todayMYT());
  const apiStatus = ref<'idle' | 'checking' | 'online' | 'offline'>('idle');
  const health = ref<HealthResponse | null>(null);

  function toggleSidebar() {
    sidebarCollapsed.value = !sidebarCollapsed.value;
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(sidebarCollapsed.value));
    } catch {
      // Ignore storage errors
    }
  }

  function setMobileDrawerOpen(open: boolean) {
    mobileDrawerOpen.value = open;
  }

  async function checkApiHealth() {
    apiStatus.value = 'checking';
    try {
      const data = await fetchApiHealth();
      health.value = data;
      currentDateMYT.value = data.todayMYT;
      apiStatus.value = 'online';
    } catch {
      apiStatus.value = 'offline';
    }
  }

  return {
    sidebarCollapsed,
    mobileDrawerOpen,
    currentDateMYT,
    apiStatus,
    health,
    toggleSidebar,
    setMobileDrawerOpen,
    checkApiHealth,
  };
});

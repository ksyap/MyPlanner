import { computed, ref } from 'vue';
import type { ThemePreference } from '@myplanner/shared';

const STORAGE_KEY = 'myplanner-theme';

const preference = ref<ThemePreference>(loadStoredPreference());
const systemPrefersDark = ref<boolean>(getSystemPrefersDark());
let listenerAttached = false;

function loadStoredPreference(): ThemePreference {
  if (typeof window === 'undefined') return 'system';
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'system') {
      return raw;
    }
  } catch {
    // Ignore storage access restrictions
  }
  return 'system';
}

function getSystemPrefersDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function applyThemeClass(isDark: boolean) {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', isDark);
}

export function useTheme() {
  const isDark = computed(() =>
    preference.value === 'system' ? systemPrefersDark.value : preference.value === 'dark',
  );

  function setTheme(next: ThemePreference) {
    preference.value = next;
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage failures
    }
    applyThemeClass(isDark.value);
  }

  function cycleTheme() {
    const order: ThemePreference[] = ['light', 'dark', 'system'];
    const currentIndex = order.indexOf(preference.value);
    const next = order[(currentIndex + 1) % order.length] ?? 'light';
    setTheme(next);
  }

  function toggleLightDark() {
    setTheme(isDark.value ? 'light' : 'dark');
  }

  function initTheme() {
    systemPrefersDark.value = getSystemPrefersDark();
    applyThemeClass(isDark.value);

    if (!listenerAttached && typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      const mql = window.matchMedia('(prefers-color-scheme: dark)');
      const onChange = (event: MediaQueryListEvent) => {
        systemPrefersDark.value = event.matches;
        applyThemeClass(isDark.value);
      };
      mql.addEventListener('change', onChange);
      listenerAttached = true;
    }
  }

  return {
    preference,
    isDark,
    setTheme,
    cycleTheme,
    toggleLightDark,
    initTheme,
  };
}

import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import DashboardView from '@/views/DashboardView.vue';
import DailyPlannerView from '@/views/DailyPlannerView.vue';
import LoginView from '@/views/LoginView.vue';
import SettingsView from '@/views/SettingsView.vue';
import { useAuthStore } from '@/stores/auth.store';
import { useSettingsStore } from '@/stores/settings.store';

export const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: LoginView,
    meta: { title: 'Sign In', public: true },
  },
  {
    path: '/',
    name: 'dashboard',
    component: DashboardView,
    meta: { title: 'Dashboard', moduleId: 'dashboard' },
  },
  {
    path: '/today',
    name: 'today',
    component: DailyPlannerView,
    meta: { title: 'Daily Planner', moduleId: 'today' },
  },
  {
    path: '/day/:date(\\d{4}-\\d{2}-\\d{2})',
    name: 'day',
    component: DailyPlannerView,
    meta: { title: 'Daily Planner', moduleId: 'today' },
  },
  {
    path: '/calendar',
    name: 'calendar',
    component: () => import('@/views/CalendarView.vue'),
    meta: { title: 'Calendar', moduleId: 'calendar' },
  },
  {
    path: '/goals',
    name: 'goals',
    component: () => import('@/views/GoalsView.vue'),
    meta: { title: 'Goals & Resolutions', moduleId: 'goals' },
  },
  {
    path: '/habits',
    name: 'habits',
    component: () => import('@/views/HabitsView.vue'),
    meta: { title: 'Habit Tracker', moduleId: 'habits' },
  },
  {
    path: '/journal',
    name: 'journal',
    component: () => import('@/views/JournalView.vue'),
    meta: { title: 'Journal & Reflection', moduleId: 'journal' },
  },
  {
    path: '/finance',
    name: 'finance',
    component: () => import('@/views/FinanceView.vue'),
    meta: { title: 'Personal Finance (MYR)', moduleId: 'finance' },
  },
  {
    path: '/reviews',
    name: 'reviews',
    component: () => import('@/views/ReviewsView.vue'),
    meta: { title: 'Monthly & Yearly Reviews', moduleId: 'reviews' },
  },
  {
    path: '/settings',
    name: 'settings',
    component: SettingsView,
    meta: { title: 'Settings & Backup', moduleId: 'settings' },
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/',
  },
];

export function createAppRouter() {
  const router = createRouter({
    history: createWebHistory(),
    routes,
    scrollBehavior() {
      return { top: 0 };
    },
  });

  router.beforeEach(async (to) => {
    const authStore = useAuthStore();
    if (!authStore.checked) {
      await authStore.fetchStatus();
    }

    const isPublic = Boolean(to.meta.public);
    if (!isPublic && !authStore.authenticated) {
      return {
        name: 'login',
        query: to.fullPath !== '/' ? { redirect: to.fullPath } : undefined,
      };
    }

    if (isPublic && authStore.authenticated && to.name === 'login') {
      return { name: 'dashboard' };
    }

    if (authStore.authenticated) {
      const settingsStore = useSettingsStore();
      if (!settingsStore.settings && !settingsStore.loading) {
        void settingsStore.fetchSettings().catch(() => {});
      }
    }

    return true;
  });

  router.afterEach((to) => {
    const title = typeof to.meta.title === 'string' ? to.meta.title : '2027 Planner';
    if (typeof document !== 'undefined') {
      document.title = `${title} · 2027 Personal Life Planner`;
    }
  });

  return router;
}

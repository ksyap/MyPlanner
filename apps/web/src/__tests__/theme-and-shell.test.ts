import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { createMemoryHistory, createRouter } from 'vue-router';
import AppShell from '@/components/layout/AppShell.vue';
import LoginView from '@/views/LoginView.vue';
import { routes } from '@/router';
import { useTheme } from '@/composables/useTheme';

describe('UI shell, theme & login views', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/api/auth/status')) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                initialized: false,
                authenticated: false,
                cfAccessMode: false,
                user: null,
              }),
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            ),
          );
        }
        return Promise.resolve(
          new Response(
            JSON.stringify({
              status: 'ok',
              service: 'myplanner-2027-api',
              version: '0.1.0',
              timezone: 'Asia/Kuala_Lumpur',
              todayMYT: '2027-01-15',
              timestampUTC: '2027-01-15T02:00:00.000Z',
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }),
    );
  });

  it('toggles light/dark theme and persists preference', () => {
    const theme = useTheme();
    theme.setTheme('dark');
    expect(theme.isDark.value).toBe(true);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(window.localStorage.getItem('myplanner-theme')).toBe('dark');

    theme.toggleLightDark();
    expect(theme.isDark.value).toBe(false);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(window.localStorage.getItem('myplanner-theme')).toBe('light');
  });

  it('renders desktop sidebar navigation, mobile nav, and MYT context', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes,
    });
    await router.push('/');
    await router.isReady();

    const wrapper = mount(AppShell, {
      global: {
        plugins: [createPinia(), router],
      },
      slots: {
        default: '<div data-testid="page-slot">Hello 2027</div>',
      },
    });

    expect(wrapper.text()).toContain('Life Planner');
    expect(wrapper.text()).toContain('Today');
    expect(wrapper.text()).toContain('Daily Planner');
    expect(wrapper.text()).toContain('Finance (MYR)');
    expect(wrapper.text()).toContain('Asia/Kuala_Lumpur');
    expect(wrapper.get('[data-testid="page-slot"]').text()).toBe('Hello 2027');
  });

  it('renders First-Time Setup mode in LoginView when account is uninitialized', async () => {
    const pinia = createPinia();
    const router = createRouter({
      history: createMemoryHistory(),
      routes,
    });
    await router.push('/login');
    await router.isReady();

    const wrapper = mount(LoginView, {
      global: {
        plugins: [pinia, router],
      },
    });
    await flushPromises();

    expect(wrapper.text()).toContain('First-Time Setup');
    expect(wrapper.text()).toContain('Initialize 2027 Planner');
  });
});

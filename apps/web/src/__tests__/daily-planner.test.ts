import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { createMemoryHistory, createRouter } from 'vue-router';
import DailyPlannerView from '@/views/DailyPlannerView.vue';
import { routes } from '@/router';

describe('DailyPlannerView (Phase 3A)', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.includes('/api/daily-plans/2027-03-15') && (!init?.method || init.method === 'GET')) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                date: '2027-03-15',
                plan: {
                  id: 'plan-1',
                  date: '2027-03-15',
                  highlights: 'Productive morning session',
                  tomorrowPriorities: ['Review Q1 goals'],
                  notes: '',
                  createdAt: '2027-03-15T01:00:00.000Z',
                  updatedAt: '2027-03-15T01:00:00.000Z',
                },
                timeBlocks: [
                  {
                    id: 'tb-1',
                    date: '2027-03-15',
                    startTime: '09:00',
                    endTime: '11:00',
                    title: 'Deep Focus Coding',
                    category: 'Deep Focus',
                    taskId: null,
                    completed: false,
                    createdAt: '2027-03-15T01:00:00.000Z',
                    updatedAt: '2027-03-15T01:00:00.000Z',
                  },
                ],
                tasks: [
                  {
                    id: 'task-1',
                    title: 'Ship Phase 3A',
                    notes: 'Verify optimistic updates',
                    priority: 'high',
                    category: 'Work',
                    status: 'todo',
                    scheduledDate: '2027-03-15',
                    dueDate: null,
                    isTopPriority: true,
                    topPriorityRank: 1,
                    completedAt: null,
                    sortOrder: 0,
                    createdAt: '2027-03-15T01:00:00.000Z',
                    updatedAt: '2027-03-15T01:00:00.000Z',
                  },
                ],
              }),
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            ),
          );
        }
        return Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200 }));
      }),
    );
  });

  it('hydrates and renders Top 3 Priorities, Time Blocks, and Daily Highlights for /day/:date', async () => {
    const pinia = createPinia();
    const router = createRouter({
      history: createMemoryHistory(),
      routes,
    });
    await router.push('/day/2027-03-15');
    await router.isReady();

    const wrapper = mount(DailyPlannerView, {
      global: {
        plugins: [pinia, router],
      },
    });
    await flushPromises();

    expect(wrapper.text()).toContain('Top 3 Daily Priorities');
    expect(wrapper.text()).toContain('Ship Phase 3A');
    expect(wrapper.text()).toContain('Deep Focus Coding');
    expect(wrapper.text()).toContain('09:00 – 11:00');
    expect(wrapper.text()).toContain('Review Q1 goals');
  });
});

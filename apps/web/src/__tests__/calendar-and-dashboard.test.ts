import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { createMemoryHistory, createRouter } from 'vue-router';
import DashboardView from '@/views/DashboardView.vue';
import YearOverview2027 from '@/components/calendar/YearOverview2027.vue';
import { routes } from '@/router';

describe('Dashboard & 2027 Year Grid (Phase 3B)', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/api/dashboard')) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                summary: {
                  date: '2027-02-01',
                  month: '2027-02',
                  tasks: {
                    topPriorities: [
                      {
                        id: 't1',
                        title: 'Prepare Feb budget',
                        notes: null,
                        priority: 'high',
                        category: 'Financial',
                        status: 'todo',
                        scheduledDate: '2027-02-01',
                        dueDate: null,
                        isTopPriority: true,
                        topPriorityRank: 1,
                        completedAt: null,
                        sortOrder: 0,
                        createdAt: '2027-02-01T00:00:00.000Z',
                        updatedAt: '2027-02-01T00:00:00.000Z',
                      },
                    ],
                    todayTotal: 1,
                    todayCompleted: 0,
                    upcomingIncomplete: [],
                  },
                  calendar: {
                    upcomingEvents: [],
                    upcomingHolidays: [
                      {
                        id: 'h1',
                        date: '2027-02-01',
                        name: 'Federal Territory Day',
                        region: 'kl',
                        isReplacement: false,
                        isObserved: true,
                        notes: null,
                        createdAt: '2027-01-01T00:00:00.000Z',
                        updatedAt: '2027-01-01T00:00:00.000Z',
                      },
                    ],
                  },
                  habits: {
                    totalActive: 4,
                    completedToday: 2,
                    completionRateToday: 50,
                  },
                  goals: {
                    activeCount: 2,
                    completedCount: 1,
                    averageProgress: 45,
                    highlights: [],
                  },
                  finance: {
                    month: '2027-02',
                    incomeSen: 650000,
                    expenseSen: 210000,
                    netSavingsSen: 440000,
                    budgetLimitSen: 300000,
                  },
                },
              }),
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            ),
          );
        }
        return Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200 }));
      }),
    );
  });

  it('renders live Dashboard summary widgets including MYR financial figures and MY holidays', async () => {
    const pinia = createPinia();
    const router = createRouter({
      history: createMemoryHistory(),
      routes,
    });
    await router.push('/');
    await router.isReady();

    const wrapper = mount(DashboardView, {
      global: { plugins: [pinia, router] },
    });
    await flushPromises();

    expect(wrapper.text()).toContain('Prepare Feb budget');
    expect(wrapper.text()).toContain('Federal Territory Day');
    expect(wrapper.text()).toContain('50%');
    expect(wrapper.text()).toContain('RM 4,400.00');
  });

  it('renders all 12 months of 2027 and highlights observed Malaysian holidays', () => {
    const wrapper = mount(YearOverview2027, {
      props: {
        year: 2027,
        occurrences: [],
        holidays: [
          {
            id: 'h-merdeka',
            date: '2027-08-31',
            name: 'National Day (Hari Merdeka)',
            region: 'national',
            isReplacement: false,
            isObserved: true,
            notes: null,
            createdAt: '2027-01-01T00:00:00.000Z',
            updatedAt: '2027-01-01T00:00:00.000Z',
          },
        ],
      },
    });

    expect(wrapper.text()).toContain('January');
    expect(wrapper.text()).toContain('December');
    expect(wrapper.text()).toContain('National Day (Hari Merdeka)');
  });
});

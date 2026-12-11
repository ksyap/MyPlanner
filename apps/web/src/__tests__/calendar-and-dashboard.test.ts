import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { createMemoryHistory, createRouter } from 'vue-router';
import DashboardView from '@/views/DashboardView.vue';
import YearOverview2027 from '@/components/calendar/YearOverview2027.vue';
import { routes } from '@/router';

const MOCK_TASK = {
  id: 't1',
  title: 'Prepare Feb budget',
  notes: null,
  priority: 'high' as const,
  category: 'Financial',
  status: 'todo' as const,
  scheduledDate: '2027-02-01',
  dueDate: null,
  isTopPriority: true,
  topPriorityRank: 1,
  completedAt: null,
  sortOrder: 0,
  createdAt: '2027-02-01T00:00:00.000Z',
  updatedAt: '2027-02-01T00:00:00.000Z',
};

describe('Today Command Center (/) & 2027 Year Grid', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    window.localStorage.clear();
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
                  weekDates: [
                    '2027-02-01',
                    '2027-02-02',
                    '2027-02-03',
                    '2027-02-04',
                    '2027-02-05',
                    '2027-02-06',
                    '2027-02-07',
                  ],
                  tasks: {
                    topPriorities: [MOCK_TASK],
                    todayTotal: 1,
                    todayCompleted: 0,
                    upcomingIncomplete: [],
                    allForDate: [MOCK_TASK],
                    yesterdayDate: '2027-01-31',
                    yesterdayCarryoverCount: 2,
                    yesterdayIncompleteCount: 2,
                    yesterdayQueuedPrioritiesCount: 0,
                  },
                  timeBlocks: [
                    {
                      id: 'tb1',
                      date: '2027-02-01',
                      startTime: '09:00',
                      endTime: '10:30',
                      title: 'Deep Focus: Budget Review',
                      category: 'Deep Focus',
                      taskId: 't1',
                      completed: false,
                      createdAt: '2027-02-01T00:00:00.000Z',
                      updatedAt: '2027-02-01T00:00:00.000Z',
                    },
                  ],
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
                    totalActive: 1,
                    completedToday: 1,
                    completionRateToday: 100,
                    weekStart: '2027-02-01',
                    weekEnd: '2027-02-07',
                    items: [
                      {
                        id: 'hab1',
                        name: 'Morning Walk',
                        description: '20 minutes outdoors',
                        category: 'Health',
                        color: '#2E5E4E',
                        icon: 'check-circle',
                        frequencyType: 'daily',
                        targetPerWeek: 7,
                        archived: false,
                        sortOrder: 0,
                        stats: {
                          currentStreak: 5,
                          bestStreak: 12,
                          streakUnit: 'days',
                          completionRate30d: 80,
                          completionsThisWeek: 1,
                          totalCompletions: 20,
                          completedToday: true,
                        },
                        createdAt: '2027-01-01T00:00:00.000Z',
                        updatedAt: '2027-02-01T00:00:00.000Z',
                      },
                    ],
                    weekLogs: [
                      {
                        id: 'hl1',
                        habitId: 'hab1',
                        date: '2027-02-01',
                        completed: true,
                        count: 1,
                        note: null,
                        createdAt: '2027-02-01T01:00:00.000Z',
                        updatedAt: '2027-02-01T01:00:00.000Z',
                      },
                    ],
                  },
                  reflection: {
                    date: '2027-02-01',
                    exists: true,
                    title: 'Clear February Start',
                    mood: 4,
                    gratitude: ['Peaceful morning rain'],
                    snippet: 'Focused start to the month with calm energy.',
                    reflection: 'Focused start to the month with calm energy.',
                    tags: ['calm'],
                    updatedAt: '2027-02-01T03:00:00.000Z',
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

  it('renders actionable Today Command Center modules including weekly strip, carryover banner, time blocks, habit grid, Pomodoro, reflection, and MYR budget snapshot', async () => {
    const pinia = createPinia();
    const router = createRouter({
      history: createMemoryHistory(),
      routes,
    });
    await router.push('/?date=2027-02-01');
    await router.isReady();

    const wrapper = mount(DashboardView, {
      global: { plugins: [pinia, router] },
    });
    await flushPromises();

    // Weekly strip navigation & Jump to Today
    expect(wrapper.text()).toContain('Jump to Today');
    expect(wrapper.text()).toContain('Mon');
    expect(wrapper.text()).toContain('Sun');

    // Priorities, Carryover banner, & Time-Block Schedule
    expect(wrapper.text()).toContain('Prepare Feb budget');
    expect(wrapper.find('[data-testid="carryover-banner"]').exists()).toBe(true);
    expect(wrapper.text()).toContain('2 items from yesterday (2027-01-31)');
    expect(wrapper.text()).toContain('Deep Focus: Budget Review');

    // Interactive Weekly Habit Grid + streak
    expect(wrapper.text()).toContain('Weekly Habit Grid');
    expect(wrapper.text()).toContain('Morning Walk');
    expect(wrapper.text()).toContain('5d');

    // Pomodoro Focus Session (25/5 -> 50/10 preset toggle)
    expect(wrapper.get('[data-testid="pomodoro-time"]').text()).toBe('25:00');
    const preset50 = wrapper.findAll('button').find((b) => b.text().trim() === '50 / 10');
    expect(preset50).toBeDefined();
    await preset50!.trigger('click');
    expect(wrapper.get('[data-testid="pomodoro-time"]').text()).toBe('50:00');

    // Daily Reflection Preview & Journal link
    expect(wrapper.text()).toContain('Clear February Start');
    expect(wrapper.text()).toContain('Peaceful morning rain');
    const journalLink = wrapper
      .findAll('a')
      .find((a) => a.attributes('href')?.includes('/journal?date=2027-02-01'));
    expect(journalLink).toBeDefined();

    // Holidays & MYR MTD Spending vs Budget + Net Savings
    expect(wrapper.text()).toContain('Federal Territory Day');
    expect(wrapper.text()).toContain('RM 2,100.00');
    expect(wrapper.text()).toContain('RM 3,000.00');
    expect(wrapper.text()).toContain('70%');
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

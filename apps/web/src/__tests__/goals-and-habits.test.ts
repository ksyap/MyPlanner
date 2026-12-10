import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import GoalsView from '@/views/GoalsView.vue';
import HabitsView from '@/views/HabitsView.vue';

describe('GoalsView & HabitsView (Phase 4A)', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/api/goals')) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                goals: [
                  {
                    id: 'g1',
                    title: 'Read 24 Books in 2027',
                    description: 'Two books per month',
                    category: 'learning',
                    horizon: 'annual',
                    year: 2027,
                    quarter: null,
                    month: null,
                    startDate: '2027-01-01',
                    targetDate: '2027-12-31',
                    status: 'in_progress',
                    progressMode: 'auto',
                    manualProgress: 0,
                    progress: 50,
                    notes: '',
                    milestones: [
                      {
                        id: 'm1',
                        goalId: 'g1',
                        title: 'Finish Q1 6 books',
                        completed: true,
                        dueDate: '2027-03-31',
                        sortOrder: 0,
                        createdAt: '2027-01-01T00:00:00.000Z',
                        updatedAt: '2027-01-01T00:00:00.000Z',
                      },
                      {
                        id: 'm2',
                        goalId: 'g1',
                        title: 'Finish Q2 6 books',
                        completed: false,
                        dueDate: '2027-06-30',
                        sortOrder: 1,
                        createdAt: '2027-01-01T00:00:00.000Z',
                        updatedAt: '2027-01-01T00:00:00.000Z',
                      },
                    ],
                    createdAt: '2027-01-01T00:00:00.000Z',
                    updatedAt: '2027-01-01T00:00:00.000Z',
                  },
                ],
              }),
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            ),
          );
        }
        if (url.includes('/api/habits')) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                referenceDate: '2027-01-12',
                habits: [
                  {
                    id: 'h1',
                    name: 'Morning walk',
                    description: '20 min outdoors',
                    category: 'Health',
                    color: '#2E5E4E',
                    icon: 'check-circle',
                    frequencyType: 'daily',
                    targetPerWeek: 7,
                    archived: false,
                    sortOrder: 0,
                    stats: {
                      currentStreak: 5,
                      bestStreak: 9,
                      streakUnit: 'days',
                      completionRate30d: 80,
                      completionsThisWeek: 4,
                      totalCompletions: 24,
                      completedToday: true,
                    },
                    createdAt: '2027-01-01T00:00:00.000Z',
                    updatedAt: '2027-01-01T00:00:00.000Z',
                  },
                ],
                logs: [
                  {
                    id: 'l1',
                    habitId: 'h1',
                    date: '2027-01-12',
                    completed: true,
                    count: 1,
                    note: null,
                    createdAt: '2027-01-12T00:00:00.000Z',
                    updatedAt: '2027-01-12T00:00:00.000Z',
                  },
                ],
                dailyTrend: [{ date: '2027-01-12', completedCount: 1, totalActive: 1, rate: 100 }],
              }),
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            ),
          );
        }
        return Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200 }));
      }),
    );
  });

  it('renders GoalsView with milestones and auto-calculated progress', async () => {
    const wrapper = mount(GoalsView, {
      global: { plugins: [createPinia()] },
    });
    await flushPromises();

    expect(wrapper.text()).toContain('Read 24 Books in 2027');
    expect(wrapper.text()).toContain('Finish Q1 6 books');
    expect(wrapper.text()).toContain('50%');
  });

  it('renders HabitsView with streaks and completion stats', async () => {
    const wrapper = mount(HabitsView, {
      global: { plugins: [createPinia()] },
    });
    await flushPromises();

    expect(wrapper.text()).toContain('Morning walk');
    expect(wrapper.text()).toContain('5d');
    expect(wrapper.text()).toContain('80%');
  });
});

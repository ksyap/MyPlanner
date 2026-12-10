import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { renderMarkdownSafe } from '@/lib/markdown';
import ReviewsView from '@/views/ReviewsView.vue';

describe('Journal Markdown Sanitization & ReviewsView (Phase 4B)', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/api/reviews/monthly/2027-01')) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                review: {
                  id: 'rev-1',
                  month: '2027-01',
                  achievements: 'Started strong with daily walks',
                  goalsSummary: 'Q1 milestones underway',
                  memorableMoments: 'Family reunion dinner',
                  challenges: '',
                  improvements: '',
                  nextMonthFocus: '',
                  rating: 9,
                  createdAt: '2027-01-31T00:00:00.000Z',
                  updatedAt: '2027-01-31T00:00:00.000Z',
                },
                snapshot: {
                  month: '2027-01',
                  tasksCompleted: 22,
                  tasksTotal: 25,
                  goalsCompleted: 1,
                  habitCheckIns: 64,
                  activeHabitsCount: 5,
                  journalEntriesCount: 18,
                  averageMood: 4.3,
                  incomeSen: 700000,
                  expenseSen: 280000,
                  netSavingsSen: 420000,
                },
              }),
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            ),
          );
        }
        if (url.includes('/api/reviews/monthly')) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                year: 2027,
                reviews: [],
              }),
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            ),
          );
        }
        return Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200 }));
      }),
    );
  });

  it('renders Markdown formatting cleanly while stripping XSS script and javascript: payloads', () => {
    const html = renderMarkdownSafe(
      '## Hello **2027**\n<script>alert("xss")</script><img src=x onerror="alert(1)">\n[bad](javascript:alert(1)) [ok](https://example.com)',
    );
    expect(html).toContain('<h2>Hello <strong>2027</strong></h2>');
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('onerror');
    expect(html).not.toContain('javascript:');
    expect(html).toContain('href="https://example.com"');
  });

  it('renders ReviewsView monthly snapshot and structured reflection form', async () => {
    const wrapper = mount(ReviewsView, {
      global: { plugins: [createPinia()] },
    });
    await flushPromises();

    expect(wrapper.text()).toContain('January 2027 Review');
    expect(wrapper.text()).toContain('22 / 25');
    expect(wrapper.text()).toContain('RM 4,200.00');
  });
});

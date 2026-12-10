import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import FinanceView from '@/views/FinanceView.vue';

vi.mock('vue-chartjs', () => ({
  Bar: { template: '<div data-testid="bar-chart" />' },
  Doughnut: { template: '<div data-testid="doughnut-chart" />' },
}));

describe('FinanceView (Phase 5 MYR)', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/api/finance/overview')) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                overview: {
                  month: '2027-01',
                  totalIncomeSen: 850000,
                  totalExpenseSen: 245050,
                  netSavingsSen: 604950,
                  savingsRatePercent: 71,
                  totalBudgetLimitSen: 300000,
                  categories: [
                    {
                      id: 'c1',
                      name: 'Food & Dining',
                      color: '#C27D38',
                      icon: 'utensils',
                      sortOrder: 0,
                      isArchived: false,
                      createdAt: '2027-01-01T00:00:00.000Z',
                      updatedAt: '2027-01-01T00:00:00.000Z',
                    },
                  ],
                  categoryBreakdown: [
                    {
                      categoryId: 'c1',
                      categoryName: 'Food & Dining',
                      categoryColor: '#C27D38',
                      spentSen: 245050,
                      budgetLimitSen: 300000,
                      utilizationPercent: 82,
                      transactionCount: 5,
                    },
                  ],
                  incomes: [
                    {
                      id: 'i1',
                      date: '2027-01-25',
                      month: '2027-01',
                      source: 'Monthly Salary',
                      category: 'Salary',
                      amountSen: 850000,
                      notes: null,
                      createdAt: '2027-01-25T00:00:00.000Z',
                      updatedAt: '2027-01-25T00:00:00.000Z',
                    },
                  ],
                  expenses: [
                    {
                      id: 'e1',
                      date: '2027-01-12',
                      month: '2027-01',
                      categoryId: 'c1',
                      categoryName: 'Food & Dining',
                      categoryColor: '#C27D38',
                      description: 'Family Steamboat Dinner',
                      amountSen: 245050,
                      paymentMethod: 'Card',
                      notes: null,
                      createdAt: '2027-01-12T00:00:00.000Z',
                      updatedAt: '2027-01-12T00:00:00.000Z',
                    },
                  ],
                },
              }),
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            ),
          );
        }
        if (url.includes('/api/finance/trend')) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                year: 2027,
                trend: Array.from({ length: 12 }, (_, i) => ({
                  month: `2027-${String(i + 1).padStart(2, '0')}`,
                  incomeSen: i === 0 ? 850000 : 0,
                  expenseSen: i === 0 ? 245050 : 0,
                  netSavingsSen: i === 0 ? 604950 : 0,
                })),
              }),
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            ),
          );
        }
        return Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200 }));
      }),
    );
  });

  it('renders MYR KPI totals, budget utilization, and charts', async () => {
    const wrapper = mount(FinanceView, {
      global: { plugins: [createPinia()] },
    });
    await flushPromises();

    expect(wrapper.text()).toContain('RM 8,500.00');
    expect(wrapper.text()).toContain('RM 2,450.50');
    expect(wrapper.text()).toContain('RM 6,049.50');
    expect(wrapper.text()).toContain('Savings rate: 71%');
    expect(wrapper.text()).toContain('Food & Dining');
    expect(wrapper.text()).toContain('82% used');
  });
});

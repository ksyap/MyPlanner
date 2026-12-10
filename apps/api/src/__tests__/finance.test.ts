import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app';
import { createTestD1, type TestDbContext } from './test-db';

async function bootstrapAuthedCookie(ctx: TestDbContext): Promise<string> {
  const { app } = createApp();
  const res = await app.request(
    '/api/auth/setup',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        displayName: 'Planner Owner',
        passphrase: 'strong-passphrase-2027',
      }),
    },
    ctx.env,
  );
  const raw = res.headers.get('set-cookie') ?? '';
  const match = /myplanner_session=([^;]+)/.exec(raw);
  if (!match?.[1]) throw new Error('Missing session cookie');
  return `myplanner_session=${match[1]}`;
}

describe('Personal Finance (MYR) API', () => {
  let ctx: TestDbContext;
  let cookie: string;

  beforeEach(async () => {
    ctx = createTestD1();
    cookie = await bootstrapAuthedCookie(ctx);
  });

  afterEach(() => {
    ctx.close();
  });

  it('tracks integer sen income, expenses, budgets, net savings, and guards in-use category deletion', async () => {
    const { app } = createApp();

    // Create custom category
    const catRes = await app.request(
      '/api/finance/categories',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({ name: 'Coffee & Cafe', color: '#9B7646' }),
      },
      ctx.env,
    );
    expect(catRes.status).toBe(201);
    const { category } = (await catRes.json()) as { category: { id: string } };

    // Add RM 8,000.00 income in Jan 2027
    const incRes = await app.request(
      '/api/finance/incomes',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({
          date: '2027-01-25',
          source: 'Monthly Salary',
          category: 'Salary',
          amountSen: 800000,
        }),
      },
      ctx.env,
    );
    expect(incRes.status).toBe(201);

    // Set RM 100.00 monthly budget for Coffee & Cafe
    const budgetRes = await app.request(
      '/api/finance/budgets',
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({
          month: '2027-01',
          categoryId: category.id,
          limitSen: 10000,
        }),
      },
      ctx.env,
    );
    expect(budgetRes.status).toBe(200);

    // Log RM 125.50 expense (over budget: 126%)
    const expRes = await app.request(
      '/api/finance/expenses',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({
          date: '2027-01-12',
          categoryId: category.id,
          description: 'Specialty kopi beans & oat latte',
          amountSen: 12550,
          paymentMethod: 'DuitNow / QR',
        }),
      },
      ctx.env,
    );
    expect(expRes.status).toBe(201);

    // Deleting category in use returns 409 conflict
    const delCat = await app.request(
      `/api/finance/categories/${category.id}`,
      { method: 'DELETE', headers: { Cookie: cookie } },
      ctx.env,
    );
    expect(delCat.status).toBe(409);

    // Monthly overview totals accurately in integer sen
    const overviewRes = await app.request(
      '/api/finance/overview?month=2027-01',
      { headers: { Cookie: cookie } },
      ctx.env,
    );
    expect(overviewRes.status).toBe(200);
    const { overview } = (await overviewRes.json()) as {
      overview: {
        totalIncomeSen: number;
        totalExpenseSen: number;
        netSavingsSen: number;
        categoryBreakdown: Array<{
          categoryId: string;
          spentSen: number;
          budgetLimitSen: number;
          utilizationPercent: number;
        }>;
      };
    };
    expect(overview.totalIncomeSen).toBe(800000);
    expect(overview.totalExpenseSen).toBe(12550);
    expect(overview.netSavingsSen).toBe(787450);

    const coffeeRow = overview.categoryBreakdown.find((b) => b.categoryId === category.id)!;
    expect(coffeeRow.spentSen).toBe(12550);
    expect(coffeeRow.budgetLimitSen).toBe(10000);
    expect(coffeeRow.utilizationPercent).toBe(126);

    // Yearly 12-month trend returns Jan data cleanly
    const trendRes = await app.request(
      '/api/finance/trend?year=2027',
      { headers: { Cookie: cookie } },
      ctx.env,
    );
    expect(trendRes.status).toBe(200);
    const { trend } = (await trendRes.json()) as {
      trend: Array<{ month: string; incomeSen: number; expenseSen: number }>;
    };
    expect(trend).toHaveLength(12);
    expect(trend[0]).toMatchObject({ month: '2027-01', incomeSen: 800000, expenseSen: 12550 });
  });
});

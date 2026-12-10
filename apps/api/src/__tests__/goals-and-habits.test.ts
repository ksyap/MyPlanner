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

describe('Goals, Milestones & Habit Tracker API', () => {
  let ctx: TestDbContext;
  let cookie: string;

  beforeEach(async () => {
    ctx = createTestD1();
    cookie = await bootstrapAuthedCookie(ctx);
  });

  afterEach(() => {
    ctx.close();
  });

  it('auto-calculates Goal progress from Milestones and supports manual override', async () => {
    const { app } = createApp();

    const createRes = await app.request(
      '/api/goals',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({
          title: 'Build Emergency Fund RM 30k',
          category: 'financial',
          horizon: 'annual',
          year: 2027,
          status: 'in_progress',
          progressMode: 'auto',
        }),
      },
      ctx.env,
    );
    expect(createRes.status).toBe(201);
    const { goal } = (await createRes.json()) as { goal: { id: string; progress: number } };
    expect(goal.progress).toBe(0);

    // Add 2 milestones
    const m1Res = await app.request(
      `/api/goals/${goal.id}/milestones`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({ title: 'Save first RM 15k' }),
      },
      ctx.env,
    );
    expect(m1Res.status).toBe(201);
    const m1 = (await m1Res.json()) as { milestone: { id: string } };

    await app.request(
      `/api/goals/${goal.id}/milestones`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({ title: 'Save second RM 15k' }),
      },
      ctx.env,
    );

    // Complete 1 of 2 milestones -> progress becomes 50%
    const toggleRes = await app.request(
      `/api/goals/${goal.id}/milestones/${m1.milestone.id}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({ completed: true }),
      },
      ctx.env,
    );
    expect(toggleRes.status).toBe(200);
    const toggled = (await toggleRes.json()) as { goal: { progress: number } };
    expect(toggled.goal.progress).toBe(50);

    // Switch to manual progress override (75%)
    const manualRes = await app.request(
      `/api/goals/${goal.id}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({ progressMode: 'manual', manualProgress: 75 }),
      },
      ctx.env,
    );
    expect(manualRes.status).toBe(200);
    const manualJson = (await manualRes.json()) as { goal: { progress: number } };
    expect(manualJson.goal.progress).toBe(75);
  });

  it('seeds starter habits idempotently, logs check-ins, and computes streaks & daily trends', async () => {
    const { app } = createApp();

    const seedRes = await app.request(
      '/api/habits/seed-starters',
      { method: 'POST', headers: { Cookie: cookie } },
      ctx.env,
    );
    expect(seedRes.status).toBe(200);
    const seedJson = (await seedRes.json()) as { created: number };
    expect(seedJson.created).toBe(7);

    // Re-seeding does not duplicate
    const reseed = await app.request(
      '/api/habits/seed-starters',
      { method: 'POST', headers: { Cookie: cookie } },
      ctx.env,
    );
    const reseedJson = (await reseed.json()) as { created: number };
    expect(reseedJson.created).toBe(0);

    // Fetch list to get Morning walk habit
    const list1 = await app.request(
      '/api/habits?date=2027-01-12',
      { headers: { Cookie: cookie } },
      ctx.env,
    );
    const list1Json = (await list1.json()) as {
      habits: Array<{ id: string; name: string }>;
    };
    const morningWalk = list1Json.habits.find((h) => h.name === 'Morning walk')!;
    expect(morningWalk).toBeTruthy();

    // Log 3 consecutive days (Jan 10, 11, 12)
    for (const date of ['2027-01-10', '2027-01-11', '2027-01-12']) {
      const logRes = await app.request(
        `/api/habits/${morningWalk.id}/logs`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Cookie: cookie },
          body: JSON.stringify({ date, completed: true }),
        },
        ctx.env,
      );
      expect(logRes.status).toBe(200);
    }

    const list2 = await app.request(
      '/api/habits?date=2027-01-12&trendDays=14',
      { headers: { Cookie: cookie } },
      ctx.env,
    );
    const list2Json = (await list2.json()) as {
      habits: Array<{
        id: string;
        stats: { currentStreak: number; bestStreak: number; completedToday: boolean };
      }>;
      dailyTrend: Array<{ date: string; completedCount: number }>;
    };
    const updatedWalk = list2Json.habits.find((h) => h.id === morningWalk.id)!;
    expect(updatedWalk.stats.currentStreak).toBe(3);
    expect(updatedWalk.stats.bestStreak).toBe(3);
    expect(updatedWalk.stats.completedToday).toBe(true);
    expect(list2Json.dailyTrend).toHaveLength(14);
    expect(list2Json.dailyTrend[list2Json.dailyTrend.length - 1]?.completedCount).toBe(1);
  });
});

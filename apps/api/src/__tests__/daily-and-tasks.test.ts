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

describe('Daily Planner & Tasks API', () => {
  let ctx: TestDbContext;
  let cookie: string;

  beforeEach(async () => {
    ctx = createTestD1();
    cookie = await bootstrapAuthedCookie(ctx);
  });

  afterEach(() => {
    ctx.close();
  });

  it('supports full Task CRUD, enforces Top 3 Daily Priorities limit, and filters tasks', async () => {
    const { app } = createApp();
    const date = '2027-01-12';

    // Create 3 Top Priorities
    for (let i = 1; i <= 3; i++) {
      const res = await app.request(
        '/api/tasks',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: cookie },
          body: JSON.stringify({
            title: `Priority #${i}`,
            priority: 'high',
            category: 'Work',
            scheduledDate: date,
            isTopPriority: true,
          }),
        },
        ctx.env,
      );
      expect(res.status).toBe(201);
      const data = (await res.json()) as { task: { topPriorityRank: number; id: string } };
      expect(data.task.topPriorityRank).toBe(i);
    }

    // 4th Top Priority for same date rejected cleanly
    const fourth = await app.request(
      '/api/tasks',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({
          title: 'Priority #4',
          scheduledDate: date,
          isTopPriority: true,
        }),
      },
      ctx.env,
    );
    expect(fourth.status).toBe(400);

    // Create regular task and search/filter
    const regularRes = await app.request(
      '/api/tasks',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({
          title: 'Buy kopi beans',
          priority: 'low',
          category: 'Errands',
          scheduledDate: date,
        }),
      },
      ctx.env,
    );
    expect(regularRes.status).toBe(201);
    const created = (await regularRes.json()) as { task: { id: string } };

    // Mark done sets completedAt
    const patchRes = await app.request(
      `/api/tasks/${created.task.id}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({ status: 'done' }),
      },
      ctx.env,
    );
    expect(patchRes.status).toBe(200);
    const patched = (await patchRes.json()) as {
      task: { status: string; completedAt: string | null };
    };
    expect(patched.task.status).toBe('done');
    expect(patched.task.completedAt).toBeTruthy();

    // Filter by search
    const searchRes = await app.request(
      `/api/tasks?scope=day&date=${date}&search=kopi`,
      { headers: { Cookie: cookie } },
      ctx.env,
    );
    expect(searchRes.status).toBe(200);
    const searchJson = (await searchRes.json()) as { tasks: Array<{ title: string }> };
    expect(searchJson.tasks).toHaveLength(1);
    expect(searchJson.tasks[0]?.title).toBe('Buy kopi beans');

    // Delete task
    const delRes = await app.request(
      `/api/tasks/${created.task.id}`,
      { method: 'DELETE', headers: { Cookie: cookie } },
      ctx.env,
    );
    expect(delRes.status).toBe(200);
  });

  it('manages Daily Plan highlights, time blocks, and one-click carryover to tomorrow', async () => {
    const { app } = createApp();
    const today = '2027-02-10';
    const tomorrow = '2027-02-11';

    // Save highlights + tomorrow priorities
    const putPlan = await app.request(
      `/api/daily-plans/${today}`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({
          highlights: 'Finished Q1 architecture review calmly.',
          tomorrowPriorities: ['Book dentist appointment', 'Prepare February budget'],
          notes: 'Keep morning meetings light.',
        }),
      },
      ctx.env,
    );
    expect(putPlan.status).toBe(200);

    // Create valid time block
    const blockRes = await app.request(
      `/api/daily-plans/${today}/time-blocks`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({
          startTime: '09:00',
          endTime: '11:00',
          title: 'Deep architecture work',
          category: 'Deep Focus',
        }),
      },
      ctx.env,
    );
    expect(blockRes.status).toBe(201);
    const { timeBlock } = (await blockRes.json()) as { timeBlock: { id: string } };

    // Reject invalid time block (endTime <= startTime)
    const badBlock = await app.request(
      `/api/daily-plans/${today}/time-blocks`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({
          startTime: '14:00',
          endTime: '13:30',
          title: 'Backwards block',
        }),
      },
      ctx.env,
    );
    expect(badBlock.status).toBe(400);

    // Toggle time block completion
    const patchBlock = await app.request(
      `/api/daily-plans/${today}/time-blocks/${timeBlock.id}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({ completed: true }),
      },
      ctx.env,
    );
    expect(patchBlock.status).toBe(200);

    // Create 1 incomplete task and 1 completed task on today
    await app.request(
      '/api/tasks',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({
          title: 'Incomplete task to carry over',
          scheduledDate: today,
          status: 'todo',
        }),
      },
      ctx.env,
    );
    await app.request(
      '/api/tasks',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({
          title: 'Already done task',
          scheduledDate: today,
          status: 'done',
        }),
      },
      ctx.env,
    );

    // Carry over unfinished tasks + tomorrow priorities to tomorrow
    const carryRes = await app.request(
      '/api/tasks/carryover',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({
          fromDate: today,
          toDate: tomorrow,
          includeIncompleteTasks: true,
          promoteTomorrowPriorities: true,
        }),
      },
      ctx.env,
    );
    expect(carryRes.status).toBe(200);
    const carryJson = (await carryRes.json()) as { movedCount: number; promotedCount: number };
    expect(carryJson.movedCount).toBe(1);
    expect(carryJson.promotedCount).toBe(2);

    // Verify tomorrow's daily plan now has 3 tasks (1 moved + 2 promoted as Top Priorities)
    const tomorrowRes = await app.request(
      `/api/daily-plans/${tomorrow}`,
      { headers: { Cookie: cookie } },
      ctx.env,
    );
    expect(tomorrowRes.status).toBe(200);
    const tomorrowData = (await tomorrowRes.json()) as {
      tasks: Array<{ title: string; isTopPriority: boolean }>;
    };
    expect(tomorrowData.tasks).toHaveLength(3);
    expect(tomorrowData.tasks.filter((t) => t.isTopPriority)).toHaveLength(2);
  });
});

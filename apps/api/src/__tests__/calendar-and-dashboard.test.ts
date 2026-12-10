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

describe('Calendar Events, Holidays & Dashboard API', () => {
  let ctx: TestDbContext;
  let cookie: string;

  beforeEach(async () => {
    ctx = createTestD1();
    cookie = await bootstrapAuthedCookie(ctx);
  });

  afterEach(() => {
    ctx.close();
  });

  it('supports Event CRUD and expands recurring occurrences over date windows', async () => {
    const { app } = createApp();

    const createRes = await app.request(
      '/api/events',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({
          title: 'Weekly Team Sync',
          category: 'Work',
          color: '#3E6B89',
          startDate: '2027-01-04',
          endDate: '2027-01-04',
          startTime: '10:00',
          endTime: '10:45',
          allDay: false,
          recurrence: 'weekly',
          recurrenceUntil: '2027-01-25',
          reminderMinutes: 10,
        }),
      },
      ctx.env,
    );
    expect(createRes.status).toBe(201);
    const { event } = (await createRes.json()) as { event: { id: string } };

    const listRes = await app.request(
      '/api/events?from=2027-01-01&to=2027-01-31',
      { headers: { Cookie: cookie } },
      ctx.env,
    );
    expect(listRes.status).toBe(200);
    const listJson = (await listRes.json()) as {
      events: unknown[];
      occurrences: Array<{ startDate: string }>;
    };
    expect(listJson.events).toHaveLength(1);
    expect(listJson.occurrences.map((o) => o.startDate)).toEqual([
      '2027-01-04',
      '2027-01-11',
      '2027-01-18',
      '2027-01-25',
    ]);

    const patchRes = await app.request(
      `/api/events/${event.id}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({ title: 'Updated Sync', location: 'KL Sentral' }),
      },
      ctx.env,
    );
    expect(patchRes.status).toBe(200);

    const delRes = await app.request(
      `/api/events/${event.id}`,
      { method: 'DELETE', headers: { Cookie: cookie } },
      ctx.env,
    );
    expect(delRes.status).toBe(200);
  });

  it('lists seeded 2027 Malaysian holidays and supports toggling/CRUD', async () => {
    const { app } = createApp();

    const klRes = await app.request(
      '/api/holidays?year=2027&region=kl',
      { headers: { Cookie: cookie } },
      ctx.env,
    );
    expect(klRes.status).toBe(200);
    const klJson = (await klRes.json()) as { holidays: Array<{ id: string; name: string }> };
    expect(klJson.holidays.some((h) => h.name === 'Federal Territory Day')).toBe(true);
    expect(klJson.holidays.some((h) => h.name === 'Birthday of the Sultan of Selangor')).toBe(false);

    const addCustom = await app.request(
      '/api/holidays',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({
          date: '2027-04-12',
          name: 'Personal Rest Day',
          region: 'custom',
        }),
      },
      ctx.env,
    );
    expect(addCustom.status).toBe(201);
    const { holiday } = (await addCustom.json()) as { holiday: { id: string; isObserved: boolean } };

    const toggleRes = await app.request(
      `/api/holidays/${holiday.id}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({ isObserved: false }),
      },
      ctx.env,
    );
    expect(toggleRes.status).toBe(200);
    const toggled = (await toggleRes.json()) as { holiday: { isObserved: boolean } };
    expect(toggled.holiday.isObserved).toBe(false);
  });

  it('aggregates live Dashboard summary across tasks, upcoming events, and MY holidays', async () => {
    const { app } = createApp();

    await app.request(
      '/api/tasks',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({
          title: 'Finish Q1 budget',
          scheduledDate: '2027-02-01',
          isTopPriority: true,
        }),
      },
      ctx.env,
    );

    await app.request(
      '/api/events',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({
          title: 'Dentist Visit',
          startDate: '2027-02-03',
          endDate: '2027-02-03',
          startTime: '14:30',
          endTime: '15:30',
          allDay: false,
        }),
      },
      ctx.env,
    );

    const dashRes = await app.request(
      '/api/dashboard?date=2027-02-01',
      { headers: { Cookie: cookie } },
      ctx.env,
    );
    expect(dashRes.status).toBe(200);
    const { summary } = (await dashRes.json()) as {
      summary: {
        date: string;
        tasks: { topPriorities: unknown[]; todayTotal: number };
        calendar: { upcomingEvents: unknown[]; upcomingHolidays: Array<{ name: string }> };
        finance: { incomeSen: number; expenseSen: number; netSavingsSen: number };
      };
    };

    expect(summary.date).toBe('2027-02-01');
    expect(summary.tasks.todayTotal).toBe(1);
    expect(summary.tasks.topPriorities).toHaveLength(1);
    expect(summary.calendar.upcomingEvents).toHaveLength(1);
    expect(summary.calendar.upcomingHolidays.some((h) => h.name === 'Federal Territory Day')).toBe(
      true,
    );
    expect(summary.finance.netSavingsSen).toBe(0);
  });
});

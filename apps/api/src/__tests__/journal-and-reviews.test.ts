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

describe('Journal & Monthly/Yearly Review API', () => {
  let ctx: TestDbContext;
  let cookie: string;

  beforeEach(async () => {
    ctx = createTestD1();
    cookie = await bootstrapAuthedCookie(ctx);
  });

  afterEach(() => {
    ctx.close();
  });

  it('upserts Markdown journal entries and filters by keyword, mood, and date range', async () => {
    const { app } = createApp();

    const save1 = await app.request(
      '/api/journal/2027-01-10',
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({
          title: 'Quiet Sunday in KL',
          contentMarkdown: '## Morning\nEnjoyed kopi and **long walk** at KLCC Park.',
          mood: 5,
          gratitude: ['Family breakfast', 'Cool morning breeze'],
          reflection: 'Slow weekends restore energy.',
          memorableMoments: 'Walked 8,000 steps before 9am.',
          lessonsLearned: 'Sleep early on Saturday.',
          tags: ['kl', 'health'],
        }),
      },
      ctx.env,
    );
    expect(save1.status).toBe(200);

    const save2 = await app.request(
      '/api/journal/2027-02-14',
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({
          title: 'Busy Midweek',
          contentMarkdown: 'Wrapped up sprint deliverables.',
          mood: 3,
          gratitude: ['Supportive teammates'],
        }),
      },
      ctx.env,
    );
    expect(save2.status).toBe(200);

    // Search by keyword
    const searchRes = await app.request(
      '/api/journal?search=kopi',
      { headers: { Cookie: cookie } },
      ctx.env,
    );
    const searchJson = (await searchRes.json()) as { entries: Array<{ date: string }> };
    expect(searchJson.entries).toHaveLength(1);
    expect(searchJson.entries[0]?.date).toBe('2027-01-10');

    // Filter by mood + date range
    const filterRes = await app.request(
      '/api/journal?mood=3&from=2027-02-01&to=2027-02-28',
      { headers: { Cookie: cookie } },
      ctx.env,
    );
    const filterJson = (await filterRes.json()) as { entries: Array<{ date: string }> };
    expect(filterJson.entries).toHaveLength(1);
    expect(filterJson.entries[0]?.date).toBe('2027-02-14');

    // Delete entry
    const delRes = await app.request(
      '/api/journal/2027-02-14',
      { method: 'DELETE', headers: { Cookie: cookie } },
      ctx.env,
    );
    expect(delRes.status).toBe(200);
  });

  it('saves Monthly Reviews and aggregates consolidated 2027 Year-in-Review stats', async () => {
    const { app } = createApp();

    // Seed a completed task, goal, and journal entry in Jan 2027
    await app.request(
      '/api/tasks',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({
          title: 'Plan 2027 roadmap',
          scheduledDate: '2027-01-05',
          status: 'done',
        }),
      },
      ctx.env,
    );
    await app.request(
      '/api/journal/2027-01-05',
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({ title: 'Strong start', mood: 4 }),
      },
      ctx.env,
    );

    const putReview = await app.request(
      '/api/reviews/monthly/2027-01',
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({
          achievements: 'Established morning walk routine.',
          goalsSummary: 'On track for Q1 milestones.',
          memorableMoments: 'CNY reunion dinner preparation.',
          challenges: 'Late nights mid-month.',
          improvements: 'Phone away by 10:30pm.',
          nextMonthFocus: 'February fitness consistency.',
          rating: 8,
        }),
      },
      ctx.env,
    );
    expect(putReview.status).toBe(200);

    const monthRes = await app.request(
      '/api/reviews/monthly/2027-01',
      { headers: { Cookie: cookie } },
      ctx.env,
    );
    expect(monthRes.status).toBe(200);
    const monthJson = (await monthRes.json()) as {
      review: { rating: number };
      snapshot: { tasksCompleted: number; journalEntriesCount: number; averageMood: number };
    };
    expect(monthJson.review.rating).toBe(8);
    expect(monthJson.snapshot.tasksCompleted).toBe(1);
    expect(monthJson.snapshot.journalEntriesCount).toBe(1);
    expect(monthJson.snapshot.averageMood).toBe(4);

    const yearRes = await app.request(
      '/api/reviews/yearly/2027',
      { headers: { Cookie: cookie } },
      ctx.env,
    );
    expect(yearRes.status).toBe(200);
    const yearJson = (await yearRes.json()) as {
      summary: {
        year: number;
        tasksCompleted: number;
        reviewsCompletedCount: number;
        averageMonthlyRating: number;
        months: Array<{ month: string; rating: number | null }>;
      };
    };
    expect(yearJson.summary.year).toBe(2027);
    expect(yearJson.summary.tasksCompleted).toBe(1);
    expect(yearJson.summary.reviewsCompletedCount).toBe(1);
    expect(yearJson.summary.averageMonthlyRating).toBe(8);
    expect(yearJson.summary.months).toHaveLength(12);
    expect(yearJson.summary.months[0]?.rating).toBe(8);
  });
});

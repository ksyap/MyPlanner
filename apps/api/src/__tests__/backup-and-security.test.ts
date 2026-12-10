import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { backupPayloadSchema } from '@myplanner/shared';
import { createApp } from '../app';
import { escapeCsvCell } from '../lib/csv';
import { resolveSessionSecret } from '../lib/crypto';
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

describe('Backup, CSV Export & Security Hardening (Phase 6)', () => {
  let ctx: TestDbContext;
  let cookie: string;

  beforeEach(async () => {
    ctx = createTestD1();
    cookie = await bootstrapAuthedCookie(ctx);
  });

  afterEach(() => {
    ctx.close();
  });

  it('neutralizes CSV spreadsheet formula-injection payloads', () => {
    expect(escapeCsvCell('=CMD|"/C calc"!A0')).toBe('"\'=CMD|""/C calc""!A0"');
    expect(escapeCsvCell('+SUM(A1:A5)')).toBe("'+SUM(A1:A5)");
    expect(escapeCsvCell('-1+2')).toBe("'-1+2");
    expect(escapeCsvCell('@IMPORTXML()')).toBe("'@IMPORTXML()");
    expect(escapeCsvCell('Kopi, Toast')).toBe('"Kopi, Toast"');
  });

  it('exports full JSON without credentials, exports CSVs, and restores cleanly round-trip', async () => {
    const { app } = createApp();

    // Seed sample task, expense (with formula-like description), and journal entry
    await app.request(
      '/api/tasks',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({
          title: 'Renew Malaysian passport',
          scheduledDate: '2027-04-02',
          priority: 'high',
          isTopPriority: true,
        }),
      },
      ctx.env,
    );

    const catsRes = await app.request(
      '/api/finance/categories',
      { headers: { Cookie: cookie } },
      ctx.env,
    );
    const { categories } = (await catsRes.json()) as { categories: Array<{ id: string }> };
    const catId = categories[0]!.id;

    await app.request(
      '/api/finance/expenses',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({
          date: '2027-04-02',
          categoryId: catId,
          description: '=HYPERLINK("http://evil") Nasi Lemak',
          amountSen: 1850,
          paymentMethod: 'DuitNow / QR',
        }),
      },
      ctx.env,
    );

    // 1. Export JSON backup
    const exportRes = await app.request(
      '/api/backup/export.json',
      { headers: { Cookie: cookie } },
      ctx.env,
    );
    expect(exportRes.status).toBe(200);
    expect(exportRes.headers.get('cache-control')).toBe('no-store');
    const rawText = await exportRes.text();
    expect(rawText).not.toContain('passphraseHash');
    expect(rawText).not.toContain('passphraseSalt');

    const backup = backupPayloadSchema.parse(JSON.parse(rawText));
    expect(backup.data.tasks).toHaveLength(1);
    expect(backup.data.expenses).toHaveLength(1);
    expect(backup.data.holidays.length).toBeGreaterThanOrEqual(20);

    // 2. Export Expenses & Tasks CSV
    const expCsvRes = await app.request(
      '/api/backup/expenses.csv',
      { headers: { Cookie: cookie } },
      ctx.env,
    );
    expect(expCsvRes.status).toBe(200);
    const expCsv = await expCsvRes.text();
    expect(expCsv).toContain('18.50');
    expect(expCsv).toContain("'=HYPERLINK");

    const tasksCsvRes = await app.request(
      '/api/backup/tasks.csv',
      { headers: { Cookie: cookie } },
      ctx.env,
    );
    expect(tasksCsvRes.status).toBe(200);
    expect(await tasksCsvRes.text()).toContain('Renew Malaysian passport');

    // 3. Preview backup
    const previewRes = await app.request(
      '/api/backup/preview',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify(backup),
      },
      ctx.env,
    );
    expect(previewRes.status).toBe(200);
    const { preview } = (await previewRes.json()) as {
      preview: { counts: { tasks: number; expenses: number } };
    };
    expect(preview.counts.tasks).toBe(1);
    expect(preview.counts.expenses).toBe(1);

    // 4. Delete task, then restore backup and confirm task & expense return intact
    const taskId = backup.data.tasks[0]!.id;
    await app.request(
      `/api/tasks/${taskId}`,
      { method: 'DELETE', headers: { Cookie: cookie } },
      ctx.env,
    );

    const restoreRes = await app.request(
      '/api/backup/restore',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify(backup),
      },
      ctx.env,
    );
    expect(restoreRes.status).toBe(200);

    const tasksAfter = await app.request(
      '/api/tasks?scope=all',
      { headers: { Cookie: cookie } },
      ctx.env,
    );
    const tasksAfterJson = (await tasksAfter.json()) as { tasks: Array<{ title: string }> };
    expect(tasksAfterJson.tasks).toHaveLength(1);
    expect(tasksAfterJson.tasks[0]?.title).toBe('Renew Malaysian passport');
  });

  it('enforces auth boundaries on all protected API modules and requires SESSION_SECRET in production', async () => {
    const { app } = createApp();
    const protectedPaths = [
      '/api/settings',
      '/api/dashboard',
      '/api/tasks',
      '/api/daily-plans/2027-01-01',
      '/api/events?from=2027-01-01&to=2027-01-31',
      '/api/holidays?year=2027',
      '/api/goals',
      '/api/habits',
      '/api/journal',
      '/api/reviews/monthly',
      '/api/finance/overview',
      '/api/backup/export.json',
      '/api/backup/expenses.csv',
      '/api/backup/tasks.csv',
    ];

    for (const path of protectedPaths) {
      const res = await app.request(path, {}, ctx.env);
      expect(res.status, `Expected 401 for ${path}`).toBe(401);
      expect(res.headers.get('x-content-type-options')).toBe('nosniff');
      expect(res.headers.get('x-frame-options')).toBe('DENY');
      expect(res.headers.get('content-security-policy')).toContain("default-src 'self'");
      expect(res.headers.get('cache-control')).toBe('no-store');
    }

    expect(() => resolveSessionSecret({ APP_ENV: 'production' })).toThrow();
    expect(
      resolveSessionSecret({
        APP_ENV: 'production',
        SESSION_SECRET: 'a-very-strong-production-secret-2027',
      }),
    ).toBe('a-very-strong-production-secret-2027');
  });
});

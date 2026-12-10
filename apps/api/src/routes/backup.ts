import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import {
  DEFAULT_TIMEZONE,
  backupPayloadSchema,
  todayMYT,
} from '@myplanner/shared';
import type { AppEnv } from '../env';
import { createDb } from '../db';
import { requireAuth } from '../middleware/auth';
import {
  exportExpensesCsv,
  exportFullBackup,
  exportTasksCsv,
  previewBackup,
  restoreFullBackup,
} from '../services/backup.service';

export function createBackupRoutes() {
  return new Hono<AppEnv>()
    .use('*', requireAuth)
    .get('/export.json', async (c) => {
      const userId = c.get('userId')!;
      const tz = c.env?.DEFAULT_TIMEZONE ?? DEFAULT_TIMEZONE;
      const dateStr = todayMYT(new Date(), tz);
      const db = createDb(c.env.DB);
      const payload = await exportFullBackup(db, userId);

      c.header('Content-Disposition', `attachment; filename="myplanner-2027-backup-${dateStr}.json"`);
      return c.json(payload);
    })
    .get('/expenses.csv', async (c) => {
      const tz = c.env?.DEFAULT_TIMEZONE ?? DEFAULT_TIMEZONE;
      const dateStr = todayMYT(new Date(), tz);
      const db = createDb(c.env.DB);
      const csv = await exportExpensesCsv(db);

      return new Response(csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="myplanner-2027-expenses-${dateStr}.csv"`,
          'Cache-Control': 'no-store',
        },
      });
    })
    .get('/tasks.csv', async (c) => {
      const tz = c.env?.DEFAULT_TIMEZONE ?? DEFAULT_TIMEZONE;
      const dateStr = todayMYT(new Date(), tz);
      const db = createDb(c.env.DB);
      const csv = await exportTasksCsv(db);

      return new Response(csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="myplanner-2027-tasks-${dateStr}.csv"`,
          'Cache-Control': 'no-store',
        },
      });
    })
    .post('/preview', zValidator('json', backupPayloadSchema), (c) => {
      const payload = c.req.valid('json');
      const preview = previewBackup(payload);
      return c.json({ preview });
    })
    .post('/restore', zValidator('json', backupPayloadSchema), async (c) => {
      const userId = c.get('userId')!;
      const payload = c.req.valid('json');
      const db = createDb(c.env.DB);
      const restored = await restoreFullBackup(db, userId, payload);
      return c.json({ ok: true as const, restored });
    });
}

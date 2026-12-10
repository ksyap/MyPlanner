import { Hono } from 'hono';
import { DEFAULT_TIMEZONE, isoDateSchema, todayMYT } from '@myplanner/shared';
import type { AppEnv } from '../env';
import { createDb } from '../db';
import { requireAuth } from '../middleware/auth';
import { getDashboardSummary } from '../services/dashboard.service';

export function createDashboardRoutes() {
  return new Hono<AppEnv>()
    .use('*', requireAuth)
    .get('/', async (c) => {
      const userId = c.get('userId')!;
      const tz = c.env?.DEFAULT_TIMEZONE ?? DEFAULT_TIMEZONE;
      const dateQuery = c.req.query('date');
      let date = todayMYT(new Date(), tz);
      if (dateQuery) {
        const parsed = isoDateSchema.safeParse(dateQuery);
        if (!parsed.success) {
          return c.json({ error: 'Invalid date query parameter' }, 400);
        }
        date = parsed.data;
      }
      const db = createDb(c.env.DB);
      const summary = await getDashboardSummary(db, userId, date);
      return c.json({ summary });
    });
}

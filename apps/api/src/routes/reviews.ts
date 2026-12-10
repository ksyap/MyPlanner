import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import {
  PLANNER_YEAR,
  isoMonthSchema,
  upsertMonthlyReviewSchema,
} from '@myplanner/shared';
import type { AppEnv } from '../env';
import { createDb } from '../db';
import { requireAuth } from '../middleware/auth';
import {
  getMonthlyReview,
  listMonthlyReviewsForYear,
  upsertMonthlyReview,
} from '../repositories/reviews.repo';
import { getMonthlySnapshot, getYearInReview } from '../services/reviews.service';

export function createReviewsRoutes() {
  return new Hono<AppEnv>()
    .use('*', requireAuth)
    .get('/monthly', async (c) => {
      const yearRaw = Number(c.req.query('year') ?? PLANNER_YEAR);
      const year = Number.isFinite(yearRaw) && yearRaw >= 2020 && yearRaw <= 2050 ? yearRaw : PLANNER_YEAR;
      const db = createDb(c.env.DB);
      const reviews = await listMonthlyReviewsForYear(db, year);
      return c.json({ year, reviews });
    })
    .get('/monthly/:month', async (c) => {
      const parsed = isoMonthSchema.safeParse(c.req.param('month'));
      if (!parsed.success) {
        return c.json({ error: 'Invalid month format. Expected YYYY-MM.' }, 400);
      }
      const db = createDb(c.env.DB);
      const [review, snapshot] = await Promise.all([
        getMonthlyReview(db, parsed.data),
        getMonthlySnapshot(db, parsed.data),
      ]);
      return c.json({ review, snapshot });
    })
    .put('/monthly/:month', zValidator('json', upsertMonthlyReviewSchema), async (c) => {
      const parsed = isoMonthSchema.safeParse(c.req.param('month'));
      if (!parsed.success) {
        return c.json({ error: 'Invalid month format. Expected YYYY-MM.' }, 400);
      }
      const db = createDb(c.env.DB);
      const review = await upsertMonthlyReview(db, parsed.data, c.req.valid('json'));
      return c.json({ review });
    })
    .get('/yearly/:year', async (c) => {
      const yearRaw = Number(c.req.param('year'));
      if (!Number.isInteger(yearRaw) || yearRaw < 2020 || yearRaw > 2050) {
        return c.json({ error: 'Invalid year parameter' }, 400);
      }
      const db = createDb(c.env.DB);
      const summary = await getYearInReview(db, yearRaw);
      return c.json({ summary });
    });
}

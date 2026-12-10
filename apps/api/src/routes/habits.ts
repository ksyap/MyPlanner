import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import {
  DEFAULT_TIMEZONE,
  createHabitSchema,
  isoDateSchema,
  todayMYT,
  toggleHabitLogSchema,
  updateHabitSchema,
} from '@myplanner/shared';
import type { AppEnv } from '../env';
import { createDb } from '../db';
import { requireAuth } from '../middleware/auth';
import {
  createHabit,
  deleteHabit,
  listHabitsWithStats,
  seedStarterHabits,
  setHabitLog,
  updateHabit,
} from '../repositories/habits.repo';

export function createHabitsRoutes() {
  return new Hono<AppEnv>()
    .use('*', requireAuth)
    .get('/', async (c) => {
      const db = createDb(c.env.DB);
      const tz = c.env?.DEFAULT_TIMEZONE ?? DEFAULT_TIMEZONE;
      const dateParam = c.req.query('date');
      const referenceDate =
        dateParam && isoDateSchema.safeParse(dateParam).success
          ? dateParam
          : todayMYT(new Date(), tz);
      const includeArchived = c.req.query('includeArchived') === 'true';
      const trendDaysRaw = Number(c.req.query('trendDays') ?? 14);
      const trendDays = Number.isFinite(trendDaysRaw)
        ? Math.max(7, Math.min(30, Math.round(trendDaysRaw)))
        : 14;

      const data = await listHabitsWithStats(db, {
        referenceDate,
        includeArchived,
        trendDays,
      });
      return c.json({ referenceDate, ...data });
    })
    .post('/', zValidator('json', createHabitSchema), async (c) => {
      const db = createDb(c.env.DB);
      const tz = c.env?.DEFAULT_TIMEZONE ?? DEFAULT_TIMEZONE;
      const habit = await createHabit(db, c.req.valid('json'), todayMYT(new Date(), tz));
      return c.json({ habit }, 201);
    })
    .post('/seed-starters', async (c) => {
      const db = createDb(c.env.DB);
      const created = await seedStarterHabits(db);
      return c.json({ ok: true as const, created });
    })
    .patch('/:id', zValidator('json', updateHabitSchema), async (c) => {
      const db = createDb(c.env.DB);
      const updated = await updateHabit(db, c.req.param('id'), c.req.valid('json'));
      if (!updated) return c.json({ error: 'Habit not found' }, 404);
      return c.json({ ok: true as const, id: updated.id });
    })
    .delete('/:id', async (c) => {
      const db = createDb(c.env.DB);
      const deleted = await deleteHabit(db, c.req.param('id'));
      if (!deleted) return c.json({ error: 'Habit not found' }, 404);
      return c.json({ ok: true as const });
    })
    .put('/:id/logs', zValidator('json', toggleHabitLogSchema), async (c) => {
      const db = createDb(c.env.DB);
      const body = c.req.valid('json');
      const log = await setHabitLog(db, c.req.param('id'), body);
      return c.json({ ok: true as const, log });
    });
}

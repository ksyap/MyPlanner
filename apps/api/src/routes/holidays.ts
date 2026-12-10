import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import {
  createHolidaySchema,
  listHolidaysQuerySchema,
  updateHolidaySchema,
} from '@myplanner/shared';
import type { AppEnv } from '../env';
import { createDb } from '../db';
import { requireAuth } from '../middleware/auth';
import {
  createHoliday,
  deleteHoliday,
  listHolidays,
  updateHoliday,
} from '../repositories/holidays.repo';

export function createHolidaysRoutes() {
  return new Hono<AppEnv>()
    .use('*', requireAuth)
    .get('/', zValidator('query', listHolidaysQuerySchema), async (c) => {
      const db = createDb(c.env.DB);
      const query = c.req.valid('query');
      const items = await listHolidays(db, {
        year: query.year,
        region: query.region,
        onlyObserved: query.onlyObserved,
      });
      return c.json({ holidays: items });
    })
    .post('/', zValidator('json', createHolidaySchema), async (c) => {
      const db = createDb(c.env.DB);
      const body = c.req.valid('json');
      try {
        const holiday = await createHoliday(db, body);
        return c.json({ holiday }, 201);
      } catch (err) {
        if (err instanceof Error && err.message.includes('UNIQUE')) {
          return c.json({ error: 'A holiday with that date and name already exists.' }, 409);
        }
        throw err;
      }
    })
    .patch('/:id', zValidator('json', updateHolidaySchema), async (c) => {
      const db = createDb(c.env.DB);
      const body = c.req.valid('json');
      const holiday = await updateHoliday(db, c.req.param('id'), body);
      if (!holiday) return c.json({ error: 'Holiday not found' }, 404);
      return c.json({ holiday });
    })
    .delete('/:id', async (c) => {
      const db = createDb(c.env.DB);
      const deleted = await deleteHoliday(db, c.req.param('id'));
      if (!deleted) return c.json({ error: 'Holiday not found' }, 404);
      return c.json({ ok: true as const });
    });
}

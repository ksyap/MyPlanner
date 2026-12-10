import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import {
  createTimeBlockSchema,
  isoDateSchema,
  updateTimeBlockSchema,
  upsertDailyPlanSchema,
} from '@myplanner/shared';
import type { AppEnv } from '../env';
import { createDb } from '../db';
import { requireAuth } from '../middleware/auth';
import {
  createTimeBlock,
  deleteTimeBlock,
  getDailyPlan,
  listTimeBlocks,
  updateTimeBlock,
  upsertDailyPlan,
} from '../repositories/daily-plans.repo';
import { listTasks } from '../repositories/tasks.repo';

export function createDailyPlansRoutes() {
  return new Hono<AppEnv>()
    .use('*', requireAuth)
    .get('/:date', async (c) => {
      const dateParam = isoDateSchema.safeParse(c.req.param('date'));
      if (!dateParam.success) {
        return c.json({ error: 'Invalid date format. Expected YYYY-MM-DD.' }, 400);
      }
      const date = dateParam.data;
      const db = createDb(c.env.DB);
      const [plan, timeBlocks, tasks] = await Promise.all([
        getDailyPlan(db, date),
        listTimeBlocks(db, date),
        listTasks(db, { scope: 'day', date }),
      ]);
      return c.json({ date, plan, timeBlocks, tasks });
    })
    .put('/:date', zValidator('json', upsertDailyPlanSchema), async (c) => {
      const dateParam = isoDateSchema.safeParse(c.req.param('date'));
      if (!dateParam.success) {
        return c.json({ error: 'Invalid date format. Expected YYYY-MM-DD.' }, 400);
      }
      const db = createDb(c.env.DB);
      const body = c.req.valid('json');
      const plan = await upsertDailyPlan(db, dateParam.data, body);
      return c.json({ plan });
    })
    .post('/:date/time-blocks', zValidator('json', createTimeBlockSchema), async (c) => {
      const dateParam = isoDateSchema.safeParse(c.req.param('date'));
      if (!dateParam.success) {
        return c.json({ error: 'Invalid date format. Expected YYYY-MM-DD.' }, 400);
      }
      const db = createDb(c.env.DB);
      const body = c.req.valid('json');
      const timeBlock = await createTimeBlock(db, dateParam.data, body);
      return c.json({ timeBlock }, 201);
    })
    .patch(
      '/:date/time-blocks/:blockId',
      zValidator('json', updateTimeBlockSchema),
      async (c) => {
        const dateParam = isoDateSchema.safeParse(c.req.param('date'));
        if (!dateParam.success) {
          return c.json({ error: 'Invalid date format. Expected YYYY-MM-DD.' }, 400);
        }
        const db = createDb(c.env.DB);
        const body = c.req.valid('json');
        try {
          const timeBlock = await updateTimeBlock(db, dateParam.data, c.req.param('blockId'), body);
          if (!timeBlock) {
            return c.json({ error: 'Time block not found' }, 404);
          }
          return c.json({ timeBlock });
        } catch (err) {
          if (err instanceof Error && err.message === 'INVALID_TIME_RANGE') {
            return c.json({ error: 'End time must be after start time' }, 400);
          }
          throw err;
        }
      },
    )
    .delete('/:date/time-blocks/:blockId', async (c) => {
      const dateParam = isoDateSchema.safeParse(c.req.param('date'));
      if (!dateParam.success) {
        return c.json({ error: 'Invalid date format. Expected YYYY-MM-DD.' }, 400);
      }
      const db = createDb(c.env.DB);
      const deleted = await deleteTimeBlock(db, dateParam.data, c.req.param('blockId'));
      if (!deleted) {
        return c.json({ error: 'Time block not found' }, 404);
      }
      return c.json({ ok: true as const });
    });
}

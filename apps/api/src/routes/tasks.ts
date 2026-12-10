import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import {
  carryoverTasksSchema,
  createTaskSchema,
  listTasksQuerySchema,
  updateTaskSchema,
} from '@myplanner/shared';
import type { AppEnv } from '../env';
import { createDb } from '../db';
import { requireAuth } from '../middleware/auth';
import {
  carryoverTasks,
  createTask,
  deleteTask,
  getTaskById,
  listTasks,
  updateTask,
} from '../repositories/tasks.repo';

export function createTasksRoutes() {
  return new Hono<AppEnv>()
    .use('*', requireAuth)
    .get('/', zValidator('query', listTasksQuerySchema), async (c) => {
      const db = createDb(c.env.DB);
      const query = c.req.valid('query');
      const items = await listTasks(db, query);
      return c.json({ tasks: items });
    })
    .post('/', zValidator('json', createTaskSchema), async (c) => {
      const db = createDb(c.env.DB);
      const body = c.req.valid('json');
      try {
        const task = await createTask(db, body);
        return c.json({ task }, 201);
      } catch (err) {
        if (err instanceof Error && err.message === 'TOP_PRIORITY_LIMIT') {
          return c.json({ error: 'You can only set up to 3 Top Daily Priorities per day.' }, 400);
        }
        throw err;
      }
    })
    .post('/carryover', zValidator('json', carryoverTasksSchema), async (c) => {
      const db = createDb(c.env.DB);
      const body = c.req.valid('json');
      if (body.fromDate === body.toDate) {
        return c.json({ error: 'Source and target dates must be different.' }, 400);
      }
      const result = await carryoverTasks(db, body);
      return c.json({ ok: true as const, ...result });
    })
    .get('/:id', async (c) => {
      const db = createDb(c.env.DB);
      const task = await getTaskById(db, c.req.param('id'));
      if (!task) {
        return c.json({ error: 'Task not found' }, 404);
      }
      return c.json({ task });
    })
    .patch('/:id', zValidator('json', updateTaskSchema), async (c) => {
      const db = createDb(c.env.DB);
      const body = c.req.valid('json');
      try {
        const task = await updateTask(db, c.req.param('id'), body);
        if (!task) {
          return c.json({ error: 'Task not found' }, 404);
        }
        return c.json({ task });
      } catch (err) {
        if (err instanceof Error && err.message === 'TOP_PRIORITY_LIMIT') {
          return c.json({ error: 'You can only set up to 3 Top Daily Priorities per day.' }, 400);
        }
        throw err;
      }
    })
    .delete('/:id', async (c) => {
      const db = createDb(c.env.DB);
      const deleted = await deleteTask(db, c.req.param('id'));
      if (!deleted) {
        return c.json({ error: 'Task not found' }, 404);
      }
      return c.json({ ok: true as const });
    });
}

import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { createEventSchema, listEventsQuerySchema, updateEventSchema } from '@myplanner/shared';
import type { AppEnv } from '../env';
import { createDb } from '../db';
import { requireAuth } from '../middleware/auth';
import {
  createEvent,
  deleteEvent,
  getEventById,
  listEventsInWindow,
  updateEvent,
} from '../repositories/events.repo';

export function createEventsRoutes() {
  return new Hono<AppEnv>()
    .use('*', requireAuth)
    .get('/', zValidator('query', listEventsQuerySchema), async (c) => {
      const db = createDb(c.env.DB);
      const { from, to } = c.req.valid('query');
      if (to < from) {
        return c.json({ error: '`to` date must be on or after `from` date.' }, 400);
      }
      const data = await listEventsInWindow(db, from, to);
      return c.json(data);
    })
    .post('/', zValidator('json', createEventSchema), async (c) => {
      const db = createDb(c.env.DB);
      const body = c.req.valid('json');
      const event = await createEvent(db, body);
      return c.json({ event }, 201);
    })
    .get('/:id', async (c) => {
      const db = createDb(c.env.DB);
      const event = await getEventById(db, c.req.param('id'));
      if (!event) return c.json({ error: 'Event not found' }, 404);
      return c.json({ event });
    })
    .patch('/:id', zValidator('json', updateEventSchema), async (c) => {
      const db = createDb(c.env.DB);
      const body = c.req.valid('json');
      try {
        const event = await updateEvent(db, c.req.param('id'), body);
        if (!event) return c.json({ error: 'Event not found' }, 404);
        return c.json({ event });
      } catch (err) {
        if (err instanceof Error && err.message === 'INVALID_DATE_RANGE') {
          return c.json({ error: 'End date cannot be before start date' }, 400);
        }
        if (err instanceof Error && err.message === 'INVALID_TIME_RANGE') {
          return c.json({ error: 'End time must be after start time' }, 400);
        }
        throw err;
      }
    })
    .delete('/:id', async (c) => {
      const db = createDb(c.env.DB);
      const deleted = await deleteEvent(db, c.req.param('id'));
      if (!deleted) return c.json({ error: 'Event not found' }, 404);
      return c.json({ ok: true as const });
    });
}

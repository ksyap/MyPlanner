import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import {
  isoDateSchema,
  listJournalQuerySchema,
  upsertJournalEntrySchema,
} from '@myplanner/shared';
import type { AppEnv } from '../env';
import { createDb } from '../db';
import { requireAuth } from '../middleware/auth';
import {
  deleteJournalEntry,
  getJournalByDate,
  listJournalEntries,
  upsertJournalEntry,
} from '../repositories/journal.repo';

export function createJournalRoutes() {
  return new Hono<AppEnv>()
    .use('*', requireAuth)
    .get('/', zValidator('query', listJournalQuerySchema), async (c) => {
      const db = createDb(c.env.DB);
      const query = c.req.valid('query');
      const entries = await listJournalEntries(db, query);
      return c.json({ entries });
    })
    .get('/:date', async (c) => {
      const parsed = isoDateSchema.safeParse(c.req.param('date'));
      if (!parsed.success) {
        return c.json({ error: 'Invalid date format. Expected YYYY-MM-DD.' }, 400);
      }
      const db = createDb(c.env.DB);
      const entry = await getJournalByDate(db, parsed.data);
      return c.json({ entry });
    })
    .put('/:date', zValidator('json', upsertJournalEntrySchema), async (c) => {
      const parsed = isoDateSchema.safeParse(c.req.param('date'));
      if (!parsed.success) {
        return c.json({ error: 'Invalid date format. Expected YYYY-MM-DD.' }, 400);
      }
      const db = createDb(c.env.DB);
      const entry = await upsertJournalEntry(db, parsed.data, c.req.valid('json'));
      return c.json({ entry });
    })
    .delete('/:date', async (c) => {
      const parsed = isoDateSchema.safeParse(c.req.param('date'));
      if (!parsed.success) {
        return c.json({ error: 'Invalid date format. Expected YYYY-MM-DD.' }, 400);
      }
      const db = createDb(c.env.DB);
      const deleted = await deleteJournalEntry(db, parsed.data);
      if (!deleted) return c.json({ error: 'Journal entry not found' }, 404);
      return c.json({ ok: true as const });
    });
}

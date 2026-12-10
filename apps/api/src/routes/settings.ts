import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { updateSettingsSchema } from '@myplanner/shared';
import type { AppEnv } from '../env';
import { createDb } from '../db';
import { seedReferenceData } from '../db/seed';
import { requireAuth } from '../middleware/auth';
import { getUserSettings, updateUserSettings } from '../repositories/settings.repo';

export function createSettingsRoutes() {
  return new Hono<AppEnv>()
    .use('*', requireAuth)
    .get('/', async (c) => {
      const userId = c.get('userId')!;
      const db = createDb(c.env.DB);
      const userSettings = await getUserSettings(db, userId);
      if (!userSettings) {
        return c.json({ error: 'Settings not found' }, 404);
      }
      return c.json({ settings: userSettings });
    })
    .patch('/', zValidator('json', updateSettingsSchema), async (c) => {
      const userId = c.get('userId')!;
      const db = createDb(c.env.DB);
      const body = c.req.valid('json');
      const updated = await updateUserSettings(db, userId, body);
      if (!updated) {
        return c.json({ error: 'Settings not found' }, 404);
      }
      return c.json({ settings: updated });
    })
    .post('/seed-defaults', async (c) => {
      const db = createDb(c.env.DB);
      const seeded = await seedReferenceData(db);
      return c.json({ ok: true as const, seeded });
    });
}

import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import {
  changePassphraseSchema,
  loginAuthSchema,
  setupAuthSchema,
  type AuthStatusResponse,
} from '@myplanner/shared';
import type { AppEnv } from '../env';
import { createDb } from '../db';
import { seedReferenceData } from '../db/seed';
import {
  hashPassphrase,
  resolveSessionSecret,
  signSessionToken,
  verifyPassphrase,
} from '../lib/crypto';
import {
  clearSessionCookie,
  requireAuth,
  resolveAuthenticatedUser,
  setSessionCookie,
} from '../middleware/auth';
import {
  createPrimaryUserWithSettings,
  getPrimaryUser,
  getUserById,
  toPublicAuthUser,
  updateUserPassphrase,
} from '../repositories/auth.repo';

export function createAuthRoutes() {
  return new Hono<AppEnv>()
    .get('/status', async (c) => {
      const db = createDb(c.env.DB);
      const primaryUser = await getPrimaryUser(db);
      const authedUser = await resolveAuthenticatedUser(c);
      const payload: AuthStatusResponse = {
        initialized: primaryUser !== null,
        authenticated: authedUser !== null,
        cfAccessMode: c.env.CF_ACCESS_ENABLED === 'true',
        user: authedUser ? toPublicAuthUser(authedUser) : null,
      };
      return c.json(payload);
    })
    .post('/setup', zValidator('json', setupAuthSchema), async (c) => {
      const db = createDb(c.env.DB);
      const existing = await getPrimaryUser(db);
      if (existing) {
        return c.json({ error: 'Planner account is already initialized' }, 409);
      }

      const body = c.req.valid('json');
      const { hashHex, saltHex } = await hashPassphrase(body.passphrase);
      const user = await createPrimaryUserWithSettings(db, {
        displayName: body.displayName,
        passphraseHash: hashHex,
        passphraseSalt: saltHex,
      });

      const seeded = await seedReferenceData(db);
      const secret = resolveSessionSecret(c.env);
      const token = await signSessionToken(user.id, secret);
      setSessionCookie(c, token);

      return c.json(
        {
          user: toPublicAuthUser(user),
          seeded,
        },
        201,
      );
    })
    .post('/login', zValidator('json', loginAuthSchema), async (c) => {
      const db = createDb(c.env.DB);
      const { passphrase } = c.req.valid('json');
      let user = await getPrimaryUser(db);

      // Optional env bootstrap when APP_PASSPHRASE is configured and DB has no user yet
      if (!user && c.env.APP_PASSPHRASE && passphrase === c.env.APP_PASSPHRASE) {
        const { hashHex, saltHex } = await hashPassphrase(passphrase);
        user = await createPrimaryUserWithSettings(db, {
          displayName: 'Planner Owner',
          passphraseHash: hashHex,
          passphraseSalt: saltHex,
        });
        await seedReferenceData(db);
      }

      if (!user) {
        return c.json({ error: 'Account not initialized yet. Please complete first-time setup.' }, 401);
      }

      const valid = await verifyPassphrase(passphrase, user.passphraseHash, user.passphraseSalt);
      if (!valid) {
        return c.json({ error: 'Invalid passphrase' }, 401);
      }

      const secret = resolveSessionSecret(c.env);
      const token = await signSessionToken(user.id, secret);
      setSessionCookie(c, token);

      return c.json({
        user: toPublicAuthUser(user),
      });
    })
    .post('/logout', (c) => {
      clearSessionCookie(c);
      return c.json({ ok: true as const });
    })
    .post(
      '/change-passphrase',
      requireAuth,
      zValidator('json', changePassphraseSchema),
      async (c) => {
        const userId = c.get('userId')!;
        const db = createDb(c.env.DB);
        const user = await getUserById(db, userId);
        if (!user) {
          return c.json({ error: 'User not found' }, 404);
        }

        const { currentPassphrase, newPassphrase } = c.req.valid('json');
        const valid = await verifyPassphrase(
          currentPassphrase,
          user.passphraseHash,
          user.passphraseSalt,
        );
        if (!valid) {
          return c.json({ error: 'Current passphrase is incorrect' }, 400);
        }

        const { hashHex, saltHex } = await hashPassphrase(newPassphrase);
        await updateUserPassphrase(db, user.id, {
          passphraseHash: hashHex,
          passphraseSalt: saltHex,
        });

        const secret = resolveSessionSecret(c.env);
        const token = await signSessionToken(user.id, secret);
        setSessionCookie(c, token);

        return c.json({ ok: true as const });
      },
    );
}

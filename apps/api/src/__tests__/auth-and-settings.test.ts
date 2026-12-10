import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { count } from 'drizzle-orm';
import { createApp } from '../app';
import { createDb } from '../db';
import { expenseCategories, holidays } from '../db/schema';
import { createTestD1, type TestDbContext } from './test-db';

function extractSessionCookie(res: Response): string {
  const raw = res.headers.get('set-cookie') ?? '';
  const match = /myplanner_session=([^;]+)/.exec(raw);
  if (!match?.[1]) {
    throw new Error(`Expected session cookie in Set-Cookie header, got: ${raw}`);
  }
  return `myplanner_session=${match[1]}`;
}

describe('Auth, Seeding & Settings API integration', () => {
  let ctx: TestDbContext;

  beforeEach(() => {
    ctx = createTestD1();
  });

  afterEach(() => {
    ctx.close();
  });

  it('completes first-time setup, seeds 2027 MY holidays & categories, and enforces auth', async () => {
    const { app } = createApp();

    // Uninitialized status
    const statusRes = await app.request('/api/auth/status', {}, ctx.env);
    expect(statusRes.status).toBe(200);
    const statusBody = (await statusRes.json()) as {
      initialized: boolean;
      authenticated: boolean;
    };
    expect(statusBody.initialized).toBe(false);
    expect(statusBody.authenticated).toBe(false);

    // Settings blocked without auth
    const unauthSettings = await app.request('/api/settings', {}, ctx.env);
    expect(unauthSettings.status).toBe(401);

    // First-time setup
    const setupRes = await app.request(
      '/api/auth/setup',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: 'Alex Tan',
          passphrase: 'calm-2027-planner',
        }),
      },
      ctx.env,
    );
    expect(setupRes.status).toBe(201);
    const setCookieHeader = setupRes.headers.get('set-cookie') ?? '';
    expect(setCookieHeader).toContain('HttpOnly');
    expect(setCookieHeader).toContain('SameSite=Strict');

    const cookie = extractSessionCookie(setupRes);

    // Verify seeded 2027 Malaysian holidays and default expense categories in D1
    const db = createDb(ctx.d1);
    const [holidayTotal] = await db.select({ value: count() }).from(holidays);
    const [categoryTotal] = await db.select({ value: count() }).from(expenseCategories);
    expect(holidayTotal?.value).toBeGreaterThanOrEqual(20);
    expect(categoryTotal?.value).toBe(10);

    // Duplicate setup blocked with 409
    const duplicateSetup = await app.request(
      '/api/auth/setup',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: 'Intruder',
          passphrase: 'another-passphrase',
        }),
      },
      ctx.env,
    );
    expect(duplicateSetup.status).toBe(409);

    // Authenticated settings fetch & update
    const getSettingsRes = await app.request(
      '/api/settings',
      { headers: { Cookie: cookie } },
      ctx.env,
    );
    expect(getSettingsRes.status).toBe(200);
    const getSettingsJson = (await getSettingsRes.json()) as {
      settings: { displayName: string; timezone: string; currency: string; holidayRegion: string };
    };
    expect(getSettingsJson.settings.displayName).toBe('Alex Tan');
    expect(getSettingsJson.settings.timezone).toBe('Asia/Kuala_Lumpur');
    expect(getSettingsJson.settings.currency).toBe('MYR');

    const patchRes = await app.request(
      '/api/settings',
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({
          displayName: 'Alex T.',
          theme: 'dark',
          holidayRegion: 'kl',
          customAffirmation: 'Steady progress every day.',
        }),
      },
      ctx.env,
    );
    expect(patchRes.status).toBe(200);
    const patched = (await patchRes.json()) as {
      settings: {
        displayName: string;
        theme: string;
        holidayRegion: string;
        customAffirmation: string | null;
      };
    };
    expect(patched.settings.displayName).toBe('Alex T.');
    expect(patched.settings.theme).toBe('dark');
    expect(patched.settings.holidayRegion).toBe('kl');
    expect(patched.settings.customAffirmation).toBe('Steady progress every day.');

    // Idempotent re-seed does not duplicate records
    const reseedRes = await app.request(
      '/api/settings/seed-defaults',
      { method: 'POST', headers: { Cookie: cookie } },
      ctx.env,
    );
    expect(reseedRes.status).toBe(200);
    const [holidayAfter] = await db.select({ value: count() }).from(holidays);
    const [categoryAfter] = await db.select({ value: count() }).from(expenseCategories);
    expect(holidayAfter?.value).toBe(holidayTotal?.value);
    expect(categoryAfter?.value).toBe(10);
  });

  it('supports login, invalid passphrase rejection, logout, and passphrase change', async () => {
    const { app } = createApp();

    const setupRes = await app.request(
      '/api/auth/setup',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: 'Planner Owner',
          passphrase: 'initial-passphrase',
        }),
      },
      ctx.env,
    );
    expect(setupRes.status).toBe(201);

    // Wrong passphrase fails
    const badLogin = await app.request(
      '/api/auth/login',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passphrase: 'wrong-password' }),
      },
      ctx.env,
    );
    expect(badLogin.status).toBe(401);

    // Correct passphrase succeeds
    const goodLogin = await app.request(
      '/api/auth/login',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passphrase: 'initial-passphrase' }),
      },
      ctx.env,
    );
    expect(goodLogin.status).toBe(200);
    const cookie = extractSessionCookie(goodLogin);

    // Change passphrase
    const changeRes = await app.request(
      '/api/auth/change-passphrase',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({
          currentPassphrase: 'initial-passphrase',
          newPassphrase: 'new-strong-passphrase-2027',
        }),
      },
      ctx.env,
    );
    expect(changeRes.status).toBe(200);

    // Old passphrase rejected, new passphrase accepted
    const oldLogin = await app.request(
      '/api/auth/login',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passphrase: 'initial-passphrase' }),
      },
      ctx.env,
    );
    expect(oldLogin.status).toBe(401);

    const newLogin = await app.request(
      '/api/auth/login',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passphrase: 'new-strong-passphrase-2027' }),
      },
      ctx.env,
    );
    expect(newLogin.status).toBe(200);
  });

  it('supports optional Cloudflare Access header authentication when enabled', async () => {
    const cfCtx = createTestD1({
      CF_ACCESS_ENABLED: 'true',
      CF_ACCESS_ALLOWED_EMAIL: 'owner@example.com',
    });

    try {
      const { app } = createApp();
      await app.request(
        '/api/auth/setup',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            displayName: 'Owner',
            passphrase: 'backup-passphrase-2027',
          }),
        },
        cfCtx.env,
      );

      // Allowed CF Access header grants access without cookie
      const okRes = await app.request(
        '/api/settings',
        {
          headers: { 'Cf-Access-Authenticated-User-Email': 'OWNER@example.com' },
        },
        cfCtx.env,
      );
      expect(okRes.status).toBe(200);

      // Unknown CF Access email rejected
      const badRes = await app.request(
        '/api/settings',
        {
          headers: { 'Cf-Access-Authenticated-User-Email': 'stranger@example.com' },
        },
        cfCtx.env,
      );
      expect(badRes.status).toBe(401);
    } finally {
      cfCtx.close();
    }
  });
});

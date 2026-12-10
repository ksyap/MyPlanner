import type { Context, MiddlewareHandler } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import type { AppEnv } from '../env';
import { createDb } from '../db';
import {
  resolveSessionSecret,
  SESSION_TTL_SECONDS,
  verifySessionToken,
} from '../lib/crypto';
import { getPrimaryUser, getUserById, type UserRow } from '../repositories/auth.repo';

export const SESSION_COOKIE_NAME = 'myplanner_session';

function shouldUseSecureCookie(c: Context<AppEnv>): boolean {
  const url = new URL(c.req.url);
  if (url.protocol === 'https:') return true;
  if (c.env?.APP_ENV && c.env.APP_ENV !== 'development' && c.env.APP_ENV !== 'test') {
    return true;
  }
  return false;
}

export function setSessionCookie(c: Context<AppEnv>, token: string): void {
  setCookie(c, SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: shouldUseSecureCookie(c),
    sameSite: 'Strict',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearSessionCookie(c: Context<AppEnv>): void {
  deleteCookie(c, SESSION_COOKIE_NAME, {
    path: '/',
    httpOnly: true,
    secure: shouldUseSecureCookie(c),
    sameSite: 'Strict',
  });
}

function extractBearerToken(c: Context<AppEnv>): string | null {
  const header = c.req.header('Authorization');
  if (!header) return null;
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match?.[1]?.trim() || null;
}

export async function resolveAuthenticatedUser(c: Context<AppEnv>): Promise<UserRow | null> {
  if (!c.env?.DB) return null;
  const db = createDb(c.env.DB);

  // 1. Optional Cloudflare Zero Trust Access header mode
  if (c.env.CF_ACCESS_ENABLED === 'true') {
    const cfEmail = c.req.header('Cf-Access-Authenticated-User-Email')?.trim().toLowerCase();
    const allowedEmail = c.env.CF_ACCESS_ALLOWED_EMAIL?.trim().toLowerCase();
    if (cfEmail && allowedEmail && cfEmail === allowedEmail) {
      return getPrimaryUser(db);
    }
  }

  // 2. Signed HttpOnly session cookie or Authorization Bearer token
  const token = getCookie(c, SESSION_COOKIE_NAME) ?? extractBearerToken(c);
  if (!token) return null;

  const secret = resolveSessionSecret(c.env);
  const payload = await verifySessionToken(token, secret);
  if (!payload) return null;

  return getUserById(db, payload.sub);
}

export const requireAuth: MiddlewareHandler<AppEnv> = async (c, next) => {
  const user = await resolveAuthenticatedUser(c);
  if (!user) {
    return c.json({ error: 'Authentication required' }, 401);
  }
  c.set('userId', user.id);
  await next();
};

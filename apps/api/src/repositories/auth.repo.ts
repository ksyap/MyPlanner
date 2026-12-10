import { eq } from 'drizzle-orm';
import {
  DEFAULT_CURRENCY,
  DEFAULT_DASHBOARD_LAYOUT,
  DEFAULT_TIMEZONE,
  nowUTCISO,
  type AuthUser,
} from '@myplanner/shared';
import type { AppDb } from '../db';
import { settings, users } from '../db/schema';

export type UserRow = typeof users.$inferSelect;

export function toPublicAuthUser(row: UserRow): AuthUser {
  return {
    id: row.id,
    displayName: row.displayName,
    createdAt: row.createdAt,
  };
}

export async function getPrimaryUser(db: AppDb): Promise<UserRow | null> {
  const rows = await db.select().from(users).limit(1);
  return rows[0] ?? null;
}

export async function getUserById(db: AppDb, userId: string): Promise<UserRow | null> {
  const rows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return rows[0] ?? null;
}

export async function createPrimaryUserWithSettings(
  db: AppDb,
  params: {
    displayName: string;
    passphraseHash: string;
    passphraseSalt: string;
  },
): Promise<UserRow> {
  const now = nowUTCISO();
  const userId = crypto.randomUUID();
  const settingsId = crypto.randomUUID();

  const newUser: typeof users.$inferInsert = {
    id: userId,
    displayName: params.displayName,
    passphraseHash: params.passphraseHash,
    passphraseSalt: params.passphraseSalt,
    createdAt: now,
    updatedAt: now,
  };

  const newSettings: typeof settings.$inferInsert = {
    id: settingsId,
    userId,
    timezone: DEFAULT_TIMEZONE,
    currency: DEFAULT_CURRENCY,
    theme: 'system',
    holidayRegion: 'all',
    customAffirmation: null,
    dashboardLayoutJson: JSON.stringify(DEFAULT_DASHBOARD_LAYOUT),
    createdAt: now,
    updatedAt: now,
  };

  await db.insert(users).values(newUser);
  await db.insert(settings).values(newSettings);

  return newUser as UserRow;
}

export async function updateUserPassphrase(
  db: AppDb,
  userId: string,
  params: { passphraseHash: string; passphraseSalt: string },
): Promise<void> {
  await db
    .update(users)
    .set({
      passphraseHash: params.passphraseHash,
      passphraseSalt: params.passphraseSalt,
      updatedAt: nowUTCISO(),
    })
    .where(eq(users.id, userId));
}

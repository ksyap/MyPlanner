import { eq } from 'drizzle-orm';
import {
  DEFAULT_CURRENCY,
  DEFAULT_DASHBOARD_LAYOUT,
  DEFAULT_TIMEZONE,
  dashboardWidgetConfigSchema,
  holidayRegionPrefSchema,
  normalizeDashboardLayout,
  nowUTCISO,
  themePreferenceSchema,
  type UpdateSettingsInput,
  type UserSettings,
} from '@myplanner/shared';
import type { AppDb } from '../db';
import { settings, users } from '../db/schema';

function parseDashboardLayout(raw: string) {
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const validated = parsed
        .map((item) => dashboardWidgetConfigSchema.safeParse(item))
        .filter((r) => r.success)
        .map((r) => r.data);
      if (validated.length > 0) {
        return normalizeDashboardLayout(validated);
      }
    }
  } catch {
    // Fall back to default layout
  }
  return normalizeDashboardLayout(null);
}

export async function getUserSettings(db: AppDb, userId: string): Promise<UserSettings | null> {
  const userRows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  const user = userRows[0];
  if (!user) return null;

  const settingsRows = await db
    .select()
    .from(settings)
    .where(eq(settings.userId, userId))
    .limit(1);

  let row = settingsRows[0];
  if (!row) {
    const now = nowUTCISO();
    const created: typeof settings.$inferInsert = {
      id: crypto.randomUUID(),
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
    await db.insert(settings).values(created);
    row = {
      ...created,
      timezone: DEFAULT_TIMEZONE,
      currency: DEFAULT_CURRENCY,
      theme: 'system',
      holidayRegion: 'all',
      customAffirmation: null,
    };
  }

  const themeParsed = themePreferenceSchema.safeParse(row.theme);
  const regionParsed = holidayRegionPrefSchema.safeParse(row.holidayRegion);

  return {
    id: row.id,
    userId: row.userId,
    displayName: user.displayName,
    timezone: row.timezone,
    currency: 'MYR',
    theme: themeParsed.success ? themeParsed.data : 'system',
    holidayRegion: regionParsed.success ? regionParsed.data : 'all',
    customAffirmation: row.customAffirmation ?? null,
    dashboardLayout: parseDashboardLayout(row.dashboardLayoutJson),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function updateUserSettings(
  db: AppDb,
  userId: string,
  input: UpdateSettingsInput,
): Promise<UserSettings | null> {
  const existing = await getUserSettings(db, userId);
  if (!existing) return null;

  const now = nowUTCISO();

  if (input.displayName !== undefined) {
    await db
      .update(users)
      .set({ displayName: input.displayName, updatedAt: now })
      .where(eq(users.id, userId));
  }

  const settingsPatch: Partial<typeof settings.$inferInsert> = {
    updatedAt: now,
  };

  if (input.timezone !== undefined) settingsPatch.timezone = input.timezone;
  if (input.theme !== undefined) settingsPatch.theme = input.theme;
  if (input.holidayRegion !== undefined) settingsPatch.holidayRegion = input.holidayRegion;
  if (input.customAffirmation !== undefined) {
    settingsPatch.customAffirmation = input.customAffirmation || null;
  }
  if (input.dashboardLayout !== undefined) {
    settingsPatch.dashboardLayoutJson = JSON.stringify(
      normalizeDashboardLayout(input.dashboardLayout),
    );
  }

  await db.update(settings).set(settingsPatch).where(eq(settings.userId, userId));

  return getUserSettings(db, userId);
}

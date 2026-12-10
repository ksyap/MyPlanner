import { z } from 'zod';
import { dashboardWidgetConfigSchema, themePreferenceSchema } from './common';

export const holidayRegionPrefSchema = z.enum(['all', 'kl', 'selangor']);
export type HolidayRegionPref = z.infer<typeof holidayRegionPrefSchema>;

export const userSettingsSchema = z.object({
  id: z.string(),
  userId: z.string(),
  displayName: z.string(),
  timezone: z.string(),
  currency: z.literal('MYR'),
  theme: themePreferenceSchema,
  holidayRegion: holidayRegionPrefSchema,
  customAffirmation: z.string().nullable(),
  dashboardLayout: z.array(dashboardWidgetConfigSchema),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const updateSettingsSchema = z.object({
  displayName: z.string().trim().min(1).max(60).optional(),
  timezone: z.string().trim().min(3).max(64).optional(),
  theme: themePreferenceSchema.optional(),
  holidayRegion: holidayRegionPrefSchema.optional(),
  customAffirmation: z.string().trim().max(240).nullable().optional(),
  dashboardLayout: z.array(dashboardWidgetConfigSchema).min(1).max(10).optional(),
});

export type UserSettings = z.infer<typeof userSettingsSchema>;
export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;

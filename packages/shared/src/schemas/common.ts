import { z } from 'zod';
import { DASHBOARD_WIDGET_IDS } from '../constants/defaults';
import { isValidISODate } from '../dates/my-time';

export const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected date in YYYY-MM-DD format')
  .refine(isValidISODate, 'Invalid calendar date');

export const isoMonthSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Expected month in YYYY-MM format');

export const timeHHmmSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Expected time in HH:mm 24-hour format');

export const themePreferenceSchema = z.enum(['system', 'light', 'dark']);
export type ThemePreference = z.infer<typeof themePreferenceSchema>;

export const dashboardWidgetIdSchema = z.enum(DASHBOARD_WIDGET_IDS);

export const dashboardWidgetConfigSchema = z.object({
  id: dashboardWidgetIdSchema,
  visible: z.boolean(),
  order: z.number().int().min(0).max(20),
});

export const healthResponseSchema = z.object({
  status: z.literal('ok'),
  service: z.string(),
  version: z.string(),
  timezone: z.string(),
  todayMYT: isoDateSchema,
  timestampUTC: z.string(),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;

import { z } from 'zod';
import { isoDateSchema, timeHHmmSchema } from './common';

export const recurrenceRuleSchema = z.enum(['none', 'daily', 'weekly', 'monthly', 'yearly']);
export type RecurrenceRule = z.infer<typeof recurrenceRuleSchema>;

export interface EventCategoryPreset {
  name: string;
  color: string;
}

export const EVENT_CATEGORY_PRESETS: readonly EventCategoryPreset[] = [
  { name: 'Personal', color: '#2E5E4E' },
  { name: 'Work', color: '#3E6B89' },
  { name: 'Family', color: '#B85D5B' },
  { name: 'Health', color: '#4B866B' },
  { name: 'Financial', color: '#C27D38' },
  { name: 'Learning', color: '#6E5A7E' },
  { name: 'Travel', color: '#9B7646' },
];

export const REMINDER_OFFSET_OPTIONS = [
  { label: 'No reminder', value: null },
  { label: 'At time of event', value: 0 },
  { label: '10 minutes before', value: 10 },
  { label: '30 minutes before', value: 30 },
  { label: '1 hour before', value: 60 },
  { label: '1 day before', value: 1440 },
] as const;

export const calendarEventSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  category: z.string(),
  color: z.string(),
  startDate: isoDateSchema,
  endDate: isoDateSchema,
  startTime: timeHHmmSchema.nullable(),
  endTime: timeHHmmSchema.nullable(),
  allDay: z.boolean(),
  recurrence: recurrenceRuleSchema,
  recurrenceUntil: isoDateSchema.nullable(),
  reminderMinutes: z.number().int().min(0).max(40320).nullable(),
  location: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const eventOccurrenceSchema = z.object({
  occurrenceId: z.string(),
  eventId: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  category: z.string(),
  color: z.string(),
  startDate: isoDateSchema,
  endDate: isoDateSchema,
  startTime: timeHHmmSchema.nullable(),
  endTime: timeHHmmSchema.nullable(),
  allDay: z.boolean(),
  recurrence: recurrenceRuleSchema,
  location: z.string().nullable(),
  reminderMinutes: z.number().int().nullable(),
});

export const createEventSchema = z
  .object({
    title: z.string().trim().min(1, 'Event title is required').max(160),
    description: z.string().trim().max(3000).nullable().optional(),
    category: z.string().trim().min(1).max(40).optional().default('Personal'),
    color: z
      .string()
      .regex(/^#[0-9A-Fa-f]{6}$/, 'Color must be a 6-digit hex code')
      .optional()
      .default('#2E5E4E'),
    startDate: isoDateSchema,
    endDate: isoDateSchema.optional(),
    startTime: timeHHmmSchema.nullable().optional(),
    endTime: timeHHmmSchema.nullable().optional(),
    allDay: z.boolean().optional().default(true),
    recurrence: recurrenceRuleSchema.optional().default('none'),
    recurrenceUntil: isoDateSchema.nullable().optional(),
    reminderMinutes: z.number().int().min(0).max(40320).nullable().optional(),
    location: z.string().trim().max(200).nullable().optional(),
  })
  .refine(
    (data) => {
      const end = data.endDate ?? data.startDate;
      return end >= data.startDate;
    },
    { message: 'End date cannot be before start date', path: ['endDate'] },
  )
  .refine(
    (data) => {
      if (!data.allDay && data.startTime && data.endTime) {
        const sameDay = (data.endDate ?? data.startDate) === data.startDate;
        if (sameDay) return data.endTime > data.startTime;
      }
      return true;
    },
    { message: 'End time must be after start time', path: ['endTime'] },
  );

export const updateEventSchema = z.object({
  title: z.string().trim().min(1, 'Event title is required').max(160).optional(),
  description: z.string().trim().max(3000).nullable().optional(),
  category: z.string().trim().min(1).max(40).optional(),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Color must be a 6-digit hex code')
    .optional(),
  startDate: isoDateSchema.optional(),
  endDate: isoDateSchema.optional(),
  startTime: timeHHmmSchema.nullable().optional(),
  endTime: timeHHmmSchema.nullable().optional(),
  allDay: z.boolean().optional(),
  recurrence: recurrenceRuleSchema.optional(),
  recurrenceUntil: isoDateSchema.nullable().optional(),
  reminderMinutes: z.number().int().min(0).max(40320).nullable().optional(),
  location: z.string().trim().max(200).nullable().optional(),
});

export const listEventsQuerySchema = z.object({
  from: isoDateSchema,
  to: isoDateSchema,
});

export type CalendarEvent = z.infer<typeof calendarEventSchema>;
export type EventOccurrence = z.infer<typeof eventOccurrenceSchema>;
export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;

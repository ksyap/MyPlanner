import { z } from 'zod';
import { isoDateSchema } from './common';

export const MOOD_LEVELS = [
  { value: 1, label: 'Low', color: '#B85D5B' },
  { value: 2, label: 'Strained', color: '#C27D38' },
  { value: 3, label: 'Steady', color: '#8A847A' },
  { value: 4, label: 'Good', color: '#4B866B' },
  { value: 5, label: 'Radiant', color: '#2E5E4E' },
] as const;

export const journalEntrySchema = z.object({
  id: z.string(),
  date: isoDateSchema,
  title: z.string(),
  contentMarkdown: z.string(),
  mood: z.number().int().min(1).max(5).nullable(),
  gratitude: z.array(z.string()),
  reflection: z.string(),
  memorableMoments: z.string(),
  lessonsLearned: z.string(),
  tags: z.array(z.string()),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const upsertJournalEntrySchema = z.object({
  title: z.string().trim().max(180).optional().default(''),
  contentMarkdown: z.string().max(25000).optional().default(''),
  mood: z.number().int().min(1).max(5).nullable().optional(),
  gratitude: z.array(z.string().trim().min(1).max(240)).max(10).optional().default([]),
  reflection: z.string().max(5000).optional().default(''),
  memorableMoments: z.string().max(5000).optional().default(''),
  lessonsLearned: z.string().max(5000).optional().default(''),
  tags: z.array(z.string().trim().min(1).max(32)).max(15).optional().default([]),
});

export const listJournalQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  mood: z.coerce.number().int().min(1).max(5).optional(),
  from: isoDateSchema.optional(),
  to: isoDateSchema.optional(),
});

export type JournalEntry = z.infer<typeof journalEntrySchema>;
export type UpsertJournalEntryInput = z.infer<typeof upsertJournalEntrySchema>;
export type ListJournalQuery = z.infer<typeof listJournalQuerySchema>;

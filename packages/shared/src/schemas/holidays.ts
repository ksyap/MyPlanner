import { z } from 'zod';
import { isoDateSchema } from './common';

export const holidayRegionSchema = z.enum(['national', 'kl', 'selangor', 'custom']);

export const holidaySchema = z.object({
  id: z.string(),
  date: isoDateSchema,
  name: z.string(),
  region: holidayRegionSchema,
  isReplacement: z.boolean(),
  isObserved: z.boolean(),
  notes: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const createHolidaySchema = z.object({
  date: isoDateSchema,
  name: z.string().trim().min(1, 'Holiday name is required').max(140),
  region: holidayRegionSchema.optional().default('custom'),
  isReplacement: z.boolean().optional().default(false),
  isObserved: z.boolean().optional().default(true),
  notes: z.string().trim().max(500).nullable().optional(),
});

export const updateHolidaySchema = z.object({
  date: isoDateSchema.optional(),
  name: z.string().trim().min(1, 'Holiday name is required').max(140).optional(),
  region: holidayRegionSchema.optional(),
  isReplacement: z.boolean().optional(),
  isObserved: z.boolean().optional(),
  notes: z.string().trim().max(500).nullable().optional(),
});

export const listHolidaysQuerySchema = z.object({
  year: z.coerce.number().int().min(2020).max(2050).optional(),
  region: z.enum(['all', 'national', 'kl', 'selangor', 'custom']).optional().default('all'),
  onlyObserved: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
});

export type Holiday = z.infer<typeof holidaySchema>;
export type CreateHolidayInput = z.infer<typeof createHolidaySchema>;
export type UpdateHolidayInput = z.infer<typeof updateHolidaySchema>;

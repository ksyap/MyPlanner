import { z } from 'zod';

export const passphraseSchema = z
  .string()
  .min(8, 'Passphrase must be at least 8 characters')
  .max(128, 'Passphrase must be at most 128 characters');

export const setupAuthSchema = z.object({
  displayName: z.string().trim().min(1, 'Name is required').max(60),
  passphrase: passphraseSchema,
});

export const loginAuthSchema = z.object({
  passphrase: z.string().min(1, 'Passphrase is required').max(128),
});

export const changePassphraseSchema = z.object({
  currentPassphrase: z.string().min(1, 'Current passphrase is required').max(128),
  newPassphrase: passphraseSchema,
});

export const authUserSchema = z.object({
  id: z.string(),
  displayName: z.string(),
  createdAt: z.string(),
});

export const authStatusResponseSchema = z.object({
  initialized: z.boolean(),
  authenticated: z.boolean(),
  cfAccessMode: z.boolean(),
  user: authUserSchema.nullable(),
});

export type SetupAuthInput = z.infer<typeof setupAuthSchema>;
export type LoginAuthInput = z.infer<typeof loginAuthSchema>;
export type ChangePassphraseInput = z.infer<typeof changePassphraseSchema>;
export type AuthUser = z.infer<typeof authUserSchema>;
export type AuthStatusResponse = z.infer<typeof authStatusResponseSchema>;

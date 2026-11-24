import { z } from 'zod';

const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .pipe(z.email({ error: 'Enter a valid email address' }));

const newPassword = z
  .string()
  .min(10, { error: 'Use at least 10 characters' })
  .refine((value) => Buffer.byteLength(value) <= 72, { error: 'Use at most 72 bytes' });

export const registerSchema = z.object({ email, password: newPassword }).strict();

export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z
  .object({ email, password: z.string().min(1).max(200) })
  .strict();

export type LoginInput = z.infer<typeof loginSchema>;

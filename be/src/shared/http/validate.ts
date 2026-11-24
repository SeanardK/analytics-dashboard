import type { ZodType } from 'zod';
import { HttpError } from './errors.js';

export function parseWith<T>(schema: ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  throw new HttpError(
    'VALIDATION',
    'Some fields are invalid',
    result.error.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    })),
  );
}

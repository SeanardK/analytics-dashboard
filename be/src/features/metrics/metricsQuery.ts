import { z } from 'zod';

export const MAX_SPAN_DAYS = 366;

const isoDate = z.iso.datetime({ offset: true }).transform((value) => new Date(value));

export const baseQuerySchema = z.object({
  from: isoDate,
  to: isoDate,
  type: z.string().regex(/^[a-z][a-z0-9_]{0,63}$/, { error: 'Use lowercase letters, digits, underscore' }),
  agg: z.enum(['count', 'sum']).default('count'),
});

export function checkRange(query: { from: Date; to: Date }, ctx: z.RefinementCtx): void {
  if (!(query.from instanceof Date) || !(query.to instanceof Date)) return;
  const span = query.to.getTime() - query.from.getTime();
  if (span <= 0) {
    ctx.addIssue({ code: 'custom', path: ['to'], message: 'Must be after from' });
  } else if (span > MAX_SPAN_DAYS * 86_400_000) {
    ctx.addIssue({ code: 'custom', path: ['to'], message: `Range is at most ${MAX_SPAN_DAYS} days` });
  }
}

export const totalQuerySchema = baseQuerySchema.strict().superRefine(checkRange);

export type TotalQuery = z.output<typeof totalQuerySchema>;

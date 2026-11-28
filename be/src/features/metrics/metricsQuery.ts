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

export const INTERVALS = ['hour', 'day', 'week', 'month'] as const;
export type Interval = (typeof INTERVALS)[number];

const HOUR_MAX_SPAN_DAYS = 7;

export const seriesQuerySchema = baseQuerySchema
  .extend({ interval: z.enum(INTERVALS) })
  .strict()
  .superRefine((query, ctx) => {
    checkRange(query, ctx);
    if (!(query.from instanceof Date) || !(query.to instanceof Date)) return;
    const span = query.to.getTime() - query.from.getTime();
    if (query.interval === 'hour' && span > HOUR_MAX_SPAN_DAYS * 86_400_000) {
      ctx.addIssue({
        code: 'custom',
        path: ['interval'],
        message: `Hourly data covers at most ${HOUR_MAX_SPAN_DAYS} days`,
      });
    }
  });

export type SeriesQuery = z.output<typeof seriesQuerySchema>;

export const breakdownQuerySchema = baseQuerySchema
  .extend({
    dimension: z.string().regex(/^[a-z][a-z0-9_]{0,31}$/, { error: 'Use lowercase letters, digits, underscore' }),
    limit: z.coerce.number().int().min(1).max(25).default(10),
  })
  .strict()
  .superRefine(checkRange);

export type BreakdownQuery = z.output<typeof breakdownQuerySchema>;

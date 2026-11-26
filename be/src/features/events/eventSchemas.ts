import { z } from 'zod';
import { parseWith } from '../../shared/http/validate.js';

export const MAX_BATCH = 500;
const FUTURE_SKEW_MS = 5 * 60_000;
const MAX_AGE_MS = 400 * 86_400_000;

const dimensionKey = z.string().regex(/^[a-z][a-z0-9_]{0,31}$/, { error: 'Use lowercase letters, digits, underscore' });

export const eventSchema = z
  .object({
    type: z.string().regex(/^[a-z][a-z0-9_]{0,63}$/, { error: 'Use lowercase letters, digits, underscore' }),
    value: z.number().finite().min(-1e12).max(1e12).default(1),
    dimensions: z
      .record(dimensionKey, z.string().min(1).max(64))
      .refine((value) => Object.keys(value).length <= 10, { error: 'Use at most 10 dimensions' })
      .default({}),
    occurredAt: z.iso.datetime({ offset: true }).optional(),
  })
  .strict()
  .transform((event, ctx) => {
    const occurredAt = event.occurredAt ? new Date(event.occurredAt) : new Date();
    const now = Date.now();
    if (occurredAt.getTime() > now + FUTURE_SKEW_MS) {
      ctx.addIssue({ code: 'custom', path: ['occurredAt'], message: 'Cannot be in the future' });
    }
    if (occurredAt.getTime() < now - MAX_AGE_MS) {
      ctx.addIssue({ code: 'custom', path: ['occurredAt'], message: 'Cannot be older than 400 days' });
    }
    return { type: event.type, value: event.value, dimensions: event.dimensions, occurredAt };
  });

export type EventInput = z.output<typeof eventSchema>;

export const batchSchema = z
  .object({ events: z.array(eventSchema).min(1).max(MAX_BATCH) })
  .strict();

export function parseIngestBody(body: unknown): EventInput[] {
  const isBatch = typeof body === 'object' && body !== null && 'events' in body;
  return isBatch ? parseWith(batchSchema, body).events : [parseWith(eventSchema, body)];
}

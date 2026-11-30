import { z } from 'zod';

export const MAX_WIDGETS = 20;
export const MAX_DASHBOARDS = 10;

const widgetBase = z.object({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,40}$/, { error: 'Use letters, digits, dash, underscore' }),
  title: z.string().trim().min(1).max(80),
  type: z.string().regex(/^[a-z][a-z0-9_]{0,63}$/, { error: 'Use lowercase letters, digits, underscore' }),
  agg: z.enum(['count', 'sum']).default('count'),
  layout: z
    .object({
      x: z.number().int().min(0).max(11),
      y: z.number().int().min(0).max(1000),
      w: z.number().int().min(1).max(12),
      h: z.number().int().min(1).max(12),
    })
    .strict(),
});

const dimension = z.string().regex(/^[a-z][a-z0-9_]{0,31}$/, { error: 'Use lowercase letters, digits, underscore' });

const countWidget = widgetBase.extend({ kind: z.literal('count') }).strict();
const seriesWidget = widgetBase
  .extend({ kind: z.literal('series'), interval: z.enum(['hour', 'day', 'week', 'month']) })
  .strict();
const breakdownWidget = widgetBase.extend({ kind: z.literal('breakdown'), dimension }).strict();

export const widgetSchema = z.discriminatedUnion('kind', [countWidget, seriesWidget, breakdownWidget]);

export type Widget = z.output<typeof widgetSchema>;

export const dashboardInputSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    widgets: z.array(widgetSchema).max(MAX_WIDGETS),
  })
  .strict()
  .superRefine((input, ctx) => {
    const seen = new Set<string>();
    input.widgets.forEach((widget, index) => {
      if (seen.has(widget.id)) {
        ctx.addIssue({ code: 'custom', path: ['widgets', index, 'id'], message: 'Widget ids must be unique' });
      }
      seen.add(widget.id);
    });
  });

export type DashboardInput = z.output<typeof dashboardInputSchema>;

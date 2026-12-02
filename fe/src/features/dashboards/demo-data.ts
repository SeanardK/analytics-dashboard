import type { Widget } from '@/features/dashboards/types';

export const DEMO_WIDGETS: Widget[] = [
  { id: 'views', kind: 'count', title: 'Page views (demo)', type: 'page_view', agg: 'count', layout: { x: 0, y: 0, w: 4, h: 2 } },
  { id: 'signups', kind: 'count', title: 'Signups (demo)', type: 'signup', agg: 'count', layout: { x: 4, y: 0, w: 4, h: 2 } },
  { id: 'revenue', kind: 'count', title: 'Revenue (demo)', type: 'purchase', agg: 'sum', layout: { x: 8, y: 0, w: 4, h: 2 } },
  { id: 'trend', kind: 'series', title: 'Page views over time (demo)', type: 'page_view', agg: 'count', interval: 'day', layout: { x: 0, y: 2, w: 8, h: 4 } },
  { id: 'country', kind: 'breakdown', title: 'Page views by country (demo)', type: 'page_view', agg: 'count', dimension: 'country', layout: { x: 8, y: 2, w: 4, h: 4 } },
];

export function demoSeries(days: number, start = new Date(2026, 10, 3)) {
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index);
    const weekend = date.getDay() === 0 || date.getDay() === 6;
    return { t: date.toISOString(), value: Math.round((weekend ? 260 : 380) + index * 4 + ((index * 37) % 50)) };
  });
}

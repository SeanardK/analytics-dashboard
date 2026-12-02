import type { Aggregation } from '@/features/dashboards/types';

const WHOLE = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const DECIMAL = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function formatMetricValue(value: number, agg: Aggregation): string {
  return agg === 'count' ? WHOLE.format(value) : DECIMAL.format(value);
}

export type Delta =
  | { kind: 'none'; label: string }
  | { kind: 'flat'; label: string }
  | { kind: 'up' | 'down'; label: string };

export function computeDelta(value: number, previous: number): Delta {
  if (previous === 0 && value === 0) return { kind: 'flat', label: 'No change' };
  if (previous === 0) return { kind: 'none', label: 'No data in the previous period' };
  const percent = ((value - previous) / Math.abs(previous)) * 100;
  const rounded = Math.round(Math.abs(percent) * 10) / 10;
  if (rounded === 0) return { kind: 'flat', label: 'No change' };
  return { kind: percent > 0 ? 'up' : 'down', label: `${rounded.toFixed(1)}%` };
}

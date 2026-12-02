import type { Interval } from '@/features/dashboards/types';

const DAY = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
const DAY_TIME = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
const HOUR = new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
const MONTH = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric' });

export function formatTick(iso: string, interval: Interval): string {
  const date = new Date(iso);
  if (interval === 'hour') return HOUR.format(date);
  if (interval === 'month') return MONTH.format(date);
  return DAY.format(date);
}

export function formatBucket(iso: string, interval: Interval): string {
  const date = new Date(iso);
  if (interval === 'hour') return DAY_TIME.format(date);
  if (interval === 'month') return MONTH.format(date);
  if (interval === 'week') return `Week of ${DAY.format(date)}`;
  return DAY.format(date);
}

const COMPACT = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });

export function formatAxisValue(value: number): string {
  return COMPACT.format(value);
}

import type { Interval } from '@/features/dashboards/types';
import { formatBucket } from '@/features/dashboards/utils/format-time';

export type SeriesPoint = { t: string; value: number };

export const HOURLY_MAX_DAYS = 7;

export function effectiveInterval(interval: Interval, spanInDays: number): Interval {
  return interval === 'hour' && spanInDays > HOURLY_MAX_DAYS ? 'day' : interval;
}

export function isEmptySeries(points: SeriesPoint[]): boolean {
  return points.every((point) => point.value === 0);
}

const SERIES_COLORS = ['var(--series-1)', 'var(--series-2)', 'var(--series-3)', 'var(--series-4)'] as const;

export function seriesColor(index: number): string {
  return SERIES_COLORS[index % SERIES_COLORS.length] ?? SERIES_COLORS[0];
}

export function summarizeSeries(points: SeriesPoint[], interval: Interval, formatValue: (value: number) => string): string {
  const first = points[0];
  const last = points[points.length - 1];
  if (!first || !last) return 'No data points.';
  const peak = points.reduce((best, point) => (point.value > best.value ? point : best), first);
  const total = points.reduce((sum, point) => sum + point.value, 0);
  return `${points.length} points from ${formatBucket(first.t, interval)} to ${formatBucket(last.t, interval)}. Total ${formatValue(total)}. Highest ${formatValue(peak.value)} on ${formatBucket(peak.t, interval)}.`;
}

export function bucketAt(points: SeriesPoint[], time: number | null): string | null {
  if (time === null) return null;
  let found: string | null = null;
  for (const point of points) {
    if (new Date(point.t).getTime() <= time) found = point.t;
    else break;
  }
  return found;
}

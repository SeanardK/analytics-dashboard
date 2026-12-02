import { formatBucket, formatTick } from '@/features/dashboards/utils/format-time';
import { bucketAt, effectiveInterval, isEmptySeries, seriesColor, summarizeSeries } from '@/features/dashboards/utils/series';
import { seriesColorIndexes } from '@/features/dashboards/utils/series-order';
import type { Widget } from '@/features/dashboards/types';

describe('effectiveInterval', () => {
  it('falls back from hour to day past seven days only', () => {
    expect(effectiveInterval('hour', 7)).toBe('hour');
    expect(effectiveInterval('hour', 8)).toBe('day');
    expect(effectiveInterval('week', 90)).toBe('week');
  });
});

describe('isEmptySeries', () => {
  it('is true when every bucket is zero', () => {
    expect(isEmptySeries([{ t: 'a', value: 0 }, { t: 'b', value: 0 }])).toBe(true);
    expect(isEmptySeries([{ t: 'a', value: 0 }, { t: 'b', value: 1 }])).toBe(false);
  });
});

describe('seriesColor', () => {
  it('cycles through the four series tokens', () => {
    expect(seriesColor(0)).toBe('var(--series-1)');
    expect(seriesColor(4)).toBe('var(--series-1)');
    expect(seriesColor(5)).toBe('var(--series-2)');
  });
});

describe('time formatting', () => {
  it('shapes ticks and labels by interval', () => {
    const iso = new Date(2026, 10, 22, 14, 0).toISOString();
    expect(formatTick(iso, 'day')).toBe('Nov 22');
    expect(formatTick(iso, 'hour')).toBe('14:00');
    expect(formatTick(iso, 'month')).toBe('Nov 2026');
    expect(formatBucket(iso, 'week')).toBe('Week of Nov 22');
    expect(formatBucket(iso, 'hour')).toBe('Nov 22, 14:00');
  });
});

describe('summarizeSeries', () => {
  it('states the span, the total, and the peak', () => {
    const points = [
      { t: new Date(2026, 10, 1).toISOString(), value: 5 },
      { t: new Date(2026, 10, 2).toISOString(), value: 9 },
      { t: new Date(2026, 10, 3).toISOString(), value: 1 },
    ];
    expect(summarizeSeries(points, 'day', String)).toBe('3 points from Nov 1 to Nov 3. Total 15. Highest 9 on Nov 2.');
  });

  it('handles an empty list', () => {
    expect(summarizeSeries([], 'day', String)).toBe('No data points.');
  });
});

describe('seriesColorIndexes', () => {
  it('numbers only series widgets in reading order', () => {
    const make = (id: string, kind: 'count' | 'series', x: number, y: number): Widget =>
      kind === 'series'
        ? { id, kind, title: id, type: 't', agg: 'count', interval: 'day', layout: { x, y, w: 4, h: 2 } }
        : { id, kind, title: id, type: 't', agg: 'count', layout: { x, y, w: 4, h: 2 } };
    const indexes = seriesColorIndexes([make('s2', 'series', 0, 4), make('c', 'count', 0, 0), make('s1', 'series', 0, 2)]);
    expect([...indexes]).toEqual([['s1', 0], ['s2', 1]]);
  });
});

describe('bucketAt', () => {
  const points = [new Date(2026, 10, 2), new Date(2026, 10, 9), new Date(2026, 10, 16)].map((date) => ({ t: date.toISOString(), value: 1 }));

  it('picks the bucket that contains the time', () => {
    expect(bucketAt(points, new Date(2026, 10, 12).getTime())).toBe(points[1]?.t);
    expect(bucketAt(points, new Date(2026, 10, 20).getTime())).toBe(points[2]?.t);
  });

  it('is empty before the first bucket and without a time', () => {
    expect(bucketAt(points, new Date(2026, 10, 1).getTime())).toBeNull();
    expect(bucketAt(points, null)).toBeNull();
  });
});

import { presetRange, spanDays } from '@/features/dashboards/utils/date-range';
import { computeDelta, formatMetricValue } from '@/features/dashboards/utils/format-metric';
import { widgetSizeClasses } from '@/features/dashboards/utils/grid-classes';
import { packLayout } from '@/features/dashboards/utils/layout';
import { sortWidgets } from '@/features/dashboards/utils/sort-widgets';
import type { Widget } from '@/features/dashboards/types';

describe('presetRange', () => {
  it('ends at the start of tomorrow and spans the preset', () => {
    const range = presetRange('7d', new Date(2026, 11, 2, 15, 30));
    expect(new Date(range.to)).toEqual(new Date(2026, 11, 3));
    expect(new Date(range.from)).toEqual(new Date(2026, 10, 26));
    expect(spanDays(range)).toBe(7);
  });

  it('keeps the same range for any time on the same day', () => {
    expect(presetRange('30d', new Date(2026, 11, 2, 0, 1))).toEqual(presetRange('30d', new Date(2026, 11, 2, 23, 59)));
  });
});

describe('formatMetricValue', () => {
  it('groups whole counts and fixes two decimals for sums', () => {
    expect(formatMetricValue(12066, 'count')).toBe('12,066');
    expect(formatMetricValue(8914.5, 'sum')).toBe('8,914.50');
  });
});

describe('computeDelta', () => {
  it.each([
    [150, 100, 'up', '50.0%'],
    [50, 100, 'down', '50.0%'],
    [100, 100, 'flat', 'No change'],
    [100.01, 100, 'flat', 'No change'],
    [0, 0, 'flat', 'No change'],
    [5, 0, 'none', 'No data in the previous period'],
  ])('%s against %s', (value, previous, kind, label) => {
    expect(computeDelta(value, previous)).toEqual({ kind, label });
  });
});

describe('widgetSizeClasses', () => {
  it('maps width and height to full class names and clamps out of range values', () => {
    expect(widgetSizeClasses({ w: 8, h: 4 })).toBe('md:col-span-8 md:min-h-64');
    expect(widgetSizeClasses({ w: 99, h: 0 })).toBe('md:col-span-12 md:min-h-16');
  });
});

describe('sortWidgets', () => {
  it('orders by row then column without changing the input', () => {
    const make = (id: string, x: number, y: number): Widget => ({ id, kind: 'count', title: id, type: 't', agg: 'count', layout: { x, y, w: 4, h: 2 } });
    const input = [make('c', 4, 2), make('b', 4, 0), make('a', 0, 0)];
    expect(sortWidgets(input).map((w) => w.id)).toEqual(['a', 'b', 'c']);
    expect(input.map((w) => w.id)).toEqual(['c', 'b', 'a']);
  });
});

describe('packLayout', () => {
  const make = (id: string, w: number, h: number): Widget => ({ id, kind: 'count', title: id, type: 't', agg: 'count', layout: { x: 9, y: 9, w, h } });

  it('fills rows left to right and starts a row below the tallest widget', () => {
    const packed = packLayout([make('a', 4, 2), make('b', 8, 4), make('c', 4, 2), make('d', 12, 3)]);
    expect(packed.map((widget) => [widget.id, widget.layout.x, widget.layout.y])).toEqual([
      ['a', 0, 0],
      ['b', 4, 0],
      ['c', 0, 4],
      ['d', 0, 6],
    ]);
  });

  it('returns nothing for nothing', () => {
    expect(packLayout([])).toEqual([]);
  });
});

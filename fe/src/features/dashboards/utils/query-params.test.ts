import { customRange, presetRange, spanDays } from '@/features/dashboards/utils/date-range';
import { parseQuery, serializeQuery } from '@/features/dashboards/utils/query-params';

const NOW = new Date(2026, 11, 2, 12, 0);

describe('parseQuery', () => {
  it('defaults to the last 30 days with no interval and no filters', () => {
    const query = parseQuery(new URLSearchParams(), NOW);
    expect(query.range).toEqual(presetRange('30d', NOW));
    expect(query.interval).toBeNull();
    expect(query.filters).toEqual([]);
  });

  it('reads preset, interval, and filters', () => {
    const query = parseQuery(new URLSearchParams('range=7d&interval=week&dim=country:ID&dim=device:mobile'), NOW);
    expect(query.range.preset).toBe('7d');
    expect(query.interval).toBe('week');
    expect(query.filters).toEqual([
      { key: 'country', value: 'ID' },
      { key: 'device', value: 'mobile' },
    ]);
  });

  it('reads a custom range as whole local days with an inclusive end', () => {
    const query = parseQuery(new URLSearchParams('range=custom&from=2026-11-01&to=2026-11-30'), NOW);
    expect(query.range.preset).toBe('custom');
    expect(new Date(query.range.from)).toEqual(new Date(2026, 10, 1));
    expect(new Date(query.range.to)).toEqual(new Date(2026, 11, 1));
    expect(spanDays(query.range)).toBe(30);
  });

  it.each([
    'range=weird',
    'range=custom',
    'range=custom&from=2026-11-30&to=2026-11-01',
    'range=custom&from=2026-02-30&to=2026-03-02',
    'range=custom&from=2024-01-01&to=2026-01-01',
  ])('falls back to the default range for %s', (search) => {
    expect(parseQuery(new URLSearchParams(search), NOW).range).toEqual(presetRange('30d', NOW));
  });

  it('ignores a bad interval and malformed filters, keeps one filter per key, and caps at five', () => {
    const query = parseQuery(new URLSearchParams('interval=year&dim=nocolon&dim=Bad:x&dim=a:1&dim=a:2&dim=b:1&dim=c:1&dim=d:1&dim=e:1&dim=f:1'), NOW);
    expect(query.interval).toBeNull();
    expect(query.filters.map((filter) => `${filter.key}:${filter.value}`)).toEqual(['a:2', 'b:1', 'c:1', 'd:1', 'e:1']);
  });
});

describe('serializeQuery', () => {
  it('leaves the default state out of the URL', () => {
    expect(serializeQuery(parseQuery(new URLSearchParams(), NOW)).toString()).toBe('');
  });

  it('round trips presets, intervals, filters, and custom ranges', () => {
    for (const search of ['range=90d&interval=day&dim=country%3AID', 'range=custom&from=2026-11-01&to=2026-11-30&dim=device%3Amobile']) {
      expect(serializeQuery(parseQuery(new URLSearchParams(search), NOW)).toString()).toBe(search);
    }
  });
});

describe('customRange', () => {
  it('rejects reversed, impossible, and empty dates', () => {
    expect(customRange('2026-11-30', '2026-11-01')).toBeNull();
    expect(customRange('2026-02-31', '2026-03-01')).toBeNull();
    expect(customRange('', '')).toBeNull();
  });

  it('counts a single day as one day', () => {
    expect(customRange('2026-11-01', '2026-11-01')?.days).toBe(1);
  });
});

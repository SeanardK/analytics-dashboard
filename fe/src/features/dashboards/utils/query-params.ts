import { INTERVALS } from '@/features/dashboards/constants';
import {
  DEFAULT_PRESET,
  MAX_FILTERS,
  MAX_RANGE_DAYS,
  type DashboardQuery,
  type DimensionFilter,
  type RangePreset,
} from '@/features/dashboards/query-types';
import { customRange, presetRange, toDateInputValue } from '@/features/dashboards/utils/date-range';

const FILTER_PATTERN = /^([a-z][a-z0-9_]{0,31}):(.{1,64})$/;

function parseFilters(values: string[]): DimensionFilter[] {
  const byKey = new Map<string, DimensionFilter>();
  for (const raw of values) {
    const match = FILTER_PATTERN.exec(raw);
    if (match?.[1] && match[2]) byKey.set(match[1], { key: match[1], value: match[2] });
  }
  return [...byKey.values()].slice(0, MAX_FILTERS);
}

function parseRange(params: URLSearchParams, now: Date) {
  const raw = params.get('range');
  if (raw === '7d' || raw === '30d' || raw === '90d') return presetRange(raw, now);
  if (raw === 'custom') {
    const range = customRange(params.get('from') ?? '', params.get('to') ?? '');
    if (range && range.days <= MAX_RANGE_DAYS) return range.value;
  }
  return presetRange(DEFAULT_PRESET, now);
}

export function parseQuery(params: URLSearchParams, now: Date = new Date()): DashboardQuery {
  const interval = INTERVALS.find((item) => item === params.get('interval')) ?? null;
  return { range: parseRange(params, now), interval, filters: parseFilters(params.getAll('dim')) };
}

export type QueryPatch = {
  preset?: RangePreset;
  custom?: { from: string; to: string };
  interval?: DashboardQuery['interval'];
  filters?: DimensionFilter[];
};

export function serializeQuery(query: DashboardQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (query.range.preset === 'custom') {
    params.set('range', 'custom');
    params.set('from', toDateInputValue(new Date(query.range.from)));
    params.set('to', toDateInputValue(new Date(new Date(query.range.to).getTime() - 1)));
  } else if (query.range.preset !== DEFAULT_PRESET) {
    params.set('range', query.range.preset);
  }
  if (query.interval) params.set('interval', query.interval);
  for (const filter of query.filters) params.append('dim', `${filter.key}:${filter.value}`);
  return params;
}

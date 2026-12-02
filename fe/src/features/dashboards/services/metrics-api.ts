import { request } from '@/lib/api-client';
import type { DashboardQuery } from '@/features/dashboards/query-types';
import { INTERVALS } from '@/features/dashboards/constants';
import type { Aggregation, Interval } from '@/features/dashboards/types';
import type { SeriesPoint } from '@/features/dashboards/utils/series';
import { isRecord, readArray, readNumber, readOneOf, readRecord, readString } from '@/utils/guards';

export type MetricTarget = { type: string; agg: Aggregation };

export type Total = { value: number; previous: number };

function baseQuery(query: DashboardQuery, target: MetricTarget) {
  return {
    from: query.range.from,
    to: query.range.to,
    type: target.type,
    agg: target.agg,
    dim: query.filters.map((filter) => `${filter.key}:${filter.value}`),
  };
}

export function fetchTotal(query: DashboardQuery, target: MetricTarget, signal?: AbortSignal): Promise<Total> {
  return request('/metrics/total', {
    query: baseQuery(query, target),
    signal,
    parse: (data) => {
      if (!isRecord(data)) throw new Error('Unexpected response: total');
      return { value: readNumber(data, 'value'), previous: readNumber(readRecord(data, 'previous'), 'value') };
    },
  });
}

export type SeriesResult = { interval: Interval; points: SeriesPoint[] };

export function fetchSeries(
  query: DashboardQuery,
  target: MetricTarget,
  interval: Interval,
  timeZone: string,
  signal?: AbortSignal,
): Promise<SeriesResult> {
  return request('/metrics/series', {
    query: { ...baseQuery(query, target), interval, tz: timeZone },
    signal,
    parse: (data) => {
      if (!isRecord(data)) throw new Error('Unexpected response: series');
      return {
        interval: readOneOf(data, 'interval', INTERVALS),
        points: readArray(data, 'points').map((point) => {
          if (!isRecord(point)) throw new Error('Unexpected response: point');
          return { t: readString(point, 't'), value: readNumber(point, 'value') };
        }),
      };
    },
  });
}

export type BreakdownItem = { key: string; value: number };

export type BreakdownResult = { dimension: string; items: BreakdownItem[] };

export const BREAKDOWN_LIMIT = 6;

export function fetchBreakdown(
  query: DashboardQuery,
  target: MetricTarget,
  dimension: string,
  signal?: AbortSignal,
): Promise<BreakdownResult> {
  return request('/metrics/breakdown', {
    query: { ...baseQuery(query, target), dimension, limit: BREAKDOWN_LIMIT },
    signal,
    parse: (data) => {
      if (!isRecord(data)) throw new Error('Unexpected response: breakdown');
      return {
        dimension: readString(data, 'dimension'),
        items: readArray(data, 'items').map((item) => {
          if (!isRecord(item)) throw new Error('Unexpected response: item');
          return { key: readString(item, 'key'), value: readNumber(item, 'value') };
        }),
      };
    },
  });
}

export type MetricsMeta = { types: string[]; dimensions: Record<string, string[]> };

export function fetchMeta(signal?: AbortSignal): Promise<MetricsMeta> {
  return request('/metrics/meta', {
    signal,
    parse: (data) => {
      if (!isRecord(data)) throw new Error('Unexpected response: meta');
      const dimensions: Record<string, string[]> = {};
      for (const [key, values] of Object.entries(readRecord(data, 'dimensions'))) {
        if (!Array.isArray(values) || values.some((value) => typeof value !== 'string')) throw new Error('Unexpected response: dimensions');
        dimensions[key] = values.filter((value): value is string => typeof value === 'string');
      }
      return { types: readArray(data, 'types').filter((item): item is string => typeof item === 'string'), dimensions };
    },
  });
}

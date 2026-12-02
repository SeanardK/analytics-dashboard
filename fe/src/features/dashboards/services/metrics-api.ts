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

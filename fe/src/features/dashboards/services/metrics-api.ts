import { request } from '@/lib/api-client';
import type { DashboardQuery } from '@/features/dashboards/query-types';
import type { Aggregation } from '@/features/dashboards/types';
import { isRecord, readNumber, readRecord } from '@/utils/guards';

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

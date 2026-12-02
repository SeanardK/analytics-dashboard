import { request } from '@/lib/api-client';
import { AGGREGATIONS, INTERVALS, WIDGET_KINDS } from '@/features/dashboards/constants';
import type { Dashboard, DashboardInput, Widget, WidgetLayout } from '@/features/dashboards/types';
import { isRecord, readArray, readNumber, readOneOf, readRecord, readString } from '@/utils/guards';

function parseLayout(data: Record<string, unknown>): WidgetLayout {
  return { x: readNumber(data, 'x'), y: readNumber(data, 'y'), w: readNumber(data, 'w'), h: readNumber(data, 'h') };
}

export function parseWidget(data: unknown): Widget {
  if (!isRecord(data)) throw new Error('Unexpected response: widget');
  const base = {
    id: readString(data, 'id'),
    title: readString(data, 'title'),
    type: readString(data, 'type'),
    agg: readOneOf(data, 'agg', AGGREGATIONS),
    layout: parseLayout(readRecord(data, 'layout')),
  };
  const kind = readOneOf(data, 'kind', WIDGET_KINDS);
  if (kind === 'series') return { ...base, kind, interval: readOneOf(data, 'interval', INTERVALS) };
  if (kind === 'breakdown') return { ...base, kind, dimension: readString(data, 'dimension') };
  return { ...base, kind };
}

export function parseDashboard(data: unknown): Dashboard {
  if (!isRecord(data)) throw new Error('Unexpected response: dashboard');
  return {
    id: readString(data, 'id'),
    name: readString(data, 'name'),
    widgets: readArray(data, 'widgets').map(parseWidget),
    updatedAt: readString(data, 'updatedAt'),
  };
}

export function listDashboards(signal?: AbortSignal): Promise<Dashboard[]> {
  return request('/dashboards', {
    signal,
    parse: (data) => {
      if (!isRecord(data)) throw new Error('Unexpected response: dashboards');
      return readArray(data, 'dashboards').map(parseDashboard);
    },
  });
}

export function createDashboard(input: DashboardInput): Promise<Dashboard> {
  return request('/dashboards', { method: 'POST', body: input, parse: parseDashboard });
}

export function updateDashboard(id: string, input: DashboardInput): Promise<Dashboard> {
  return request(`/dashboards/${encodeURIComponent(id)}`, { method: 'PUT', body: input, parse: parseDashboard });
}

export function deleteDashboard(id: string): Promise<void> {
  return request(`/dashboards/${encodeURIComponent(id)}`, { method: 'DELETE', parse: () => undefined });
}

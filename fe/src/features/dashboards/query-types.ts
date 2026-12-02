import type { Interval } from '@/features/dashboards/types';

export type RangePreset = '7d' | '30d' | '90d' | 'custom';

export type DateRange = { preset: RangePreset; from: string; to: string };

export type DimensionFilter = { key: string; value: string };

export type DashboardQuery = { range: DateRange; interval: Interval | null; filters: DimensionFilter[] };

export const MAX_FILTERS = 5;
export const MAX_RANGE_DAYS = 366;
export const DEFAULT_PRESET = '30d';

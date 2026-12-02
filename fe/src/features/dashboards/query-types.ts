export type RangePreset = '7d' | '30d' | '90d' | 'custom';

export type DateRange = { preset: RangePreset; from: string; to: string };

export type DimensionFilter = { key: string; value: string };

export type DashboardQuery = { range: DateRange; filters: DimensionFilter[] };

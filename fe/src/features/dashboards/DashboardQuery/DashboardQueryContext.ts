import { createContext } from 'react';
import type { DashboardQuery, DimensionFilter } from '@/features/dashboards/query-types';

export type DashboardQueryActions = {
  setPreset: (preset: '7d' | '30d' | '90d') => void;
  setCustomRange: (from: string, to: string) => boolean;
  setInterval: (interval: DashboardQuery['interval']) => void;
  addFilter: (filter: DimensionFilter) => void;
  removeFilter: (key: string) => void;
};

export const DashboardQueryContext = createContext<DashboardQuery | null>(null);
export const DashboardQueryActionsContext = createContext<DashboardQueryActions | null>(null);

import { useContext } from 'react';
import { DashboardQueryContext } from '@/features/dashboards/DashboardQuery/DashboardQueryContext';
import type { DashboardQuery } from '@/features/dashboards/query-types';

export function useDashboardQuery(): DashboardQuery {
  const value = useContext(DashboardQueryContext);
  if (!value) throw new Error('useDashboardQuery must be used inside DashboardQueryProvider');
  return value;
}

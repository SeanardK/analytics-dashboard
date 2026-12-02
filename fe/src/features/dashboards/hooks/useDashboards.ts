import { useContext } from 'react';
import { DashboardsContext, type DashboardsContextValue } from '@/features/dashboards/DashboardsProvider/DashboardsContext';

export function useDashboards(): DashboardsContextValue {
  const value = useContext(DashboardsContext);
  if (!value) throw new Error('useDashboards must be used inside DashboardsProvider');
  return value;
}

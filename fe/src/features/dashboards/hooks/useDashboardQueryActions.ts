import { useContext } from 'react';
import {
  DashboardQueryActionsContext,
  type DashboardQueryActions,
} from '@/features/dashboards/DashboardQuery/DashboardQueryContext';

export function useDashboardQueryActions(): DashboardQueryActions {
  const value = useContext(DashboardQueryActionsContext);
  if (!value) throw new Error('useDashboardQueryActions must be used inside DashboardQueryProvider');
  return value;
}

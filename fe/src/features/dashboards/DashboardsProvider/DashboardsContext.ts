import { createContext } from 'react';
import type { Dashboard } from '@/features/dashboards/types';

export type DashboardsStatus = 'loading' | 'ready' | 'error';

export type DashboardsContextValue = {
  status: DashboardsStatus;
  dashboards: Dashboard[];
  error: string | null;
  reload: () => void;
  create: (name: string) => Promise<Dashboard>;
};

export const DashboardsContext = createContext<DashboardsContextValue | null>(null);

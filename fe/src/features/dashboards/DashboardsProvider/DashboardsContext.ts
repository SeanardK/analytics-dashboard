import { createContext } from 'react';
import type { Dashboard, DashboardInput } from '@/features/dashboards/types';

export type DashboardsStatus = 'loading' | 'ready' | 'error';

export type DashboardsContextValue = {
  status: DashboardsStatus;
  dashboards: Dashboard[];
  error: string | null;
  reload: () => void;
  create: (name: string) => Promise<Dashboard>;
  save: (id: string, input: DashboardInput) => Promise<Dashboard>;
  remove: (id: string) => Promise<void>;
};

export const DashboardsContext = createContext<DashboardsContextValue | null>(null);

import { createContext } from 'react';
import type { DashboardQuery } from '@/features/dashboards/query-types';

export const DashboardQueryContext = createContext<DashboardQuery | null>(null);

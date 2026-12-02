import { useMemo, useState, type ReactNode } from 'react';
import { DashboardQueryContext } from '@/features/dashboards/DashboardQuery/DashboardQueryContext';
import type { DashboardQuery } from '@/features/dashboards/query-types';
import { presetRange } from '@/features/dashboards/utils/date-range';

export function DashboardQueryProvider({ children }: { children: ReactNode }) {
  const [range] = useState(() => presetRange('30d'));
  const value = useMemo<DashboardQuery>(() => ({ range, filters: [] }), [range]);
  return <DashboardQueryContext.Provider value={value}>{children}</DashboardQueryContext.Provider>;
}

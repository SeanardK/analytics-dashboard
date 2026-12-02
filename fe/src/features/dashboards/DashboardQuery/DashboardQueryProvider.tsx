import { useCallback, useMemo, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import {
  DashboardQueryActionsContext,
  DashboardQueryContext,
  type DashboardQueryActions,
} from '@/features/dashboards/DashboardQuery/DashboardQueryContext';
import { MAX_FILTERS, MAX_RANGE_DAYS, type DashboardQuery, type DimensionFilter } from '@/features/dashboards/query-types';
import { customRange, presetRange } from '@/features/dashboards/utils/date-range';
import { parseQuery, serializeQuery } from '@/features/dashboards/utils/query-params';

export function DashboardQueryProvider({ children }: { children: ReactNode }) {
  const [params, setParams] = useSearchParams();
  const paramsKey = params.toString();
  const query = useMemo(() => parseQuery(new URLSearchParams(paramsKey)), [paramsKey]);

  const commit = useCallback(
    (next: DashboardQuery) => {
      setParams(serializeQuery(next), { replace: true });
    },
    [setParams],
  );

  const actions = useMemo<DashboardQueryActions>(
    () => ({
      setPreset: (preset) => {
        const range = presetRange(preset);
        const interval = query.interval === 'hour' && preset !== '7d' ? null : query.interval;
        commit({ ...query, range, interval });
      },
      setCustomRange: (from, to) => {
        const custom = customRange(from, to);
        if (!custom || custom.days > MAX_RANGE_DAYS) return false;
        const interval = query.interval === 'hour' && custom.days > 7 ? null : query.interval;
        commit({ ...query, range: custom.value, interval });
        return true;
      },
      setInterval: (interval) => commit({ ...query, interval }),
      addFilter: (filter: DimensionFilter) => {
        const rest = query.filters.filter((item) => item.key !== filter.key);
        if (rest.length >= MAX_FILTERS) return;
        commit({ ...query, filters: [...rest, filter] });
      },
      removeFilter: (key) => commit({ ...query, filters: query.filters.filter((item) => item.key !== key) }),
    }),
    [query, commit],
  );

  return (
    <DashboardQueryContext.Provider value={query}>
      <DashboardQueryActionsContext.Provider value={actions}>{children}</DashboardQueryActionsContext.Provider>
    </DashboardQueryContext.Provider>
  );
}

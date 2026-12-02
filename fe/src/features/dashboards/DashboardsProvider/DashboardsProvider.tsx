import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  DashboardsContext,
  type DashboardsContextValue,
  type DashboardsStatus,
} from '@/features/dashboards/DashboardsProvider/DashboardsContext';
import * as dashboardsApi from '@/features/dashboards/services/dashboards-api';
import type { Dashboard, DashboardInput } from '@/features/dashboards/types';

type State = { status: DashboardsStatus; dashboards: Dashboard[]; error: string | null };

export function DashboardsProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ status: 'loading', dashboards: [], error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    dashboardsApi
      .listDashboards(controller.signal)
      .then((dashboards) => setState({ status: 'ready', dashboards, error: null }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          status: 'error',
          dashboards: [],
          error: error instanceof Error ? error.message : 'Something went wrong. Try again.',
        });
      });
    return () => controller.abort();
  }, [attempt]);

  const reload = useCallback(() => {
    setState({ status: 'loading', dashboards: [], error: null });
    setAttempt((value) => value + 1);
  }, []);

  const create = useCallback(async (name: string) => {
    const created = await dashboardsApi.createDashboard({ name, widgets: [] });
    setState((current) => ({ ...current, dashboards: [...current.dashboards, created] }));
    return created;
  }, []);

  const save = useCallback(async (id: string, input: DashboardInput) => {
    const saved = await dashboardsApi.updateDashboard(id, input);
    setState((current) => ({ ...current, dashboards: current.dashboards.map((item) => (item.id === id ? saved : item)) }));
    return saved;
  }, []);

  const remove = useCallback(async (id: string) => {
    await dashboardsApi.deleteDashboard(id);
    setState((current) => ({ ...current, dashboards: current.dashboards.filter((item) => item.id !== id) }));
  }, []);

  const value = useMemo<DashboardsContextValue>(
    () => ({ status: state.status, dashboards: state.dashboards, error: state.error, reload, create, save, remove }),
    [state, reload, create, save, remove],
  );

  return <DashboardsContext.Provider value={value}>{children}</DashboardsContext.Provider>;
}

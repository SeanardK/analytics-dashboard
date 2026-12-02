import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { CrosshairContext, type CrosshairContextValue, type CrosshairState } from '@/features/dashboards/Components/SeriesWidget/CrosshairContext';

export function CrosshairProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<CrosshairState>({ time: null, source: null });

  const show = useCallback((source: string, time: number) => {
    setState((current) => (current.source === source && current.time === time ? current : { source, time }));
  }, []);

  const hide = useCallback((source: string) => {
    setState((current) => (current.source === source ? { source: null, time: null } : current));
  }, []);

  const value = useMemo<CrosshairContextValue>(() => ({ ...state, show, hide }), [state, show, hide]);
  return <CrosshairContext.Provider value={value}>{children}</CrosshairContext.Provider>;
}

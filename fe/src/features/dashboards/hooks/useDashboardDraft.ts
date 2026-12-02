import { useCallback, useMemo, useState } from 'react';
import type { Dashboard, Widget } from '@/features/dashboards/types';
import { packLayout } from '@/features/dashboards/utils/layout';
import { sortWidgets } from '@/features/dashboards/utils/sort-widgets';

type Draft = { name: string; widgets: Widget[] };

export function useDashboardDraft(dashboard: Dashboard) {
  const baseline = useMemo<Draft>(
    () => ({ name: dashboard.name, widgets: packLayout(sortWidgets(dashboard.widgets)) }),
    [dashboard],
  );
  const [draft, setDraft] = useState<Draft>(baseline);
  const dirty = JSON.stringify(draft) !== JSON.stringify(baseline);

  const rename = useCallback((name: string) => setDraft((current) => ({ ...current, name })), []);

  const add = useCallback(
    (widget: Widget) => setDraft((current) => ({ ...current, widgets: packLayout([...current.widgets, widget]) })),
    [],
  );

  const remove = useCallback(
    (id: string) => setDraft((current) => ({ ...current, widgets: packLayout(current.widgets.filter((widget) => widget.id !== id)) })),
    [],
  );

  const move = useCallback((id: string, delta: -1 | 1) => {
    setDraft((current) => {
      const index = current.widgets.findIndex((widget) => widget.id === id);
      const target = index + delta;
      if (index < 0 || target < 0 || target >= current.widgets.length) return current;
      const next = [...current.widgets];
      const [item] = next.splice(index, 1);
      if (!item) return current;
      next.splice(target, 0, item);
      return { ...current, widgets: packLayout(next) };
    });
  }, []);

  const resize = useCallback((id: string, width: number) => {
    setDraft((current) => ({
      ...current,
      widgets: packLayout(current.widgets.map((widget) => (widget.id === id ? { ...widget, layout: { ...widget.layout, w: width } } : widget))),
    }));
  }, []);

  return { draft, dirty, rename, add, remove, move, resize };
}

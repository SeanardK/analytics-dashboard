import type { ReactNode } from 'react';
import { CrosshairProvider } from '@/features/dashboards/Components/Crosshair';
import { DashboardGrid } from '@/features/dashboards/Components/DashboardGrid';
import { WidgetBody } from '@/features/dashboards/Components/WidgetBody';
import { useDashboardQuery } from '@/features/dashboards/hooks/useDashboardQuery';
import { DashboardControls } from '@/features/dashboards/Sections/DashboardControls';
import type { Widget } from '@/features/dashboards/types';
import { spanDays } from '@/features/dashboards/utils/date-range';
import { effectiveInterval } from '@/features/dashboards/utils/series';
import { seriesColorIndexes } from '@/features/dashboards/utils/series-order';
import { widgetTag } from '@/features/dashboards/utils/widget-tag';

export type DashboardCanvasProps = {
  widgets: Widget[];
  toolbar: ReactNode;
  empty: ReactNode;
  actionsFor?: (widget: Widget, index: number, total: number) => ReactNode;
};

export function DashboardCanvas({ widgets, toolbar, empty, actionsFor }: DashboardCanvasProps) {
  const query = useDashboardQuery();
  const colors = seriesColorIndexes(widgets);
  const days = spanDays(query.range);

  return (
    <>
      {toolbar}
      {widgets.length === 0 ? (
        empty
      ) : (
        <>
          <DashboardControls />
          <CrosshairProvider>
            <DashboardGrid
              widgets={widgets}
              tagFor={(widget) => (widget.kind === 'series' ? effectiveInterval(query.interval ?? widget.interval, days) : widgetTag(widget))}
              renderWidget={(widget) => <WidgetBody widget={widget} colorIndex={colors.get(widget.id) ?? 0} />}
              actionsFor={actionsFor}
            />
          </CrosshairProvider>
        </>
      )}
    </>
  );
}

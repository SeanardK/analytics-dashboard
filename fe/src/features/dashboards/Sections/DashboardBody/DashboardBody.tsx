import { CrosshairProvider } from '@/features/dashboards/Components/Crosshair';
import { DashboardGrid } from '@/features/dashboards/Components/DashboardGrid';
import { WidgetBody } from '@/features/dashboards/Components/WidgetBody';
import { useDashboardQuery } from '@/features/dashboards/hooks/useDashboardQuery';
import { DashboardControls } from '@/features/dashboards/Sections/DashboardControls';
import type { Dashboard } from '@/features/dashboards/types';
import { spanDays } from '@/features/dashboards/utils/date-range';
import { effectiveInterval } from '@/features/dashboards/utils/series';
import { seriesColorIndexes } from '@/features/dashboards/utils/series-order';
import { widgetTag } from '@/features/dashboards/utils/widget-tag';

export function DashboardBody({ dashboard }: { dashboard: Dashboard }) {
  const query = useDashboardQuery();
  const colors = seriesColorIndexes(dashboard.widgets);
  const days = spanDays(query.range);

  return (
    <>
      <DashboardControls />
      <CrosshairProvider>
        <DashboardGrid
          widgets={dashboard.widgets}
          tagFor={(widget) =>
            widget.kind === 'series' ? effectiveInterval(query.interval ?? widget.interval, days) : widgetTag(widget)
          }
          renderWidget={(widget) => <WidgetBody widget={widget} colorIndex={colors.get(widget.id) ?? 0} />}
        />
      </CrosshairProvider>
    </>
  );
}

import { WidgetFrame } from '@/features/dashboards/Components/WidgetFrame';
import type { Widget } from '@/features/dashboards/types';
import { describeWidget, widgetTag } from '@/features/dashboards/utils/describe-widget';
import { widgetSizeClasses } from '@/features/dashboards/utils/grid-classes';
import { sortWidgets } from '@/features/dashboards/utils/sort-widgets';

export type DashboardGridProps = { widgets: Widget[] };

export function DashboardGrid({ widgets }: DashboardGridProps) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-12">
      {sortWidgets(widgets).map((widget) => (
        <WidgetFrame key={widget.id} title={widget.title} tag={widgetTag(widget)} className={widgetSizeClasses(widget.layout)}>
          <p className="text-sm text-muted">{describeWidget(widget)}</p>
        </WidgetFrame>
      ))}
    </div>
  );
}

import type { ReactNode } from 'react';
import { WidgetFrame } from '@/features/dashboards/Components/WidgetFrame';
import type { Widget } from '@/features/dashboards/types';
import { widgetTag } from '@/features/dashboards/utils/describe-widget';
import { widgetSizeClasses } from '@/features/dashboards/utils/grid-classes';
import { sortWidgets } from '@/features/dashboards/utils/sort-widgets';

export type DashboardGridProps = {
  widgets: Widget[];
  renderWidget: (widget: Widget) => ReactNode;
};

export function DashboardGrid({ widgets, renderWidget }: DashboardGridProps) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-12">
      {sortWidgets(widgets).map((widget) => (
        <WidgetFrame key={widget.id} title={widget.title} tag={widgetTag(widget)} className={widgetSizeClasses(widget.layout)}>
          {renderWidget(widget)}
        </WidgetFrame>
      ))}
    </div>
  );
}

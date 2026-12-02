import type { ReactNode } from 'react';
import { WidgetFrame } from '@/features/dashboards/Components/WidgetFrame';
import type { Widget } from '@/features/dashboards/types';
import { widgetTag } from '@/features/dashboards/utils/widget-tag';
import { widgetSizeClasses } from '@/features/dashboards/utils/grid-classes';
import { sortWidgets } from '@/features/dashboards/utils/sort-widgets';

export type DashboardGridProps = {
  widgets: Widget[];
  renderWidget: (widget: Widget) => ReactNode;
  tagFor?: (widget: Widget) => string;
  actionsFor?: (widget: Widget, index: number, total: number) => ReactNode;
};

export function DashboardGrid({ widgets, renderWidget, tagFor = widgetTag, actionsFor }: DashboardGridProps) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-12">
      {sortWidgets(widgets).map((widget, index, all) => (
        <WidgetFrame
          key={widget.id}
          title={widget.title}
          tag={tagFor(widget)}
          className={widgetSizeClasses(widget.layout)}
          actions={actionsFor?.(widget, index, all.length)}
        >
          {renderWidget(widget)}
        </WidgetFrame>
      ))}
    </div>
  );
}

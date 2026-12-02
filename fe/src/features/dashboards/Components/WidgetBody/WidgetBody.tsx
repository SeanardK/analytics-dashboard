import { CountWidget } from '@/features/dashboards/Components/CountWidget';
import { SeriesWidget } from '@/features/dashboards/Components/SeriesWidget';
import type { Widget } from '@/features/dashboards/types';
import { describeWidget } from '@/features/dashboards/utils/describe-widget';

export function WidgetBody({ widget, colorIndex = 0 }: { widget: Widget; colorIndex?: number }) {
  if (widget.kind === 'count') return <CountWidget widget={widget} />;
  if (widget.kind === 'series') return <SeriesWidget widget={widget} colorIndex={colorIndex} />;
  return <p className="text-sm text-muted">{describeWidget(widget)}</p>;
}

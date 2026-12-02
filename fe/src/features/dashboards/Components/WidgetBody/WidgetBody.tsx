import { CountWidget } from '@/features/dashboards/Components/CountWidget';
import type { Widget } from '@/features/dashboards/types';
import { describeWidget } from '@/features/dashboards/utils/describe-widget';

export function WidgetBody({ widget }: { widget: Widget }) {
  if (widget.kind === 'count') return <CountWidget widget={widget} />;
  return <p className="text-sm text-muted">{describeWidget(widget)}</p>;
}

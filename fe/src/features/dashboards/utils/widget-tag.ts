import type { Widget } from '@/features/dashboards/types';

export function widgetTag(widget: Widget): string {
  if (widget.kind === 'series') return widget.interval;
  if (widget.kind === 'breakdown') return 'breakdown';
  return widget.agg;
}

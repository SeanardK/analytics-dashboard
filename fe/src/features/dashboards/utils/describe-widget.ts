import type { Widget } from '@/features/dashboards/types';

export function widgetTag(widget: Widget): string {
  if (widget.kind === 'series') return widget.interval;
  if (widget.kind === 'breakdown') return 'breakdown';
  return widget.agg;
}

export function describeWidget(widget: Widget): string {
  const measure = widget.agg === 'sum' ? `Sum of ${widget.type} values` : `Count of ${widget.type} events`;
  if (widget.kind === 'series') return `${measure}, per ${widget.interval}`;
  if (widget.kind === 'breakdown') return `${measure}, by ${widget.dimension}`;
  return measure;
}

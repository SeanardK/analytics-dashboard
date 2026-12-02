import type { Widget } from '@/features/dashboards/types';
import { sortWidgets } from '@/features/dashboards/utils/sort-widgets';

export function seriesColorIndexes(widgets: Widget[]): Map<string, number> {
  const indexes = new Map<string, number>();
  for (const widget of sortWidgets(widgets)) {
    if (widget.kind === 'series') indexes.set(widget.id, indexes.size);
  }
  return indexes;
}

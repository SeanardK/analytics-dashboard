import type { Widget } from '@/features/dashboards/types';

export function sortWidgets(widgets: Widget[]): Widget[] {
  return [...widgets].sort((a, b) => a.layout.y - b.layout.y || a.layout.x - b.layout.x);
}

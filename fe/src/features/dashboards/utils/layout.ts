import type { Widget, WidgetKind } from '@/features/dashboards/types';

export const GRID_COLUMNS = 12;

export const WIDTH_PRESETS = [3, 4, 6, 8, 12] as const;

export const DEFAULT_SIZE: Record<WidgetKind, { w: number; h: number }> = {
  count: { w: 4, h: 2 },
  series: { w: 8, h: 4 },
  breakdown: { w: 4, h: 4 },
};

export function packLayout(widgets: Widget[]): Widget[] {
  let x = 0;
  let y = 0;
  let rowHeight = 0;
  return widgets.map((widget) => {
    const { w, h } = widget.layout;
    if (x + w > GRID_COLUMNS) {
      y += rowHeight;
      x = 0;
      rowHeight = 0;
    }
    const placed: Widget = { ...widget, layout: { x, y, w, h } };
    x += w;
    rowHeight = Math.max(rowHeight, h);
    return placed;
  });
}

export function newWidgetId(): string {
  return `w-${crypto.randomUUID().slice(0, 8)}`;
}

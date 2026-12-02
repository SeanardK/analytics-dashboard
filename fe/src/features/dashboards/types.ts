import type { AGGREGATIONS, INTERVALS, WIDGET_KINDS } from '@/features/dashboards/constants';

export type WidgetKind = (typeof WIDGET_KINDS)[number];
export type Aggregation = (typeof AGGREGATIONS)[number];
export type Interval = (typeof INTERVALS)[number];

export type WidgetLayout = { x: number; y: number; w: number; h: number };

type WidgetBase = {
  id: string;
  title: string;
  type: string;
  agg: Aggregation;
  layout: WidgetLayout;
};

export type CountWidget = WidgetBase & { kind: 'count' };
export type SeriesWidget = WidgetBase & { kind: 'series'; interval: Interval };
export type BreakdownWidget = WidgetBase & { kind: 'breakdown'; dimension: string };

export type Widget = CountWidget | SeriesWidget | BreakdownWidget;

export type Dashboard = {
  id: string;
  name: string;
  widgets: Widget[];
  updatedAt: string;
};

export type DashboardInput = { name: string; widgets: Widget[] };

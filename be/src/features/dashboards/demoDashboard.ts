import type { DashboardInput } from './dashboardSchemas.js';

export const DEMO_DASHBOARD_NAME = 'Demo overview';

export const demoDashboard: DashboardInput = {
  name: DEMO_DASHBOARD_NAME,
  widgets: [
    { id: 'views', kind: 'count', title: 'Page views', type: 'page_view', agg: 'count', layout: { x: 0, y: 0, w: 4, h: 2 } },
    { id: 'signups', kind: 'count', title: 'Signups', type: 'signup', agg: 'count', layout: { x: 4, y: 0, w: 4, h: 2 } },
    { id: 'revenue', kind: 'count', title: 'Revenue', type: 'purchase', agg: 'sum', layout: { x: 8, y: 0, w: 4, h: 2 } },
    { id: 'views-trend', kind: 'series', title: 'Page views over time', type: 'page_view', agg: 'count', interval: 'day', layout: { x: 0, y: 2, w: 8, h: 4 } },
    { id: 'views-country', kind: 'breakdown', title: 'Page views by country', type: 'page_view', agg: 'count', dimension: 'country', layout: { x: 8, y: 2, w: 4, h: 4 } },
    { id: 'revenue-trend', kind: 'series', title: 'Revenue per week', type: 'purchase', agg: 'sum', interval: 'week', layout: { x: 0, y: 6, w: 8, h: 4 } },
    { id: 'signups-plan', kind: 'breakdown', title: 'Signups by plan', type: 'signup', agg: 'count', dimension: 'plan', layout: { x: 8, y: 6, w: 4, h: 4 } },
  ],
};

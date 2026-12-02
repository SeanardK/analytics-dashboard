import { http, HttpResponse } from 'msw';

export const DEMO_USER = { id: 'u1', email: 'demo@example.test' };

export function sessionBody(accessToken = 'token-1') {
  return { user: DEMO_USER, accessToken, expiresIn: 900 };
}

export function errorBody(code: string, message: string, details?: { path: string; message: string }[]) {
  return { error: { code, message, ...(details ? { details } : {}) } };
}

const DEMO_WIDGET_JSON = [
  { id: 'views', kind: 'count', title: 'Page views', type: 'page_view', agg: 'count', layout: { x: 0, y: 0, w: 4, h: 2 } },
  { id: 'trend', kind: 'series', title: 'Page views over time', type: 'page_view', agg: 'count', interval: 'day', layout: { x: 0, y: 2, w: 8, h: 4 } },
  { id: 'country', kind: 'breakdown', title: 'Page views by country', type: 'page_view', agg: 'count', dimension: 'country', layout: { x: 8, y: 2, w: 4, h: 4 } },
];

export const DEMO_DASHBOARDS = [
  { id: 'd1', name: 'Demo overview', widgets: DEMO_WIDGET_JSON, updatedAt: '2026-12-01T10:00:00.000Z' },
  { id: 'd2', name: 'Demo empty', widgets: [], updatedAt: '2026-12-01T11:00:00.000Z' },
];

export const metricsHandlers = [
  http.get('/api/metrics/meta', () =>
    HttpResponse.json({ types: ['page_view', 'signup'], dimensions: { country: ['ID', 'US', 'SG'], device: ['mobile', 'desktop'] } }),
  ),
  http.get('/api/metrics/breakdown', () =>
    HttpResponse.json({ dimension: 'country', items: [{ key: 'Indonesia', value: 40 }, { key: 'Other', value: 10 }] }),
  ),
  http.get('/api/metrics/series', () =>
    HttpResponse.json({ interval: 'day', points: [1, 3, 2].map((value, index) => ({ t: new Date(2026, 10, 1 + index).toISOString(), value })) }),
  ),
  http.get('/api/metrics/total', () => HttpResponse.json({ value: 12066, previous: { value: 9411 }, from: 'a', to: 'b' })),
];

export const dashboardsHandlers = [http.get('/api/dashboards', () => HttpResponse.json({ dashboards: DEMO_DASHBOARDS }))];

export const signedOutHandlers = [
  http.post('/api/auth/refresh', () => HttpResponse.json(errorBody('UNAUTHENTICATED', 'Sign in required.'), { status: 401 })),
];

export const signedInHandlers = [
  http.post('/api/auth/refresh', () => HttpResponse.json(sessionBody())),
  http.post('/api/auth/logout', () => new HttpResponse(null, { status: 204 })),
  ...dashboardsHandlers,
  ...metricsHandlers,
];

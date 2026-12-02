export const ROUTES = {
  home: '/',
  login: '/login',
  register: '/register',
  dashboard: (id: string) => `/dashboards/${encodeURIComponent(id)}`,
} as const;

export const ROUTE_PATTERNS = {
  dashboard: '/dashboards/:dashboardId',
} as const;

import { createBrowserRouter, type RouteObject } from 'react-router';
import { ROUTE_PATTERNS, ROUTES } from '@/constants/routes';
import { GuestOnly, RequireAuth } from '@/features/auth';
import { DashboardPage } from '@/pages/dashboard';
import { AppLayout } from '@/pages/layout';
import { LoginPage } from '@/pages/login';
import { NotFoundPage } from '@/pages/not-found';
import { RegisterPage } from '@/pages/register';

export const routes: RouteObject[] = [
  {
    element: <GuestOnly />,
    children: [
      { path: ROUTES.login, element: <LoginPage /> },
      { path: ROUTES.register, element: <RegisterPage /> },
    ],
  },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: ROUTES.home, element: <DashboardPage /> },
          { path: ROUTE_PATTERNS.dashboard, element: <DashboardPage /> },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
];

export const createAppRouter = () => createBrowserRouter(routes);


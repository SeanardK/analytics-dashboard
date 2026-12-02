import { Navigate, Outlet, useLocation } from 'react-router';
import { ROUTES } from '@/constants/routes';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { redirectTarget } from '@/features/auth/utils/safe-redirect';
import { Spinner } from '@/components/Spinner';

function SessionLoading() {
  return (
    <div role="status" className="grid min-h-screen place-items-center">
      <p className="flex items-center gap-2 text-muted">
        <Spinner />
        Restoring your session
      </p>
    </div>
  );
}

export function RequireAuth() {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <SessionLoading />;
  if (status === 'anonymous') {
    return <Navigate to={ROUTES.login} replace state={{ from: `${location.pathname}${location.search}` }} />;
  }
  return <Outlet />;
}

export function GuestOnly() {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <SessionLoading />;
  if (status === 'authenticated') return <Navigate to={redirectTarget(location.state)} replace />;
  return <Outlet />;
}

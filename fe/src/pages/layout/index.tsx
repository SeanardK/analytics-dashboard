import { useState } from 'react';
import { Outlet } from 'react-router';
import { AppHeader } from '@/components/AppHeader';
import { useAuth } from '@/features/auth';
import { DashboardsProvider, DashboardTabs } from '@/features/dashboards';

export function AppLayout() {
  const { user, signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    await signOut();
  }

  return (
    <DashboardsProvider>
      <div className="flex min-h-screen flex-col">
        <a
          href="#main"
          className="sr-only rounded-control bg-brand px-3 py-2 text-on-brand focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-10"
        >
          Skip to content
        </a>
        <AppHeader email={user?.email ?? ''} onSignOut={handleSignOut} signingOut={signingOut} nav={<DashboardTabs />} />
        <main id="main" className="mx-auto w-full max-w-page flex-1 p-3 sm:p-5">
          <Outlet />
        </main>
      </div>
    </DashboardsProvider>
  );
}

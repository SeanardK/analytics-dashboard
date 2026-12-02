import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ROUTES } from '@/constants/routes';
import { CreateDashboardDialog } from '@/features/dashboards/Components/CreateDashboardDialog';
import { DashboardTabsView } from '@/features/dashboards/Components/DashboardTabsView';
import { useDashboards } from '@/features/dashboards/hooks/useDashboards';

export function DashboardTabs() {
  const { dashboards, status, create } = useDashboards();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);

  async function handleCreate(name: string) {
    const created = await create(name);
    setCreating(false);
    navigate(ROUTES.dashboard(created.id));
  }

  return (
    <>
      <DashboardTabsView dashboards={status === 'ready' ? dashboards : []} onNew={() => setCreating(true)} />
      <CreateDashboardDialog open={creating} onClose={() => setCreating(false)} onCreate={handleCreate} />
    </>
  );
}

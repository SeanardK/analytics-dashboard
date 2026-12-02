import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { Button } from '@/components/Button';
import { StateMessage } from '@/components/StateMessage';
import { ROUTES } from '@/constants/routes';
import { CreateDashboardDialog } from '@/features/dashboards/Components/CreateDashboardDialog';
import { WidgetBody } from '@/features/dashboards/Components/WidgetBody';
import { CrosshairProvider } from '@/features/dashboards/Components/SeriesWidget';
import { DashboardQueryProvider } from '@/features/dashboards/DashboardQuery';
import { DashboardGrid } from '@/features/dashboards/Components/DashboardGrid';
import { seriesColorIndexes } from '@/features/dashboards/utils/series-order';
import { useDashboards } from '@/features/dashboards/hooks/useDashboards';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function DashboardSection() {
  const { dashboardId } = useParams();
  const { status, dashboards, error, reload, create } = useDashboards();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const current = dashboards.find((dashboard) => dashboard.id === dashboardId);
  useDocumentTitle(current?.name ?? 'Dashboards');

  async function handleCreate(name: string) {
    const created = await create(name);
    setCreating(false);
    navigate(ROUTES.dashboard(created.id));
  }

  function renderBody() {
    if (status === 'loading') return <StateMessage tone="loading" title="Loading your dashboards" />;
    if (status === 'error') {
      return (
        <StateMessage
          tone="error"
          title="Could not load your dashboards"
          description={error ?? undefined}
          action={<Button onClick={reload}>Try again</Button>}
        />
      );
    }
    if (dashboards.length === 0) {
      return (
        <StateMessage
          tone="empty"
          title="No dashboards yet"
          description="A dashboard holds the counts, trends, and breakdowns you want to watch."
          action={<Button onClick={() => setCreating(true)}>Create your first dashboard</Button>}
        />
      );
    }
    const first = dashboards[0];
    if (!dashboardId && first) return <Navigate to={ROUTES.dashboard(first.id)} replace />;
    if (!current) {
      return (
        <StateMessage
          tone="empty"
          title="Dashboard not found"
          description="It may have been deleted, or the address is wrong."
          action={
            first ? (
              <Link to={ROUTES.dashboard(first.id)} className="text-brand underline underline-offset-2 hover:text-brand-hover">
                Open {first.name}
              </Link>
            ) : undefined
          }
        />
      );
    }
    if (current.widgets.length === 0) {
      return <StateMessage tone="empty" title="This dashboard has no widgets yet" />;
    }
    const colors = seriesColorIndexes(current.widgets);
    return (
      <DashboardQueryProvider key={current.id}>
        <CrosshairProvider>
          <DashboardGrid widgets={current.widgets} renderWidget={(widget) => <WidgetBody widget={widget} colorIndex={colors.get(widget.id) ?? 0} />} />
        </CrosshairProvider>
      </DashboardQueryProvider>
    );
  }

  return (
    <>
      <h1 className="sr-only">Dashboards</h1>
      {renderBody()}
      <CreateDashboardDialog open={creating} onClose={() => setCreating(false)} onCreate={handleCreate} />
    </>
  );
}

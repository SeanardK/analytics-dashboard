import { NavLink } from 'react-router';
import { ROUTES } from '@/constants/routes';
import type { Dashboard } from '@/features/dashboards/types';

export type DashboardTabsViewProps = {
  dashboards: Pick<Dashboard, 'id' | 'name'>[];
  onNew: () => void;
};

const TAB = 'flex items-center whitespace-nowrap border-b-2 border-r border-r-line px-3 text-sm sm:px-4';

export function DashboardTabsView({ dashboards, onNew }: DashboardTabsViewProps) {
  return (
    <nav aria-label="Dashboards" className="flex min-w-0 items-stretch overflow-x-auto">
      {dashboards.map((dashboard) => (
        <NavLink
          key={dashboard.id}
          to={ROUTES.dashboard(dashboard.id)}
          className={({ isActive }) => `${TAB} ${isActive ? 'border-b-brand text-fg' : 'border-b-transparent text-muted hover:text-fg'}`}
        >
          {dashboard.name}
        </NavLink>
      ))}
      <button type="button" onClick={onNew} className={`${TAB} border-b-transparent text-muted hover:text-fg`}>
        + New
      </button>
    </nav>
  );
}

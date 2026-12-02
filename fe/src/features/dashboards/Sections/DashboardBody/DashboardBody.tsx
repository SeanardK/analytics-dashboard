import { useState } from 'react';
import { DashboardEditor } from '@/features/dashboards/Sections/DashboardEditor';
import { DashboardViewer } from '@/features/dashboards/Sections/DashboardViewer';
import type { Dashboard } from '@/features/dashboards/types';

type Mode = { editing: false } | { editing: true; startAdding: boolean };

export function DashboardBody({ dashboard }: { dashboard: Dashboard }) {
  const [mode, setMode] = useState<Mode>({ editing: false });
  if (mode.editing) {
    return <DashboardEditor dashboard={dashboard} startAdding={mode.startAdding} onDone={() => setMode({ editing: false })} />;
  }
  return <DashboardViewer dashboard={dashboard} onEdit={(startAdding) => setMode({ editing: true, startAdding: startAdding === true })} />;
}

import { Button } from '@/components/Button';
import { StateMessage } from '@/components/StateMessage';
import { DashboardCanvas } from '@/features/dashboards/Sections/DashboardCanvas';
import type { Dashboard } from '@/features/dashboards/types';

export function DashboardViewer({ dashboard, onEdit }: { dashboard: Dashboard; onEdit: (startAdding?: boolean) => void }) {
  return (
    <DashboardCanvas
      widgets={dashboard.widgets}
      toolbar={
        <div className="mb-3 flex justify-end sm:mb-4">
          <Button variant="secondary" onClick={() => onEdit()}>
            Edit dashboard
          </Button>
        </div>
      }
      empty={
        <StateMessage
          tone="empty"
          title="This dashboard has no widgets yet"
          description="Add a number, a trend, or a breakdown to start."
          action={<Button onClick={() => onEdit(true)}>Add your first widget</Button>}
        />
      }
    />
  );
}

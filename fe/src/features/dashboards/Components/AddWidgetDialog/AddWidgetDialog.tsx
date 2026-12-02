import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { StateMessage } from '@/components/StateMessage';
import { AddWidgetFields } from '@/features/dashboards/Components/AddWidgetDialog/AddWidgetFields';
import { fetchMeta } from '@/features/dashboards/services/metrics-api';
import type { Widget } from '@/features/dashboards/types';
import { useAsyncData } from '@/hooks/useAsyncData';

export type AddWidgetDialogProps = {
  open: boolean;
  onClose: () => void;
  onAdd: (widget: Widget) => void;
};

function Content({ onClose, onAdd }: Omit<AddWidgetDialogProps, 'open'>) {
  const { state, retry } = useAsyncData('meta', (signal) => fetchMeta(signal));
  if (state.status === 'loading') return <StateMessage compact tone="loading" title="Loading your event types" />;
  if (state.status === 'error') {
    return (
      <StateMessage
        compact
        tone="error"
        title="Could not load your event types"
        description={state.message}
        action={<Button variant="secondary" onClick={retry}>Try again</Button>}
      />
    );
  }
  return <AddWidgetFields types={state.data.types} dimensions={Object.keys(state.data.dimensions).sort()} onClose={onClose} onAdd={onAdd} />;
}

export function AddWidgetDialog({ open, onClose, onAdd }: AddWidgetDialogProps) {
  return (
    <Dialog open={open} title="Add widget" onClose={onClose}>
      <Content onClose={onClose} onAdd={onAdd} />
    </Dialog>
  );
}

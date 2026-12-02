import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { StateMessage } from '@/components/StateMessage';
import { AddFilterFields } from '@/features/dashboards/Components/AddFilterDialog/AddFilterFields';
import type { DimensionFilter } from '@/features/dashboards/query-types';
import { fetchMeta } from '@/features/dashboards/services/metrics-api';
import { useAsyncData } from '@/hooks/useAsyncData';

export type AddFilterDialogProps = {
  open: boolean;
  usedKeys: string[];
  onClose: () => void;
  onAdd: (filter: DimensionFilter) => void;
};

function AddFilterContent({ usedKeys, onClose, onAdd }: Omit<AddFilterDialogProps, 'open'>) {
  const { state, retry } = useAsyncData('meta', (signal) => fetchMeta(signal));
  if (state.status === 'loading') return <StateMessage compact tone="loading" title="Loading filter options" />;
  if (state.status === 'error') {
    return (
      <StateMessage
        compact
        tone="error"
        title="Could not load filter options"
        description={state.message}
        action={<Button variant="secondary" onClick={retry}>Try again</Button>}
      />
    );
  }
  return <AddFilterFields dimensions={state.data.dimensions} usedKeys={usedKeys} onClose={onClose} onAdd={onAdd} />;
}

export function AddFilterDialog({ open, usedKeys, onClose, onAdd }: AddFilterDialogProps) {
  return (
    <Dialog open={open} title="Add filter" onClose={onClose}>
      <AddFilterContent usedKeys={usedKeys} onClose={onClose} onAdd={onAdd} />
    </Dialog>
  );
}

import { useState, type FormEvent } from 'react';
import { Alert } from '@/components/Alert';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { TextField } from '@/components/TextField';

export type CreateDashboardDialogProps = {
  open: boolean;
  onClose: () => void;
  onCreate: (name: string) => Promise<void>;
};

const NAME_MAX = 80;

function CreateForm({ onClose, onCreate }: Pick<CreateDashboardDialogProps, 'onClose' | 'onCreate'>) {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const trimmed = name.trim();
    setFormError(null);
    if (!trimmed) return setError('Enter a name for the dashboard.');
    if (trimmed.length > NAME_MAX) return setError(`Use at most ${NAME_MAX} characters.`);
    setError(null);
    setPending(true);
    try {
      await onCreate(trimmed);
    } catch (caught) {
      setFormError(caught instanceof Error ? caught.message : 'Something went wrong. Try again.');
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {formError && <Alert tone="error">{formError}</Alert>}
      <TextField
        label="Name"
        name="name"
        autoFocus
        autoComplete="off"
        value={name}
        error={error ?? undefined}
        onChange={(event) => setName(event.target.value)}
      />
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" loading={pending}>
          Create dashboard
        </Button>
      </div>
    </form>
  );
}

export function CreateDashboardDialog({ open, onClose, onCreate }: CreateDashboardDialogProps) {
  return (
    <Dialog open={open} title="New dashboard" onClose={onClose}>
      <CreateForm onClose={onClose} onCreate={onCreate} />
    </Dialog>
  );
}

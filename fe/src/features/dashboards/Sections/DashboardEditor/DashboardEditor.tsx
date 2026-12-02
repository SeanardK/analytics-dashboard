import { useRef, useState } from 'react';
import { useBlocker, useNavigate } from 'react-router';
import { Alert } from '@/components/Alert';
import { Button } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { StateMessage } from '@/components/StateMessage';
import { TextField } from '@/components/TextField';
import { ROUTES } from '@/constants/routes';
import { AddWidgetDialog } from '@/features/dashboards/Components/AddWidgetDialog';
import { WidgetEditActions } from '@/features/dashboards/Components/WidgetEditActions';
import { MAX_WIDGETS } from '@/features/dashboards/constants';
import { useDashboardDraft } from '@/features/dashboards/hooks/useDashboardDraft';
import { useDashboards } from '@/features/dashboards/hooks/useDashboards';
import { DashboardCanvas } from '@/features/dashboards/Sections/DashboardCanvas';
import type { Dashboard } from '@/features/dashboards/types';

export type DashboardEditorProps = {
  dashboard: Dashboard;
  startAdding: boolean;
  onDone: () => void;
};

export function DashboardEditor({ dashboard, startAdding, onDone }: DashboardEditorProps) {
  const { save, remove, dashboards } = useDashboards();
  const navigate = useNavigate();
  const { draft, dirty, rename, add, remove: removeWidget, move, resize } = useDashboardDraft(dashboard);
  const [adding, setAdding] = useState(startAdding);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | undefined>();
  const [announcement, setAnnouncement] = useState('');
  const leaving = useRef(false);
  const addButton = useRef<HTMLButtonElement>(null);

  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && !leaving.current && currentLocation.pathname !== nextLocation.pathname);

  async function handleSave() {
    const name = draft.name.trim();
    if (!name) return setNameError('Enter a name for the dashboard.');
    setNameError(undefined);
    setError(null);
    setSaving(true);
    try {
      await save(dashboard.id, { name, widgets: draft.widgets });
      onDone();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong. Try again.');
      setSaving(false);
    }
  }

  async function handleDelete() {
    await remove(dashboard.id);
    leaving.current = true;
    const next = dashboards.find((item) => item.id !== dashboard.id);
    navigate(next ? ROUTES.dashboard(next.id) : ROUTES.home);
  }

  function handleMove(id: string, title: string, delta: -1 | 1) {
    move(id, delta);
    setAnnouncement(`Moved ${title} ${delta < 0 ? 'earlier' : 'later'}`);
    requestAnimationFrame(() => {
      const same = document.getElementById(`move-${id}-${delta < 0 ? 'earlier' : 'later'}`);
      const other = document.getElementById(`move-${id}-${delta < 0 ? 'later' : 'earlier'}`);
      if (same instanceof HTMLButtonElement && !same.disabled) same.focus();
      else other?.focus();
    });
  }

  const toolbar = (
    <div className="mb-3 flex flex-col gap-3 sm:mb-4">
      {error && <Alert tone="error">{error}</Alert>}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <TextField
          label="Dashboard name"
          name="dashboard-name"
          autoComplete="off"
          className="sm:w-72"
          value={draft.name}
          error={nameError}
          onChange={(event) => rename(event.target.value)}
        />
        <div className="flex flex-wrap gap-2 sm:ml-auto">
          <Button ref={addButton} variant="secondary" disabled={draft.widgets.length >= MAX_WIDGETS} onClick={() => setAdding(true)}>
            Add widget
          </Button>
          <Button variant="ghost" onClick={onDone}>
            Cancel
          </Button>
          <Button onClick={handleSave} loading={saving} disabled={!dirty}>
            Save changes
          </Button>
        </div>
      </div>
      <div>
        <Button variant="danger" size="sm" onClick={() => setDeleting(true)}>
          Delete dashboard
        </Button>
      </div>
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </div>
  );

  return (
    <>
      <DashboardCanvas
        widgets={draft.widgets}
        toolbar={toolbar}
        empty={<StateMessage tone="empty" title="No widgets yet" description="Choose Add widget to put a number, a trend, or a breakdown here." />}
        actionsFor={(widget, index, total) => (
          <WidgetEditActions
            widgetId={widget.id}
            title={widget.title}
            index={index}
            total={total}
            width={widget.layout.w}
            onMove={(delta) => handleMove(widget.id, widget.title, delta)}
            onResize={(width) => resize(widget.id, width)}
            onRemove={() => {
              removeWidget(widget.id);
              setAnnouncement(`Removed ${widget.title}`);
              requestAnimationFrame(() => addButton.current?.focus());
            }}
          />
        )}
      />
      <AddWidgetDialog
        open={adding}
        onClose={() => setAdding(false)}
        onAdd={(widget) => {
          add(widget);
          setAnnouncement(`Added ${widget.title}`);
          setAdding(false);
        }}
      />
      <ConfirmDialog
        open={deleting}
        title="Delete dashboard"
        message={`Delete "${dashboard.name}" and all of its widgets? This cannot be undone.`}
        confirmLabel="Delete dashboard"
        onConfirm={handleDelete}
        onCancel={() => setDeleting(false)}
      />
      <ConfirmDialog
        open={blocker.state === 'blocked'}
        title="Discard changes?"
        message="You have unsaved changes to this dashboard."
        confirmLabel="Discard changes"
        cancelLabel="Keep editing"
        onConfirm={() => {
          if (blocker.state === 'blocked') blocker.proceed();
        }}
        onCancel={() => {
          if (blocker.state === 'blocked') blocker.reset();
        }}
      />
    </>
  );
}

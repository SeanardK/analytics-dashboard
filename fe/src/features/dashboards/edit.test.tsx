import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { DEMO_DASHBOARDS, errorBody, signedInHandlers } from '@/test/fixtures';
import { renderApp } from '@/test/render-app';
import { server } from '@/test/server';

type Body = { name: string; widgets: { id: string; kind: string; title: string; interval?: string; dimension?: string; layout: { x: number; y: number; w: number; h: number } }[] };

function captureSave() {
  const saved: { id: string; body: Body }[] = [];
  server.use(
    http.put('/api/dashboards/:id', async ({ request, params }) => {
      const body = (await request.json()) as Body;
      saved.push({ id: String(params.id), body });
      return HttpResponse.json({ id: String(params.id), name: body.name, widgets: body.widgets, updatedAt: '2026-12-02T00:00:00.000Z' });
    }),
    ...signedInHandlers,
  );
  return saved;
}

async function startEditing(path = '/dashboards/d1') {
  const router = renderApp(path);
  await userEvent.click(await screen.findByRole('button', { name: 'Edit dashboard' }));
  return router;
}

const headings = () => screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent);

describe('dashboard editing', () => {
  it('keeps Save disabled until something changes', async () => {
    captureSave();
    await startEditing();
    expect(screen.getByLabelText('Dashboard name')).toHaveValue('Demo overview');
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();
    await userEvent.type(screen.getByLabelText('Dashboard name'), ' 2');
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled();
  });

  it('renames the dashboard, saves, and leaves edit mode with the new tab name', async () => {
    const saved = captureSave();
    await startEditing();
    const name = screen.getByLabelText('Dashboard name');
    await userEvent.clear(name);
    await userEvent.type(name, 'Launch week');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByRole('button', { name: 'Edit dashboard' })).toBeInTheDocument();
    expect(saved[0]?.body.name).toBe('Launch week');
    expect(within(screen.getByRole('navigation', { name: 'Dashboards' })).getByRole('link', { name: 'Launch week' })).toBeInTheDocument();
  });

  it('refuses an empty name', async () => {
    const saved = captureSave();
    await startEditing();
    await userEvent.clear(screen.getByLabelText('Dashboard name'));
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(screen.getByLabelText('Dashboard name')).toHaveAccessibleDescription('Enter a name for the dashboard.');
    expect(saved).toHaveLength(0);
  });

  it('adds a widget with the chosen settings and packs the layout', async () => {
    const saved = captureSave();
    await startEditing();
    await userEvent.click(screen.getByRole('button', { name: 'Add widget' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add widget' });
    await userEvent.type(await within(dialog).findByLabelText('Title'), 'Signups per week');
    await userEvent.selectOptions(within(dialog).getByLabelText('Shows'), 'series');
    await userEvent.selectOptions(within(dialog).getByLabelText('Event type'), 'signup');
    await userEvent.selectOptions(within(dialog).getByLabelText('Interval'), 'week');
    await userEvent.selectOptions(within(dialog).getByLabelText('Width'), '6');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add widget' }));
    expect(await screen.findByRole('region', { name: 'Signups per week' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(saved).toHaveLength(1));
    const added = saved[0]?.body.widgets.find((widget) => widget.title === 'Signups per week');
    expect(added).toMatchObject({ kind: 'series', interval: 'week', layout: { w: 6, h: 4 } });
    expect(added?.id).toMatch(/^w-[0-9a-f]{8}$/);
    expect(saved[0]?.body.widgets).toHaveLength(4);
  });

  it('explains what is missing in the add widget form', async () => {
    captureSave();
    await startEditing();
    await userEvent.click(screen.getByRole('button', { name: 'Add widget' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add widget' });
    await userEvent.selectOptions(await within(dialog).findByLabelText('Shows'), 'breakdown');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add widget' }));
    expect(within(dialog).getByLabelText('Title')).toHaveAccessibleDescription('Enter a title.');
    expect(within(dialog).getByLabelText('Event type')).toHaveAccessibleDescription('Choose an event type.');
    expect(within(dialog).getByLabelText('Dimension')).toHaveAccessibleDescription('Choose a dimension.');
  });

  it('removes a widget and closes the gap', async () => {
    const saved = captureSave();
    await startEditing();
    await userEvent.click(screen.getByRole('button', { name: 'Remove Page views over time' }));
    expect(headings()).toEqual(['Page views', 'Page views by country']);
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(saved).toHaveLength(1));
    expect(saved[0]?.body.widgets.map((widget) => widget.id)).toEqual(['views', 'country']);
    expect(saved[0]?.body.widgets.map((widget) => widget.layout.x)).toEqual([0, 4]);
  });

  it('moves a widget earlier and keeps focus on the same control', async () => {
    const saved = captureSave();
    await startEditing();
    expect(screen.getByRole('button', { name: 'Move Page views earlier' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Move Page views over time earlier' }));
    expect(headings()).toEqual(['Page views over time', 'Page views', 'Page views by country']);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Move Page views over time later' })).toHaveFocus());
    expect(screen.getByRole('status', { name: '' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(saved).toHaveLength(1));
    expect(saved[0]?.body.widgets.map((widget) => widget.id)).toEqual(['trend', 'views', 'country']);
  });

  it('resizes a widget', async () => {
    const saved = captureSave();
    await startEditing();
    await userEvent.selectOptions(screen.getByLabelText('Width of Page views'), '12');
    expect(screen.getByRole('region', { name: 'Page views' })).toHaveClass('md:col-span-12');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(saved).toHaveLength(1));
    expect(saved[0]?.body.widgets[0]?.layout).toMatchObject({ x: 0, y: 0, w: 12 });
  });

  it('keeps editing and shows the reason when saving fails', async () => {
    server.use(http.put('/api/dashboards/:id', () => HttpResponse.json(errorBody('VALIDATION', 'Too many widgets.'), { status: 400 })), ...signedInHandlers);
    await startEditing();
    await userEvent.click(screen.getByRole('button', { name: 'Remove Page views' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Too many widgets.');
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled();
  });

  it('discards changes on Cancel without saving', async () => {
    const saved = captureSave();
    await startEditing();
    await userEvent.click(screen.getByRole('button', { name: 'Remove Page views' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(await screen.findByRole('button', { name: 'Edit dashboard' })).toBeInTheDocument();
    expect(headings()).toContain('Page views');
    expect(saved).toHaveLength(0);
  });

  it('asks before leaving with unsaved changes', async () => {
    captureSave();
    const router = await startEditing();
    await userEvent.click(screen.getByRole('button', { name: 'Remove Page views' }));
    await userEvent.click(within(screen.getByRole('navigation', { name: 'Dashboards' })).getByRole('link', { name: 'Demo empty' }));
    const dialog = await screen.findByRole('dialog', { name: 'Discard changes?' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Keep editing' }));
    expect(router.state.location.pathname).toBe('/dashboards/d1');
    await userEvent.click(within(screen.getByRole('navigation', { name: 'Dashboards' })).getByRole('link', { name: 'Demo empty' }));
    await userEvent.click(within(await screen.findByRole('dialog', { name: 'Discard changes?' })).getByRole('button', { name: 'Discard changes' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/dashboards/d2'));
  });

  it('lets range and filter changes happen while editing without a prompt', async () => {
    captureSave();
    const router = await startEditing();
    await userEvent.click(screen.getByRole('button', { name: 'Remove Page views' }));
    await userEvent.click(screen.getByRole('radio', { name: '7d' }));
    expect(screen.queryByRole('dialog', { name: 'Discard changes?' })).not.toBeInTheDocument();
    expect(router.state.location.search).toBe('?range=7d');
  });

  it('deletes the dashboard after confirmation and opens another one', async () => {
    let deleted = '';
    server.use(
      http.delete('/api/dashboards/:id', ({ params }) => {
        deleted = String(params.id);
        return new HttpResponse(null, { status: 204 });
      }),
      ...signedInHandlers,
    );
    const router = await startEditing();
    await userEvent.click(screen.getByRole('button', { name: 'Remove Page views' }));
    await userEvent.click(screen.getByRole('button', { name: 'Delete dashboard' }));
    const dialog = await screen.findByRole('dialog', { name: 'Delete dashboard' });
    expect(within(dialog).getByText(/Delete "Demo overview" and all of its widgets/)).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete dashboard' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/dashboards/d2'));
    expect(deleted).toBe('d1');
    expect(screen.queryByRole('dialog', { name: 'Discard changes?' })).not.toBeInTheDocument();
    expect(within(screen.getByRole('navigation', { name: 'Dashboards' })).queryByRole('link', { name: 'Demo overview' })).not.toBeInTheDocument();
  });

  it('shows the delete failure inside the dialog', async () => {
    server.use(http.delete('/api/dashboards/:id', () => HttpResponse.json(errorBody('INTERNAL', 'Could not delete.'), { status: 500 })), ...signedInHandlers);
    await startEditing();
    await userEvent.click(screen.getByRole('button', { name: 'Delete dashboard' }));
    const dialog = await screen.findByRole('dialog', { name: 'Delete dashboard' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete dashboard' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Could not delete.');
  });

  it('opens the add widget form straight from an empty dashboard', async () => {
    captureSave();
    renderApp('/dashboards/d2');
    await userEvent.click(await screen.findByRole('button', { name: 'Add your first widget' }));
    expect(await screen.findByRole('dialog', { name: 'Add widget' })).toBeInTheDocument();
    expect(screen.getByLabelText('Dashboard name')).toHaveValue('Demo empty');
  });

  it('says so when there are no event types to chart yet', async () => {
    server.use(http.get('/api/metrics/meta', () => HttpResponse.json({ types: [], dimensions: {} })), ...signedInHandlers);
    renderApp('/dashboards/d2');
    await userEvent.click(await screen.findByRole('button', { name: 'Add your first widget' }));
    expect(await screen.findByText(/There are no events yet/)).toBeInTheDocument();
  });

  it('stops at twenty widgets', async () => {
    const widgets = Array.from({ length: 20 }, (_, index) => ({
      id: `w${index}`,
      kind: 'count',
      title: `Widget ${index}`,
      type: 'page_view',
      agg: 'count',
      layout: { x: (index % 3) * 4, y: Math.floor(index / 3) * 2, w: 4, h: 2 },
    }));
    server.use(http.get('/api/dashboards', () => HttpResponse.json({ dashboards: [{ ...DEMO_DASHBOARDS[0], widgets }] })), ...signedInHandlers);
    await startEditing();
    expect(screen.getByRole('button', { name: 'Add widget' })).toBeDisabled();
  });
});

import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { DEMO_DASHBOARDS, errorBody, signedInHandlers } from '@/test/fixtures';
import { renderApp } from '@/test/render-app';
import { server } from '@/test/server';

describe('dashboards', () => {
  it('opens the first dashboard and lays widgets out by position', async () => {
    server.use(...signedInHandlers);
    const router = renderApp('/');
    expect(await screen.findByRole('heading', { level: 2, name: 'Page views' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/dashboards/d1');

    const titles = screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent);
    expect(titles).toEqual(['Page views', 'Page views over time', 'Page views by country']);

    const trend = screen.getByRole('region', { name: 'Page views over time' });
    expect(trend).toHaveClass('md:col-span-8');
    expect(await within(trend).findByText(/3 points from Nov 1 to Nov 3/)).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Page views by country' })).toHaveClass('md:col-span-4');
  });

  it('marks the open dashboard in the tab bar and switches on click', async () => {
    server.use(...signedInHandlers);
    renderApp('/dashboards/d1');
    const nav = await screen.findByRole('navigation', { name: 'Dashboards' });
    expect(await within(nav).findByRole('link', { name: 'Demo overview' })).toHaveAttribute('aria-current', 'page');
    await userEvent.click(within(nav).getByRole('link', { name: 'Demo empty' }));
    expect(await screen.findByText('This dashboard has no widgets yet')).toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: 'Demo empty' })).toHaveAttribute('aria-current', 'page');
  });

  it('shows a loading state, then the grid', async () => {
    server.use(...signedInHandlers);
    server.use(
      http.get('/api/dashboards', async () => {
        await new Promise((resolve) => setTimeout(resolve, 50));
        return HttpResponse.json({ dashboards: DEMO_DASHBOARDS });
      }),
    );
    renderApp('/dashboards/d1');
    expect(await screen.findByText('Loading your dashboards')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { level: 2, name: 'Page views' })).toBeInTheDocument();
  });

  it('shows an empty state with a way to create the first dashboard', async () => {
    server.use(...signedInHandlers);
    server.use(
      http.get('/api/dashboards', () => HttpResponse.json({ dashboards: [] })),
      http.post('/api/dashboards', async ({ request }) => {
        const body = (await request.json()) as { name: string; widgets: unknown[] };
        return HttpResponse.json({ id: 'new1', name: body.name, widgets: body.widgets, updatedAt: '2026-12-02T00:00:00.000Z' }, { status: 201 });
      }),
    );
    const router = renderApp('/');
    expect(await screen.findByText('No dashboards yet')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Create your first dashboard' }));
    const dialog = await screen.findByRole('dialog', { name: 'New dashboard' });
    await userEvent.type(within(dialog).getByLabelText('Name'), 'Launch week');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Create dashboard' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/dashboards/new1'));
    expect(await screen.findByText('This dashboard has no widgets yet')).toBeInTheDocument();
    expect(within(screen.getByRole('navigation', { name: 'Dashboards' })).getByRole('link', { name: 'Launch week' })).toBeInTheDocument();
  });

  it('asks for a name before creating and shows server errors in the dialog', async () => {
    server.use(...signedInHandlers);
    server.use(http.post('/api/dashboards', () => HttpResponse.json(errorBody('CONFLICT', 'You can keep at most 10 dashboards'), { status: 409 })));
    renderApp('/dashboards/d1');
    await userEvent.click(await screen.findByRole('button', { name: '+ New' }));
    const dialog = await screen.findByRole('dialog', { name: 'New dashboard' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Create dashboard' }));
    expect(within(dialog).getByLabelText('Name')).toHaveAccessibleDescription('Enter a name for the dashboard.');
    await userEvent.type(within(dialog).getByLabelText('Name'), 'One more');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Create dashboard' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('You can keep at most 10 dashboards');
  });

  it('shows an error with a retry that works', async () => {
    server.use(...signedInHandlers);
    let calls = 0;
    server.use(
      http.get('/api/dashboards', () => {
        calls += 1;
        return calls === 1 ? HttpResponse.json(errorBody('INTERNAL', 'Something broke.'), { status: 500 }) : HttpResponse.json({ dashboards: DEMO_DASHBOARDS });
      }),
    );
    renderApp('/dashboards/d1');
    expect(await screen.findByText('Could not load your dashboards')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Something broke.');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { level: 2, name: 'Page views' })).toBeInTheDocument();
  });

  it('says so when the dashboard does not exist and links to a real one', async () => {
    server.use(...signedInHandlers);
    renderApp('/dashboards/missing');
    expect(await screen.findByText('Dashboard not found')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open Demo overview' })).toHaveAttribute('href', '/dashboards/d1');
  });

  it('treats a response with an unknown widget kind as an error, not a crash', async () => {
    server.use(...signedInHandlers);
    server.use(
      http.get('/api/dashboards', () =>
        HttpResponse.json({
          dashboards: [{ id: 'x', name: 'Odd', updatedAt: 't', widgets: [{ id: 'w', kind: 'pie', title: 'T', type: 'a', agg: 'count', layout: { x: 0, y: 0, w: 1, h: 1 } }] }],
        }),
      ),
    );
    renderApp('/');
    expect(await screen.findByText('Could not load your dashboards')).toBeInTheDocument();
  });
});

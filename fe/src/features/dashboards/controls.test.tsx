import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { signedInHandlers } from '@/test/fixtures';
import { renderApp } from '@/test/render-app';
import { server } from '@/test/server';

type Seen = { total: URLSearchParams[]; series: URLSearchParams[]; breakdown: URLSearchParams[] };

function recordRequests(): Seen {
  const seen: Seen = { total: [], series: [], breakdown: [] };
  server.use(
    http.get('/api/metrics/total', ({ request }) => {
      seen.total.push(new URL(request.url).searchParams);
      return HttpResponse.json({ value: 10, previous: { value: 5 }, from: 'a', to: 'b' });
    }),
    http.get('/api/metrics/series', ({ request }) => {
      seen.series.push(new URL(request.url).searchParams);
      return HttpResponse.json({ interval: 'day', points: [{ t: new Date(2026, 10, 1).toISOString(), value: 2 }] });
    }),
    http.get('/api/metrics/breakdown', ({ request }) => {
      seen.breakdown.push(new URL(request.url).searchParams);
      return HttpResponse.json({ dimension: 'country', items: [{ key: 'ID', value: 40 }, { key: 'Other', value: 10 }] });
    }),
    ...signedInHandlers,
  );
  return seen;
}

const days = (params: URLSearchParams) =>
  Math.round((new Date(params.get('to') ?? '').getTime() - new Date(params.get('from') ?? '').getTime()) / 86_400_000);

async function openDashboard(path = '/dashboards/d1') {
  const router = renderApp(path);
  await screen.findByRole('region', { name: 'Dashboard controls' });
  return router;
}

describe('dashboard controls', () => {
  it('starts on 30 days with automatic interval and no filters', async () => {
    recordRequests();
    await openDashboard();
    expect(screen.getByRole('radio', { name: '30d' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Auto' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Hour' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '+ Add filter' })).toBeEnabled();
  });

  it('changes the range, reloads the widgets, and records it in the URL', async () => {
    const seen = recordRequests();
    const router = await openDashboard();
    await waitFor(() => expect(seen.total.length).toBeGreaterThan(0));
    await userEvent.click(screen.getByRole('radio', { name: '7d' }));
    await waitFor(() => expect(seen.total.some((params) => days(params) === 7)).toBe(true));
    expect(router.state.location.search).toBe('?range=7d');
    expect(screen.getByRole('radio', { name: 'Hour' })).toBeEnabled();
    expect(await screen.findAllByText('vs previous 7 days')).not.toHaveLength(0);
  });

  it('drops the hour interval when the range becomes too long', async () => {
    const seen = recordRequests();
    await openDashboard('/dashboards/d1?range=7d&interval=hour');
    expect(screen.getByRole('radio', { name: 'Hour' })).toBeChecked();
    await waitFor(() => expect(seen.series.some((params) => params.get('interval') === 'hour')).toBe(true));
    await userEvent.click(screen.getByRole('radio', { name: '90d' }));
    expect(screen.getByRole('radio', { name: 'Auto' })).toBeChecked();
  });

  it('overrides the chart interval and shows it on the widget', async () => {
    const seen = recordRequests();
    const router = await openDashboard();
    await userEvent.click(screen.getByRole('radio', { name: 'Week' }));
    await waitFor(() => expect(seen.series.some((params) => params.get('interval') === 'week')).toBe(true));
    expect(router.state.location.search).toBe('?interval=week');
    const trend = screen.getByRole('region', { name: 'Page views over time' });
    expect(within(trend).getByText('week')).toBeInTheDocument();
  });

  it('applies a custom range of whole days, end date included', async () => {
    const seen = recordRequests();
    const router = await openDashboard();
    await userEvent.click(screen.getByRole('radio', { name: 'Custom' }));
    const from = screen.getByLabelText('From');
    const to = screen.getByLabelText('To');
    await userEvent.clear(from);
    await userEvent.type(from, '2026-11-01');
    await userEvent.clear(to);
    await userEvent.type(to, '2026-11-10');
    await userEvent.click(screen.getByRole('button', { name: 'Apply range' }));
    await waitFor(() => expect(seen.total.some((params) => days(params) === 10)).toBe(true));
    expect(router.state.location.search).toBe('?range=custom&from=2026-11-01&to=2026-11-10');
  });

  it('explains a reversed or oversized custom range without changing anything', async () => {
    recordRequests();
    const router = await openDashboard();
    await userEvent.click(screen.getByRole('radio', { name: 'Custom' }));
    const from = screen.getByLabelText('From');
    const to = screen.getByLabelText('To');
    await userEvent.clear(from);
    await userEvent.type(from, '2026-11-10');
    await userEvent.clear(to);
    await userEvent.type(to, '2026-11-01');
    await userEvent.click(screen.getByRole('button', { name: 'Apply range' }));
    expect(to).toHaveAccessibleDescription('The start date must not be after the end date.');
    await userEvent.clear(from);
    await userEvent.type(from, '2024-01-01');
    await userEvent.clear(to);
    await userEvent.type(to, '2026-11-01');
    await userEvent.click(screen.getByRole('button', { name: 'Apply range' }));
    expect(to).toHaveAccessibleDescription('Use a range of at most 366 days.');
    expect(router.state.location.search).toBe('');
  });

  it('adds a filter from the dimension and value lists, and sends it to every widget', async () => {
    const seen = recordRequests();
    const router = await openDashboard();
    await userEvent.click(screen.getByRole('button', { name: '+ Add filter' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add filter' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add filter' }));
    expect(within(dialog).getByLabelText('Dimension')).toHaveAccessibleDescription('Choose a dimension.');
    await userEvent.selectOptions(await within(dialog).findByLabelText('Dimension'), 'country');
    await userEvent.selectOptions(within(dialog).getByLabelText('Value'), 'ID');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add filter' }));
    expect(await screen.findByRole('button', { name: 'Remove filter country ID' })).toBeInTheDocument();
    await waitFor(() => {
      expect(seen.total.some((params) => params.getAll('dim').join() === 'country:ID')).toBe(true);
      expect(seen.series.some((params) => params.getAll('dim').join() === 'country:ID')).toBe(true);
      expect(seen.breakdown.some((params) => params.getAll('dim').join() === 'country:ID')).toBe(true);
    });
    expect(router.state.location.search).toBe('?dim=country%3AID');
  });

  it('removes a filter and returns focus to the add button', async () => {
    const seen = recordRequests();
    await openDashboard('/dashboards/d1?dim=country:ID');
    await userEvent.click(await screen.findByRole('button', { name: 'Remove filter country ID' }));
    expect(screen.queryByRole('button', { name: 'Remove filter country ID' })).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('button', { name: '+ Add filter' })).toHaveFocus());
    await waitFor(() => expect(seen.total.at(-1)?.getAll('dim')).toEqual([]));
  });

  it('filters by clicking a breakdown item, but not Other', async () => {
    recordRequests();
    const router = await openDashboard();
    const country = within(await screen.findByRole('region', { name: 'Page views by country' }));
    expect(await country.findByRole('button', { name: /^ID 40/ })).toBeInTheDocument();
    expect(country.queryByRole('button', { name: /Other/ })).not.toBeInTheDocument();
    await userEvent.click(country.getByRole('button', { name: /^ID 40/ }));
    expect(await screen.findByRole('button', { name: 'Remove filter country ID' })).toBeInTheDocument();
    expect(router.state.location.search).toBe('?dim=country%3AID');
  });

  it('stops offering filters at five', async () => {
    recordRequests();
    await openDashboard('/dashboards/d1?dim=a:1&dim=b:1&dim=c:1&dim=d:1&dim=e:1');
    expect(screen.getByRole('button', { name: '+ Add filter' })).toBeDisabled();
  });

  it('shows the filter list failing to load with a retry', async () => {
    recordRequests();
    let calls = 0;
    server.use(
      http.get('/api/metrics/meta', () => {
        calls += 1;
        return calls === 1
          ? HttpResponse.json({ error: { code: 'INTERNAL', message: 'Meta is unavailable.' } }, { status: 500 })
          : HttpResponse.json({ types: [], dimensions: { device: ['mobile'] } });
      }),
    );
    await openDashboard();
    await userEvent.click(screen.getByRole('button', { name: '+ Add filter' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add filter' });
    expect(await within(dialog).findByText('Meta is unavailable.')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Try again' }));
    expect(await within(dialog).findByLabelText('Dimension')).toBeInTheDocument();
  });

  it('keeps each dashboard on its own controls when switching tabs', async () => {
    recordRequests();
    const router = await openDashboard();
    await userEvent.click(screen.getByRole('radio', { name: '7d' }));
    await userEvent.click(within(screen.getByRole('navigation', { name: 'Dashboards' })).getByRole('link', { name: 'Demo empty' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/dashboards/d2'));
    expect(router.state.location.search).toBe('');
  });
});

import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { errorBody, signedInHandlers } from '@/test/fixtures';
import { renderApp } from '@/test/render-app';
import { server } from '@/test/server';

function seriesBody(values: number[]) {
  return {
    interval: 'day',
    points: values.map((value, index) => ({ t: new Date(2026, 10, 1 + index).toISOString(), value })),
  };
}

async function renderTrend() {
  renderApp('/dashboards/d1');
  return within(await screen.findByRole('region', { name: 'Page views over time' }));
}

describe('series widget', () => {
  it('describes the data in text and offers a table', async () => {
    server.use(http.get('/api/metrics/series', () => HttpResponse.json(seriesBody([5, 9, 1]))), ...signedInHandlers);
    const widget = await renderTrend();
    expect(await widget.findByText(/3 points from Nov 1 to Nov 3\. Total 15\. Highest 9 on Nov 2\./)).toBeInTheDocument();
    await userEvent.click(widget.getByText('View as table'));
    const table = widget.getByRole('table', { name: 'Page views over time' });
    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows).toHaveLength(3);
    expect(within(table).getByRole('cell', { name: 'Nov 2' })).toBeInTheDocument();
    expect(within(table).getByRole('cell', { name: '9' })).toBeInTheDocument();
  });

  it('sends interval, time zone, and the metric to the API', async () => {
    let search = new URLSearchParams();
    server.use(...signedInHandlers);
    server.use(
      http.get('/api/metrics/series', ({ request }) => {
        search = new URL(request.url).searchParams;
        return HttpResponse.json(seriesBody([1, 2]));
      }),
    );
    const widget = await renderTrend();
    await widget.findByText(/2 points/);
    expect(search.get('interval')).toBe('day');
    expect(search.get('tz')).toBe(Intl.DateTimeFormat().resolvedOptions().timeZone);
    expect(search.get('type')).toBe('page_view');
  });

  it('shows an empty message when every bucket is zero', async () => {
    server.use(http.get('/api/metrics/series', () => HttpResponse.json(seriesBody([0, 0, 0]))), ...signedInHandlers);
    const widget = await renderTrend();
    expect(await widget.findByText('No events in this range')).toBeInTheDocument();
  });

  it('shows an error and retries', async () => {
    server.use(...signedInHandlers);
    let calls = 0;
    server.use(
      http.get('/api/metrics/series', () => {
        calls += 1;
        return calls === 1 ? HttpResponse.json(errorBody('INTERNAL', 'Series are unavailable.'), { status: 500 }) : HttpResponse.json(seriesBody([3, 4]));
      }),
    );
    const widget = await renderTrend();
    expect(await widget.findByRole('alert')).toHaveTextContent('Series are unavailable.');
    await userEvent.click(widget.getByRole('button', { name: 'Try again' }));
    expect(await widget.findByText(/2 points/)).toBeInTheDocument();
  });
});

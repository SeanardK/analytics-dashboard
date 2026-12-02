import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { errorBody, signedInHandlers } from '@/test/fixtures';
import { renderApp } from '@/test/render-app';
import { server } from '@/test/server';

function totalHandler(value: number, previous: number) {
  return http.get('/api/metrics/total', () => HttpResponse.json({ value, previous: { value: previous }, from: 'a', to: 'b' }));
}

async function renderPageViews() {
  renderApp('/dashboards/d1');
  return within(await screen.findByRole('region', { name: 'Page views' }));
}

describe('count widget', () => {
  it('shows the total and the change against the previous period', async () => {
    server.use(totalHandler(12066, 9411), ...signedInHandlers);
    const widget = await renderPageViews();
    expect(await widget.findByText('12,066')).toBeInTheDocument();
    expect(widget.getByText('28.2%')).toBeInTheDocument();
    expect(widget.getByText('Up')).toBeInTheDocument();
    expect(widget.getByText('vs previous 30 days')).toBeInTheDocument();
  });

  it('names a drop in words, not only color', async () => {
    server.use(totalHandler(80, 100), ...signedInHandlers);
    const widget = await renderPageViews();
    expect(await widget.findByText('20.0%')).toBeInTheDocument();
    expect(widget.getByText('Down')).toBeInTheDocument();
  });

  it('says so when there is nothing to compare with', async () => {
    server.use(totalHandler(5, 0), ...signedInHandlers);
    const widget = await renderPageViews();
    expect(await widget.findByText('No data in the previous period')).toBeInTheDocument();
  });

  it('shows zero without a change when both periods are empty', async () => {
    server.use(totalHandler(0, 0), ...signedInHandlers);
    const widget = await renderPageViews();
    expect(await widget.findByText('0')).toBeInTheDocument();
    expect(widget.getByText('No change')).toBeInTheDocument();
  });

  it('asks the API for the widget metric over the selected range', async () => {
    let search = new URLSearchParams();
    server.use(...signedInHandlers);
    server.use(
      http.get('/api/metrics/total', ({ request }) => {
        search = new URL(request.url).searchParams;
        return HttpResponse.json({ value: 1, previous: { value: 1 }, from: 'a', to: 'b' });
      }),
    );
    const widget = await renderPageViews();
    await widget.findByText('1');
    expect(search.get('type')).toBe('page_view');
    expect(search.get('agg')).toBe('count');
    const days = (new Date(search.get('to') ?? '').getTime() - new Date(search.get('from') ?? '').getTime()) / 86_400_000;
    expect(Math.round(days)).toBe(30);
    expect(search.getAll('dim')).toEqual([]);
  });

  it('shows an error inside the widget and retries', async () => {
    server.use(...signedInHandlers);
    let calls = 0;
    server.use(
      http.get('/api/metrics/total', () => {
        calls += 1;
        return calls === 1
          ? HttpResponse.json(errorBody('INTERNAL', 'Metrics are unavailable.'), { status: 500 })
          : HttpResponse.json({ value: 7, previous: { value: 7 }, from: 'a', to: 'b' });
      }),
    );
    const widget = await renderPageViews();
    expect(await widget.findByRole('alert')).toHaveTextContent('Metrics are unavailable.');
    await userEvent.click(widget.getByRole('button', { name: 'Try again' }));
    expect(await widget.findByText('7')).toBeInTheDocument();
  });
});

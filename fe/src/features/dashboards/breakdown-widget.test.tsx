import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { errorBody, signedInHandlers } from '@/test/fixtures';
import { renderApp } from '@/test/render-app';
import { server } from '@/test/server';

const COUNTRIES = {
  dimension: 'country',
  items: [
    { key: 'Indonesia', value: 4859 },
    { key: 'Singapore', value: 1441 },
    { key: 'Other', value: 958 },
  ],
};

async function renderCountry() {
  renderApp('/dashboards/d1');
  return within(await screen.findByRole('region', { name: 'Page views by country' }));
}

describe('breakdown widget', () => {
  it('lists the top items with grouped numbers', async () => {
    server.use(http.get('/api/metrics/breakdown', () => HttpResponse.json(COUNTRIES)), ...signedInHandlers);
    const widget = await renderCountry();
    const list = await widget.findByRole('list', { name: 'Page views by country, by country' });
    const rows = within(list).getAllByRole('listitem');
    expect(rows.map((row) => row.textContent)).toEqual(['Indonesia 4,859, filter by country', 'Singapore 1,441, filter by country', 'Other 958']);
  });

  it('scales each bar against the largest value', async () => {
    server.use(http.get('/api/metrics/breakdown', () => HttpResponse.json(COUNTRIES)), ...signedInHandlers);
    const widget = await renderCountry();
    const rows = await widget.findAllByRole('listitem');
    const widths = rows.map((row) => row.querySelector<HTMLElement>('[aria-hidden="true"]')?.style.width);
    expect(widths[0]).toBe('100%');
    expect(Number.parseFloat(widths[1] ?? '0')).toBeCloseTo((1441 / 4859) * 100, 3);
  });

  it('asks the API for the widget dimension with a limit', async () => {
    let search = new URLSearchParams();
    server.use(...signedInHandlers);
    server.use(
      http.get('/api/metrics/breakdown', ({ request }) => {
        search = new URL(request.url).searchParams;
        return HttpResponse.json(COUNTRIES);
      }),
    );
    const widget = await renderCountry();
    await widget.findByRole('list');
    expect(search.get('dimension')).toBe('country');
    expect(search.get('limit')).toBe('6');
    expect(search.get('type')).toBe('page_view');
  });

  it('shows an empty message when nothing was counted', async () => {
    server.use(http.get('/api/metrics/breakdown', () => HttpResponse.json({ dimension: 'country', items: [] })), ...signedInHandlers);
    const widget = await renderCountry();
    expect(await widget.findByText('No events in this range')).toBeInTheDocument();
  });

  it('shows an error and retries', async () => {
    server.use(...signedInHandlers);
    let calls = 0;
    server.use(
      http.get('/api/metrics/breakdown', () => {
        calls += 1;
        return calls === 1 ? HttpResponse.json(errorBody('INTERNAL', 'Breakdown is unavailable.'), { status: 500 }) : HttpResponse.json(COUNTRIES);
      }),
    );
    const widget = await renderCountry();
    expect(await widget.findByRole('alert')).toHaveTextContent('Breakdown is unavailable.');
    await userEvent.click(widget.getByRole('button', { name: 'Try again' }));
    expect(await widget.findByRole('list')).toBeInTheDocument();
  });
});

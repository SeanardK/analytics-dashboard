import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { insertFixture } from '../../shared/testing/events.js';
import { signUp } from '../../shared/testing/session.js';
import { startTestApp, stopTestApp, type TestContext } from '../../shared/testing/testApp.js';

describe('filters, time zones, and meta', () => {
  let ctx: TestContext;
  let token: string;
  let userId: string;

  const get = (path: string, query: string, auth: string | null = token) => {
    const req = request(ctx.app).get(`/api/metrics/${path}?${query}`);
    return auth ? req.set('Authorization', `Bearer ${auth}`) : req;
  };
  const range = 'from=2026-11-10T00:00:00Z&to=2026-11-20T00:00:00Z&type=page_view';
  const at = '2026-11-12T10:00:00Z';

  beforeAll(async () => {
    ctx = await startTestApp();
  });

  beforeEach(async () => {
    await ctx.db.collection('users').deleteMany({});
    await ctx.db.collection('events').deleteMany({});
    ({ token, id: userId } = await signUp(ctx.app, 'ana@example.test'));
    await insertFixture(ctx.db, userId, [
      { at, dimensions: { country: 'ID', device: 'mobile' } },
      { at, dimensions: { country: 'ID', device: 'mobile' } },
      { at, dimensions: { country: 'ID', device: 'desktop' } },
      { at, dimensions: { country: 'US', device: 'mobile' } },
      { at, dimensions: { device: 'mobile' } },
    ]);
  });

  afterAll(async () => {
    await stopTestApp(ctx.db);
  });

  it('filters the total by one dimension', async () => {
    expect((await get('total', `${range}&dim=country:ID`)).body.value).toBe(3);
    expect((await get('total', range)).body.value).toBe(5);
  });

  it('combines repeated filters with AND', async () => {
    const res = await get('total', `${range}&dim=country:ID&dim=device:mobile`);
    expect(res.body.value).toBe(2);
  });

  it('applies the same filter to series and breakdown', async () => {
    const series = await get('series', `${range}&interval=day&dim=device:desktop`);
    expect(series.body.points.reduce((sum: number, p: { value: number }) => sum + p.value, 0)).toBe(1);
    const breakdown = await get('breakdown', `${range}&dimension=country&dim=device:mobile`);
    expect(breakdown.body.items).toEqual([
      { key: 'ID', value: 2 },
      { key: '(none)', value: 1 },
      { key: 'US', value: 1 },
    ]);
  });

  it('matches values literally, so operator text finds nothing and does no harm', async () => {
    const res = await get('total', `${range}&dim=country:${encodeURIComponent('{"$ne":"ID"}')}`);
    expect(res.status).toBe(200);
    expect(res.body.value).toBe(0);
  });

  it.each([
    ['no colon', 'dim=country'],
    ['empty value', 'dim=country:'],
    ['empty key', 'dim=:ID'],
    ['bad key', 'dim=Country:ID'],
    ['operator key', 'dim=$where:1'],
    ['duplicate key', 'dim=country:ID&dim=country:US'],
    ['six filters', 'dim=a:1&dim=b:1&dim=c:1&dim=d:1&dim=e:1&dim=f:1'],
    ['long value', `dim=country:${'x'.repeat(65)}`],
  ])('rejects %s', async (_name, dim) => {
    const res = await get('total', `${range}&${dim}`);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION');
  });

  it('buckets days in the requested time zone', async () => {
    await ctx.db.collection('events').deleteMany({});
    await insertFixture(ctx.db, userId, [
      { at: '2026-11-10T16:30:00Z' },
      { at: '2026-11-10T17:30:00Z' },
    ]);
    const res = await get(
      'series',
      'from=2026-11-10T00:00:00Z&to=2026-11-12T00:00:00Z&type=page_view&interval=day&tz=Asia/Jakarta',
    );
    expect(res.status).toBe(200);
    const nonZero = res.body.points.filter((p: { value: number }) => p.value > 0);
    expect(nonZero).toEqual([
      { t: '2026-11-09T17:00:00.000Z', value: 1 },
      { t: '2026-11-10T17:00:00.000Z', value: 1 },
    ]);
  });

  it('follows daylight saving shifts for day buckets', async () => {
    await ctx.db.collection('events').deleteMany({});
    const res = await get(
      'series',
      'from=2026-03-28T00:00:00Z&to=2026-04-01T00:00:00Z&type=page_view&interval=day&tz=Europe/Berlin',
    );
    const starts = res.body.points.map((p: { t: string }) => p.t);
    expect(starts).toEqual([
      '2026-03-27T23:00:00.000Z',
      '2026-03-28T23:00:00.000Z',
      '2026-03-29T22:00:00.000Z',
      '2026-03-30T22:00:00.000Z',
      '2026-03-31T22:00:00.000Z',
    ]);
  });

  it('rejects an unknown time zone', async () => {
    const res = await get('series', `${range}&interval=day&tz=Mars/Base`);
    expect(res.status).toBe(400);
    expect(res.body.error.details.map((d: { path: string }) => d.path)).toContain('tz');
  });

  it('lists types and dimension values for this user only', async () => {
    await insertFixture(ctx.db, userId, [{ type: 'signup', at: new Date().toISOString(), dimensions: { plan: 'pro' } }]);
    const other = await signUp(ctx.app, 'bob@example.test');
    await insertFixture(ctx.db, other.id, [
      { type: 'secret_type', at: new Date().toISOString(), dimensions: { secret: 'value' } },
    ]);
    await ctx.db
      .collection('events')
      .updateMany({ type: 'page_view' }, { $set: { occurredAt: new Date() } });
    const res = await get('meta', '');
    expect(res.status).toBe(200);
    expect(res.body.types).toEqual(['page_view', 'signup']);
    expect(res.body.dimensions).toEqual({
      country: ['ID', 'US'],
      device: ['desktop', 'mobile'],
      plan: ['pro'],
    });
  });

  it('caps meta values at 50 per key', async () => {
    const many = Array.from({ length: 60 }, (_, i) => ({
      at: new Date().toISOString(),
      dimensions: { page: `p${String(i).padStart(2, '0')}` },
    }));
    await insertFixture(ctx.db, userId, many);
    const res = await get('meta', '');
    expect(res.body.dimensions.page).toHaveLength(50);
  });

  it('requires a token for meta', async () => {
    expect((await get('meta', '', null)).status).toBe(401);
  });
});

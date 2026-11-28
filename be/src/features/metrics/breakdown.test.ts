import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { insertFixture } from '../../shared/testing/events.js';
import { signUp } from '../../shared/testing/session.js';
import { startTestApp, stopTestApp, type TestContext } from '../../shared/testing/testApp.js';

describe('GET /api/metrics/breakdown', () => {
  let ctx: TestContext;
  let token: string;
  let userId: string;

  const get = (query: Record<string, string>, auth: string | null = token) => {
    const req = request(ctx.app).get('/api/metrics/breakdown').query(query);
    return auth ? req.set('Authorization', `Bearer ${auth}`) : req;
  };
  const base = { from: '2026-11-10T00:00:00Z', to: '2026-11-20T00:00:00Z', type: 'page_view', dimension: 'country' };
  const at = '2026-11-12T10:00:00Z';
  const country = (value: string, n: number) =>
    Array.from({ length: n }, () => ({ at, dimensions: { country: value } }));

  beforeAll(async () => {
    ctx = await startTestApp();
  });

  beforeEach(async () => {
    await ctx.db.collection('users').deleteMany({});
    await ctx.db.collection('events').deleteMany({});
    ({ token, id: userId } = await signUp(ctx.app, 'ana@example.test'));
  });

  afterAll(async () => {
    await stopTestApp(ctx.db);
  });

  it('requires a token', async () => {
    expect((await get(base, null)).status).toBe(401);
  });

  it('ranks values by count and breaks ties by key', async () => {
    await insertFixture(ctx.db, userId, [...country('ID', 3), ...country('US', 5), ...country('DE', 3)]);
    const res = await get(base);
    expect(res.status).toBe(200);
    expect(res.body.dimension).toBe('country');
    expect(res.body.items).toEqual([
      { key: 'US', value: 5 },
      { key: 'DE', value: 3 },
      { key: 'ID', value: 3 },
    ]);
  });

  it('sums values per key', async () => {
    await insertFixture(ctx.db, userId, [
      { type: 'purchase', value: 10.5, at, dimensions: { plan: 'pro' } },
      { type: 'purchase', value: 20.25, at, dimensions: { plan: 'pro' } },
      { type: 'purchase', value: 9, at, dimensions: { plan: 'free' } },
    ]);
    const res = await get({ ...base, type: 'purchase', dimension: 'plan', agg: 'sum' });
    expect(res.body.items).toEqual([
      { key: 'pro', value: 30.75 },
      { key: 'free', value: 9 },
    ]);
  });

  it('groups events without the dimension under (none)', async () => {
    await insertFixture(ctx.db, userId, [...country('ID', 2), { at }, { at, dimensions: { device: 'mobile' } }]);
    const res = await get(base);
    expect(res.body.items).toEqual([
      { key: '(none)', value: 2 },
      { key: 'ID', value: 2 },
    ]);
  });

  it('merges everything past the limit into Other', async () => {
    await insertFixture(ctx.db, userId, [
      ...country('A', 6),
      ...country('B', 5),
      ...country('C', 4),
      ...country('D', 3),
      ...country('E', 2),
    ]);
    const res = await get({ ...base, limit: '2' });
    expect(res.body.items).toEqual([
      { key: 'A', value: 6 },
      { key: 'B', value: 5 },
      { key: 'Other', value: 9 },
    ]);
  });

  it('adds no Other row when everything fits', async () => {
    await insertFixture(ctx.db, userId, [...country('A', 2), ...country('B', 1)]);
    const res = await get({ ...base, limit: '2' });
    expect(res.body.items.map((i: { key: string }) => i.key)).toEqual(['A', 'B']);
  });

  it('respects the range edges and the type', async () => {
    await insertFixture(ctx.db, userId, [
      { at: '2026-11-09T23:59:59Z', dimensions: { country: 'ID' } },
      { at: '2026-11-20T00:00:00Z', dimensions: { country: 'ID' } },
      { type: 'signup', at, dimensions: { country: 'ID' } },
      { at, dimensions: { country: 'US' } },
    ]);
    const res = await get(base);
    expect(res.body.items).toEqual([{ key: 'US', value: 1 }]);
  });

  it('returns an empty list when nothing matches', async () => {
    const res = await get(base);
    expect(res.body.items).toEqual([]);
  });

  it('never mixes in another user', async () => {
    const other = await signUp(ctx.app, 'bob@example.test');
    await insertFixture(ctx.db, other.id, country('ID', 4));
    await insertFixture(ctx.db, userId, country('US', 1));
    expect((await get(base)).body.items).toEqual([{ key: 'US', value: 1 }]);
  });

  it.each([
    ['missing dimension', { from: base.from, to: base.to, type: 'a' }, 'dimension'],
    ['operator in dimension', { ...base, dimension: '$where' }, 'dimension'],
    ['dotted dimension', { ...base, dimension: 'a.b' }, 'dimension'],
    ['limit zero', { ...base, limit: '0' }, 'limit'],
    ['limit above 25', { ...base, limit: '26' }, 'limit'],
    ['limit not a number', { ...base, limit: 'many' }, 'limit'],
  ])('rejects %s', async (_name, query, path) => {
    const res = await get(query);
    expect(res.status).toBe(400);
    expect(res.body.error.details.map((d: { path: string }) => d.path)).toContain(path);
  });
});

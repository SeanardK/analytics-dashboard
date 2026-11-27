import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { insertFixture } from '../../shared/testing/events.js';
import { signUp } from '../../shared/testing/session.js';
import { startTestApp, stopTestApp, type TestContext } from '../../shared/testing/testApp.js';

describe('GET /api/metrics/total', () => {
  let ctx: TestContext;
  let token: string;
  let userId: string;

  const get = (query: Record<string, string>, auth: string | null = token) => {
    const req = request(ctx.app).get('/api/metrics/total').query(query);
    return auth ? req.set('Authorization', `Bearer ${auth}`) : req;
  };
  const range = { from: '2026-11-10T00:00:00Z', to: '2026-11-20T00:00:00Z' };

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

  it('requires a token and does not run the pipeline without one', async () => {
    const res = await get({ ...range, type: 'page_view' }, null);
    expect(res.status).toBe(401);
  });

  it('counts events in range with from inclusive and to exclusive', async () => {
    await insertFixture(ctx.db, userId, [
      { at: '2026-11-09T23:59:59Z' },
      { at: '2026-11-10T00:00:00Z' },
      { at: '2026-11-15T12:00:00Z' },
      { at: '2026-11-19T23:59:59Z' },
      { at: '2026-11-20T00:00:00Z' },
    ]);
    const res = await get({ ...range, type: 'page_view' });
    expect(res.status).toBe(200);
    expect(res.body.value).toBe(3);
    expect(res.body.from).toBe('2026-11-10T00:00:00.000Z');
  });

  it('sums values with two decimals and ignores other types', async () => {
    await insertFixture(ctx.db, userId, [
      { type: 'purchase', value: 10.1, at: '2026-11-11T00:00:00Z' },
      { type: 'purchase', value: 20.2, at: '2026-11-12T00:00:00Z' },
      { type: 'purchase', value: 0.15, at: '2026-11-13T00:00:00Z' },
      { type: 'page_view', value: 999, at: '2026-11-13T00:00:00Z' },
    ]);
    const res = await get({ ...range, type: 'purchase', agg: 'sum' });
    expect(res.body.value).toBe(30.45);
    const count = await get({ ...range, type: 'purchase', agg: 'count' });
    expect(count.body.value).toBe(3);
  });

  it('reports the previous period of equal length', async () => {
    await insertFixture(ctx.db, userId, [
      { at: '2026-10-31T00:00:00Z' },
      { at: '2026-11-01T00:00:00Z' },
      { at: '2026-11-09T23:00:00Z' },
      { at: '2026-11-12T00:00:00Z' },
    ]);
    const res = await get({ ...range, type: 'page_view' });
    expect(res.body.value).toBe(1);
    expect(res.body.previous.value).toBe(3);
  });

  it('returns zero for an empty range', async () => {
    const res = await get({ ...range, type: 'page_view' });
    expect(res.body.value).toBe(0);
    expect(res.body.previous).toEqual({ value: 0 });
  });

  it('never counts another user data', async () => {
    const other = await signUp(ctx.app, 'bob@example.test');
    await insertFixture(ctx.db, other.id, [{ at: '2026-11-12T00:00:00Z' }, { at: '2026-11-13T00:00:00Z' }]);
    await insertFixture(ctx.db, userId, [{ at: '2026-11-12T00:00:00Z' }]);
    expect((await get({ ...range, type: 'page_view' })).body.value).toBe(1);
    expect((await get({ ...range, type: 'page_view' }, other.token)).body.value).toBe(2);
  });

  it.each([
    ['missing type', { ...range }, 'type'],
    ['missing from', { to: range.to, type: 'a' }, 'from'],
    ['bad date', { from: 'last week', to: range.to, type: 'a' }, 'from'],
    ['from after to', { from: range.to, to: range.from, type: 'a' }, 'to'],
    ['from equals to', { from: range.from, to: range.from, type: 'a' }, 'to'],
    ['range over 366 days', { from: '2025-01-01T00:00:00Z', to: '2026-11-20T00:00:00Z', type: 'a' }, 'to'],
    ['unknown agg', { ...range, type: 'a', agg: 'avg' }, 'agg'],
    ['unknown parameter', { ...range, type: 'a', limit: '5' }, ''],
  ])('rejects %s', async (_name, query, path) => {
    const res = await get(query as Record<string, string>);
    expect(res.status).toBe(400);
    expect(res.body.error.details.map((d: { path: string }) => d.path)).toContain(path);
  });

  it('treats operator style input as plain invalid text', async () => {
    const res = await request(ctx.app)
      .get('/api/metrics/total?type[$ne]=x&from=2026-11-10T00:00:00Z&to=2026-11-20T00:00:00Z')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(400);
  });
});

import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { insertFixture } from '../../shared/testing/events.js';
import { signUp } from '../../shared/testing/session.js';
import { startTestApp, stopTestApp, type TestContext } from '../../shared/testing/testApp.js';

describe('GET /api/metrics/series', () => {
  let ctx: TestContext;
  let token: string;
  let userId: string;

  const get = (query: Record<string, string>, auth: string | null = token) => {
    const req = request(ctx.app).get('/api/metrics/series').query(query);
    return auth ? req.set('Authorization', `Bearer ${auth}`) : req;
  };
  const days = { from: '2026-11-10T00:00:00Z', to: '2026-11-15T00:00:00Z', type: 'page_view', interval: 'day' };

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
    expect((await get(days, null)).status).toBe(401);
  });

  it('returns one point per day, with zeros for empty days', async () => {
    await insertFixture(ctx.db, userId, [
      { at: '2026-11-10T01:00:00Z' },
      { at: '2026-11-10T23:00:00Z' },
      { at: '2026-11-12T12:00:00Z' },
      { at: '2026-11-14T23:59:59Z' },
      { at: '2026-11-15T00:00:00Z' },
    ]);
    const res = await get(days);
    expect(res.status).toBe(200);
    expect(res.body.interval).toBe('day');
    expect(res.body.points).toEqual([
      { t: '2026-11-10T00:00:00.000Z', value: 2 },
      { t: '2026-11-11T00:00:00.000Z', value: 0 },
      { t: '2026-11-12T00:00:00.000Z', value: 1 },
      { t: '2026-11-13T00:00:00.000Z', value: 0 },
      { t: '2026-11-14T00:00:00.000Z', value: 1 },
    ]);
  });

  it('returns only zeros for a range without data', async () => {
    const res = await get(days);
    expect(res.body.points).toHaveLength(5);
    expect(res.body.points.every((p: { value: number }) => p.value === 0)).toBe(true);
  });

  it('buckets by hour', async () => {
    await insertFixture(ctx.db, userId, [
      { at: '2026-11-10T00:10:00Z' },
      { at: '2026-11-10T00:50:00Z' },
      { at: '2026-11-10T02:00:00Z' },
    ]);
    const res = await get({ ...days, to: '2026-11-10T04:00:00Z', interval: 'hour' });
    expect(res.body.points.map((p: { value: number }) => p.value)).toEqual([2, 0, 1, 0]);
  });

  it('starts weeks on Monday and keeps a partial first bucket', async () => {
    await insertFixture(ctx.db, userId, [
      { at: '2026-11-11T10:00:00Z' },
      { at: '2026-11-16T10:00:00Z' },
      { at: '2026-11-22T10:00:00Z' },
    ]);
    const res = await get({
      ...days,
      from: '2026-11-11T00:00:00Z',
      to: '2026-11-23T00:00:00Z',
      interval: 'week',
    });
    expect(res.body.points).toEqual([
      { t: '2026-11-09T00:00:00.000Z', value: 1 },
      { t: '2026-11-16T00:00:00.000Z', value: 2 },
    ]);
  });

  it('buckets by calendar month', async () => {
    await insertFixture(ctx.db, userId, [
      { at: '2026-09-30T23:00:00Z' },
      { at: '2026-10-01T00:00:00Z' },
      { at: '2026-12-15T00:00:00Z' },
    ]);
    const res = await get({
      ...days,
      from: '2026-09-01T00:00:00Z',
      to: '2027-01-01T00:00:00Z',
      interval: 'month',
    });
    expect(res.body.points.map((p: { t: string; value: number }) => [p.t.slice(0, 7), p.value])).toEqual([
      ['2026-09', 1],
      ['2026-10', 1],
      ['2026-11', 0],
      ['2026-12', 1],
    ]);
  });

  it('sums values per bucket', async () => {
    await insertFixture(ctx.db, userId, [
      { type: 'purchase', value: 10.5, at: '2026-11-10T10:00:00Z' },
      { type: 'purchase', value: 4.25, at: '2026-11-10T11:00:00Z' },
      { type: 'purchase', value: 3, at: '2026-11-11T11:00:00Z' },
    ]);
    const res = await get({ ...days, type: 'purchase', agg: 'sum' });
    expect(res.body.points.slice(0, 2).map((p: { value: number }) => p.value)).toEqual([14.75, 3]);
  });

  it('handles a one year daily range with one point per day', async () => {
    const res = await get({ ...days, from: '2025-11-20T00:00:00Z', to: '2026-11-20T00:00:00Z' });
    expect(res.status).toBe(200);
    expect(res.body.points).toHaveLength(365);
  });

  it('never mixes in another user', async () => {
    const other = await signUp(ctx.app, 'bob@example.test');
    await insertFixture(ctx.db, other.id, [{ at: '2026-11-10T10:00:00Z' }]);
    const res = await get(days);
    expect(res.body.points.every((p: { value: number }) => p.value === 0)).toBe(true);
  });

  it.each([
    ['missing interval', { from: days.from, to: days.to, type: 'a' }, 'interval'],
    ['bad interval', { ...days, interval: 'minute' }, 'interval'],
    ['hourly over 7 days', { ...days, to: '2026-11-20T00:00:00Z', interval: 'hour' }, 'interval'],
    ['from after to', { ...days, from: days.to, to: days.from }, 'to'],
  ])('rejects %s', async (_name, query, path) => {
    const res = await get(query);
    expect(res.status).toBe(400);
    expect(res.body.error.details.map((d: { path: string }) => d.path)).toContain(path);
  });
});

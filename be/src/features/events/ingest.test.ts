import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { signUp } from '../../shared/testing/session.js';
import { startTestApp, stopTestApp, type TestContext } from '../../shared/testing/testApp.js';

describe('POST /api/events', () => {
  let ctx: TestContext;
  let token: string;
  let userId: string;

  const post = (body: unknown, auth = token) =>
    request(ctx.app).post('/api/events').set('Authorization', `Bearer ${auth}`).send(body as object);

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

  it('rejects calls without a token before touching the handler', async () => {
    const res = await request(ctx.app).post('/api/events').send({ type: 'page_view' });
    expect(res.status).toBe(401);
    expect(await ctx.db.collection('events').countDocuments()).toBe(0);
  });

  it('rejects a bad token', async () => {
    const res = await post({ type: 'page_view' }, 'bad.token.value');
    expect(res.status).toBe(401);
    expect(await ctx.db.collection('events').countDocuments()).toBe(0);
  });

  it('stores one event with defaults and the owner from the token', async () => {
    const res = await post({ type: 'page_view', dimensions: { country: 'ID' } });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ accepted: 1 });
    const stored = await ctx.db.collection('events').findOne({});
    expect(stored?.value).toBe(1);
    expect(stored?.ownerId.toHexString()).toBe(userId);
    expect(stored?.dimensions).toEqual({ country: 'ID' });
    expect(Math.abs(stored?.occurredAt.getTime() - Date.now())).toBeLessThan(5000);
  });

  it('stores a batch with explicit times and values', async () => {
    const res = await post({
      events: [
        { type: 'purchase', value: 49.5, occurredAt: '2026-11-01T10:00:00Z' },
        { type: 'purchase', value: 10, occurredAt: '2026-11-01T11:00:00+07:00' },
      ],
    });
    expect(res.body).toEqual({ accepted: 2 });
    const docs = await ctx.db.collection('events').find({}).sort({ occurredAt: 1 }).toArray();
    expect(docs[0]?.occurredAt.toISOString()).toBe('2026-11-01T04:00:00.000Z');
    expect(docs[1]?.value).toBe(49.5);
  });

  it('does not let the body choose the owner', async () => {
    const res = await post({ type: 'page_view', ownerId: '64b7f0f0f0f0f0f0f0f0f0f0' });
    expect(res.status).toBe(400);
  });

  it('rejects the whole batch when one event is bad and names the index', async () => {
    const res = await post({
      events: [{ type: 'page_view' }, { type: 'page_view' }, { type: 'Bad Type' }],
    });
    expect(res.status).toBe(400);
    expect(res.body.error.details.map((d: { path: string }) => d.path)).toContain('events.2.type');
    expect(await ctx.db.collection('events').countDocuments()).toBe(0);
  });

  it.each([
    ['uppercase type', { type: 'PageView' }, 'type'],
    ['empty type', { type: '' }, 'type'],
    ['missing type', {}, 'type'],
    ['long type', { type: 'a'.repeat(65) }, 'type'],
    ['string value', { type: 'a', value: '5' }, 'value'],
    ['huge value', { type: 'a', value: 1e15 }, 'value'],
    ['bad time', { type: 'a', occurredAt: 'yesterday' }, 'occurredAt'],
    ['future time', { type: 'a', occurredAt: new Date(Date.now() + 3_600_000).toISOString() }, 'occurredAt'],
    ['ancient time', { type: 'a', occurredAt: '2020-01-01T00:00:00Z' }, 'occurredAt'],
    ['object dimension value', { type: 'a', dimensions: { country: { $ne: 1 } } }, 'dimensions.country'],
    ['operator key', { type: 'a', dimensions: { '$where': 'x' } }, 'dimensions.$where'],
    ['dotted key', { type: 'a', dimensions: { 'a.b': 'x' } }, 'dimensions.a.b'],
    ['long dimension value', { type: 'a', dimensions: { country: 'x'.repeat(65) } }, 'dimensions.country'],
  ])('rejects %s', async (_name, body, path) => {
    const res = await post(body);
    expect(res.status).toBe(400);
    expect(res.body.error.details.map((d: { path: string }) => d.path)).toContain(path);
    expect(await ctx.db.collection('events').countDocuments()).toBe(0);
  });

  it('rejects more than 10 dimensions', async () => {
    const dimensions = Object.fromEntries(Array.from({ length: 11 }, (_, i) => [`k${i}`, 'v']));
    const res = await post({ type: 'a', dimensions });
    expect(res.status).toBe(400);
  });

  it('rejects an empty batch and one over 500', async () => {
    expect((await post({ events: [] })).status).toBe(400);
    const tooMany = Array.from({ length: 501 }, () => ({ type: 'a' }));
    expect((await post({ events: tooMany })).status).toBe(400);
    const exact = Array.from({ length: 500 }, () => ({ type: 'a' }));
    const ok = await post({ events: exact });
    expect(ok.status).toBe(201);
    expect(ok.body.accepted).toBe(500);
  });

  it('rate limits ingest per client', async () => {
    const limited = await startTestApp({ ingestRateLimit: 2 });
    const statuses: number[] = [];
    for (let i = 0; i < 4; i += 1) {
      const res = await request(limited.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send({ type: 'a' });
      statuses.push(res.status);
    }
    expect(statuses).toEqual([201, 201, 429, 429]);
  });
});

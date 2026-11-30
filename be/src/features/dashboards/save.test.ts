import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { signUp } from '../../shared/testing/session.js';
import { startTestApp, stopTestApp, type TestContext } from '../../shared/testing/testApp.js';

const layout = { x: 0, y: 0, w: 4, h: 2 };
const count = { id: 'w1', kind: 'count', title: 'Views', type: 'page_view', layout };
const series = { id: 'w2', kind: 'series', title: 'Views per day', type: 'page_view', interval: 'day', layout: { ...layout, y: 2 } };
const breakdown = { id: 'w3', kind: 'breakdown', title: 'By country', type: 'page_view', dimension: 'country', layout: { ...layout, y: 4 } };

describe('saving dashboards', () => {
  let ctx: TestContext;
  let token: string;
  let other: string;

  const send = (method: 'post' | 'put' | 'delete', path: string, body?: unknown, auth: string | null = token) => {
    const req = request(ctx.app)[method](path);
    const authed = auth ? req.set('Authorization', `Bearer ${auth}`) : req;
    return body === undefined ? authed : authed.send(body as object);
  };

  beforeAll(async () => {
    ctx = await startTestApp();
  });

  beforeEach(async () => {
    await ctx.db.collection('users').deleteMany({});
    await ctx.db.collection('dashboards').deleteMany({});
    token = (await signUp(ctx.app, 'ana@example.test')).token;
    other = (await signUp(ctx.app, 'bob@example.test')).token;
  });

  afterAll(async () => {
    await stopTestApp(ctx.db);
  });

  it('requires a token on every write', async () => {
    const body = { name: 'Main', widgets: [] };
    expect((await send('post', '/api/dashboards', body, null)).status).toBe(401);
    expect((await send('put', '/api/dashboards/64b7f0f0f0f0f0f0f0f0f0f0', body, null)).status).toBe(401);
    expect((await send('delete', '/api/dashboards/64b7f0f0f0f0f0f0f0f0f0f0', undefined, null)).status).toBe(401);
    expect(await ctx.db.collection('dashboards').countDocuments()).toBe(0);
  });

  it('creates a dashboard with all widget kinds and defaults agg to count', async () => {
    const res = await send('post', '/api/dashboards', { name: ' Overview ', widgets: [count, series, breakdown] });
    expect(res.status).toBe(201);
    expect(res.body.name).toBe('Overview');
    expect(res.body.widgets).toHaveLength(3);
    expect(res.body.widgets.every((w: { agg: string }) => w.agg === 'count')).toBe(true);
    expect(typeof res.body.id).toBe('string');
    const stored = await ctx.db.collection('dashboards').findOne({});
    expect(stored?.ownerId).toBeDefined();
  });

  it('replaces name and widgets on update and bumps updatedAt', async () => {
    const created = await send('post', '/api/dashboards', { name: 'Main', widgets: [count] });
    await new Promise((resolve) => setTimeout(resolve, 15));
    const res = await send('put', `/api/dashboards/${created.body.id}`, { name: 'Renamed', widgets: [series] });
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Renamed');
    expect(res.body.widgets.map((w: { id: string }) => w.id)).toEqual(['w2']);
    expect(res.body.updatedAt > created.body.updatedAt).toBe(true);
  });

  it('answers 404 when updating or deleting another user dashboard, and leaves it intact', async () => {
    const created = await send('post', '/api/dashboards', { name: 'Main', widgets: [count] });
    const put = await send('put', `/api/dashboards/${created.body.id}`, { name: 'Hijack', widgets: [] }, other);
    expect(put.status).toBe(404);
    const del = await send('delete', `/api/dashboards/${created.body.id}`, undefined, other);
    expect(del.status).toBe(404);
    const stored = await ctx.db.collection('dashboards').findOne({});
    expect(stored?.name).toBe('Main');
  });

  it('deletes an own dashboard', async () => {
    const created = await send('post', '/api/dashboards', { name: 'Main', widgets: [] });
    expect((await send('delete', `/api/dashboards/${created.body.id}`)).status).toBe(204);
    expect(await ctx.db.collection('dashboards').countDocuments()).toBe(0);
    expect((await send('delete', `/api/dashboards/${created.body.id}`)).status).toBe(404);
  });

  it('answers 404 for a malformed id', async () => {
    expect((await send('put', '/api/dashboards/not-an-id', { name: 'x', widgets: [] })).status).toBe(404);
    expect((await send('delete', '/api/dashboards/not-an-id')).status).toBe(404);
  });

  it('limits a user to 10 dashboards without touching others', async () => {
    for (let i = 0; i < 10; i += 1) {
      expect((await send('post', '/api/dashboards', { name: `D${i}`, widgets: [] })).status).toBe(201);
    }
    const res = await send('post', '/api/dashboards', { name: 'One too many', widgets: [] });
    expect(res.status).toBe(409);
    expect((await send('post', '/api/dashboards', { name: 'Other user', widgets: [] }, other)).status).toBe(201);
  });

  it.each([
    ['empty name', { name: '  ', widgets: [] }, 'name'],
    ['long name', { name: 'x'.repeat(81), widgets: [] }, 'name'],
    ['missing widgets', { name: 'Main' }, 'widgets'],
    ['21 widgets', { name: 'Main', widgets: Array.from({ length: 21 }, (_, i) => ({ ...count, id: `w${i}` })) }, 'widgets'],
    ['duplicate widget ids', { name: 'Main', widgets: [count, { ...series, id: 'w1' }] }, 'widgets.1.id'],
    ['unknown kind', { name: 'Main', widgets: [{ ...count, kind: 'pie' }] }, 'widgets.0.kind'],
    ['series without interval', { name: 'Main', widgets: [{ ...series, interval: undefined }] }, 'widgets.0.interval'],
    ['breakdown without dimension', { name: 'Main', widgets: [{ ...breakdown, dimension: undefined }] }, 'widgets.0.dimension'],
    ['count with an interval', { name: 'Main', widgets: [{ ...count, interval: 'day' }] }, 'widgets.0'],
    ['bad widget id', { name: 'Main', widgets: [{ ...count, id: 'a b' }] }, 'widgets.0.id'],
    ['bad layout width', { name: 'Main', widgets: [{ ...count, layout: { ...layout, w: 13 } }] }, 'widgets.0.layout.w'],
    ['fractional layout', { name: 'Main', widgets: [{ ...count, layout: { ...layout, x: 1.5 } }] }, 'widgets.0.layout.x'],
    ['extra field', { name: 'Main', widgets: [], ownerId: 'x' }, ''],
  ])('rejects %s', async (_name, body, path) => {
    const res = await send('post', '/api/dashboards', body);
    expect(res.status).toBe(400);
    expect(res.body.error.details.map((d: { path: string }) => d.path)).toContain(path);
    expect(await ctx.db.collection('dashboards').countDocuments()).toBe(0);
  });
});

import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { signUp } from '../../shared/testing/session.js';
import { startTestApp, stopTestApp, type TestContext } from '../../shared/testing/testApp.js';

const layout = { x: 0, y: 0, w: 4, h: 2 };
const widget = { id: 'w1', kind: 'count', title: 'Views', type: 'page_view', layout };

describe('loading dashboards', () => {
  let ctx: TestContext;
  let token: string;
  let other: string;

  const get = (path: string, auth: string | null = token) => {
    const req = request(ctx.app).get(path);
    return auth ? req.set('Authorization', `Bearer ${auth}`) : req;
  };
  const create = (name: string, auth = token) =>
    request(ctx.app)
      .post('/api/dashboards')
      .set('Authorization', `Bearer ${auth}`)
      .send({ name, widgets: [widget] });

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

  it('requires a token', async () => {
    expect((await get('/api/dashboards', null)).status).toBe(401);
    expect((await get('/api/dashboards/64b7f0f0f0f0f0f0f0f0f0f0', null)).status).toBe(401);
  });

  it('returns an empty list for a new user', async () => {
    const res = await get('/api/dashboards');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ dashboards: [] });
  });

  it('lists only own dashboards, most recently changed first', async () => {
    const first = await create('First');
    await new Promise((resolve) => setTimeout(resolve, 15));
    await create('Second');
    await create('Bob board', other);
    await new Promise((resolve) => setTimeout(resolve, 15));
    await request(ctx.app)
      .put(`/api/dashboards/${first.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'First edited', widgets: [widget] });
    const res = await get('/api/dashboards');
    expect(res.body.dashboards.map((d: { name: string }) => d.name)).toEqual(['First edited', 'Second']);
  });

  it('returns one dashboard with its widgets in saved form', async () => {
    const created = await create('Main');
    const res = await get(`/api/dashboards/${created.body.id}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual(created.body);
    expect(res.body.widgets[0]).toEqual({ ...widget, agg: 'count' });
  });

  it('answers 404 for another user dashboard, a missing one, and a malformed id', async () => {
    const created = await create('Main');
    expect((await get(`/api/dashboards/${created.body.id}`, other)).status).toBe(404);
    expect((await get('/api/dashboards/64b7f0f0f0f0f0f0f0f0f0f0')).status).toBe(404);
    expect((await get('/api/dashboards/nope')).status).toBe(404);
  });
});

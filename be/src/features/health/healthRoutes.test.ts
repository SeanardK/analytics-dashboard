import express from 'express';
import request from 'supertest';
import type { Db } from 'mongodb';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { errorHandler, notFoundHandler } from '../../shared/http/errorHandler.js';
import { startTestApp, stopTestApp, type TestContext } from '../../shared/testing/testApp.js';
import { healthRoutes } from './healthRoutes.js';

describe('health and error envelope', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await startTestApp();
  });

  afterAll(async () => {
    await stopTestApp(ctx.db);
  });

  it('reports ok when the database answers', async () => {
    const res = await request(ctx.app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('answers 503 in the error envelope when the database is down', async () => {
    const broken = { command: vi.fn().mockRejectedValue(new Error('connect ECONNREFUSED 10.0.0.5')) };
    const app = express();
    app.use('/api', healthRoutes(broken as unknown as Db));
    app.use(notFoundHandler);
    app.use(errorHandler);
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(503);
    expect(res.body).toEqual({ error: { code: 'UNAVAILABLE', message: 'Database is not reachable' } });
    expect(JSON.stringify(res.body)).not.toContain('10.0.0.5');
  });

  it('answers unknown routes with a 404 envelope', async () => {
    const res = await request(ctx.app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('answers malformed json with a 400 envelope', async () => {
    const res = await request(ctx.app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{"a":');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION');
  });

  it('answers an oversized body with 413', async () => {
    const res = await request(ctx.app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ blob: 'x'.repeat(200_000) }));
    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });

  it('hides internal error details', async () => {
    const app = express();
    app.get('/boom', () => {
      throw new Error('secret stack detail');
    });
    app.use(errorHandler);
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const res = await request(app).get('/boom');
    spy.mockRestore();
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: { code: 'INTERNAL', message: 'Something went wrong' } });
  });

  it('sends security headers and hides express', async () => {
    const res = await request(ctx.app).get('/api/health');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });
});

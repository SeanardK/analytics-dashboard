import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { startTestApp, stopTestApp, type TestContext } from '../../shared/testing/testApp.js';

const good = { email: 'ana@example.test', password: 'long-enough-password' };

describe('POST /api/auth/register', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await startTestApp();
  });

  beforeEach(async () => {
    await ctx.db.collection('users').deleteMany({});
  });

  afterAll(async () => {
    await stopTestApp(ctx.db);
  });

  it('creates an account and never returns the hash', async () => {
    const res = await request(ctx.app).post('/api/auth/register').send(good);
    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe(good.email);
    expect(typeof res.body.user.id).toBe('string');
    expect(JSON.stringify(res.body)).not.toMatch(/hash|password/i);
    const stored = await ctx.db.collection('users').findOne({ email: good.email });
    expect(stored?.passwordHash).toMatch(/^\$2[aby]\$/);
    expect(stored?.passwordHash).not.toContain(good.password);
  });

  it('normalises the email', async () => {
    const res = await request(ctx.app)
      .post('/api/auth/register')
      .send({ ...good, email: '  Ana@Example.TEST ' });
    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe('ana@example.test');
  });

  it('rejects a duplicate email with 409', async () => {
    await request(ctx.app).post('/api/auth/register').send(good);
    const res = await request(ctx.app)
      .post('/api/auth/register')
      .send({ ...good, email: 'ANA@example.test' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('lets only one of two simultaneous registrations win', async () => {
    const results = await Promise.all([
      request(ctx.app).post('/api/auth/register').send(good),
      request(ctx.app).post('/api/auth/register').send(good),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await ctx.db.collection('users').countDocuments()).toBe(1);
  });

  it.each([
    ['bad email', { email: 'nope', password: good.password }, 'email'],
    ['short password', { email: good.email, password: 'short' }, 'password'],
    ['password over 72 bytes', { email: good.email, password: 'x'.repeat(73) }, 'password'],
    ['missing fields', {}, 'email'],
    ['extra field', { ...good, role: 'admin' }, ''],
  ])('rejects %s with 400', async (_name, body, path) => {
    const res = await request(ctx.app).post('/api/auth/register').send(body);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION');
    expect(res.body.error.details.map((d: { path: string }) => d.path)).toContain(path);
    expect(await ctx.db.collection('users').countDocuments()).toBe(0);
  });

  it('rate limits repeated attempts', async () => {
    const limited = await startTestApp({ authRateLimit: 3 });
    const statuses: number[] = [];
    for (let i = 0; i < 5; i += 1) {
      const res = await request(limited.app).post('/api/auth/register').send({ email: 'bad' });
      statuses.push(res.status);
    }
    expect(statuses).toEqual([400, 400, 400, 429, 429]);
  });
});

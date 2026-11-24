import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { env } from '../../shared/config/env.js';
import { startTestApp, stopTestApp, type TestContext } from '../../shared/testing/testApp.js';

const account = { email: 'ana@example.test', password: 'long-enough-password' };

describe('login and me', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await startTestApp();
  });

  beforeEach(async () => {
    await ctx.db.collection('users').deleteMany({});
    await ctx.db.collection('refreshTokens').deleteMany({});
    await request(ctx.app).post('/api/auth/register').send(account);
  });

  afterAll(async () => {
    await stopTestApp(ctx.db);
  });

  it('signs in and sets a locked down refresh cookie', async () => {
    const res = await request(ctx.app).post('/api/auth/login').send(account);
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(account.email);
    expect(res.body.expiresIn).toBe(env().ACCESS_TTL_SECONDS);
    expect(res.body.refreshToken).toBeUndefined();
    const cookie = String(res.headers['set-cookie']);
    expect(cookie).toMatch(/refresh_token=/);
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Strict/);
    expect(cookie).toMatch(/Path=\/api\/auth/);
  });

  it('stores only a hash of the refresh token', async () => {
    const res = await request(ctx.app).post('/api/auth/login').send(account);
    const raw = /refresh_token=([^;]+)/.exec(String(res.headers['set-cookie']))?.[1] ?? '';
    const stored = await ctx.db.collection('refreshTokens').findOne({});
    expect(raw.length).toBeGreaterThan(30);
    expect(JSON.stringify(stored)).not.toContain(raw);
  });

  it('answers the same for a wrong password and an unknown email', async () => {
    const wrong = await request(ctx.app)
      .post('/api/auth/login')
      .send({ ...account, password: 'not-the-password' });
    const unknown = await request(ctx.app)
      .post('/api/auth/login')
      .send({ email: 'ghost@example.test', password: 'whatever-password' });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body).toEqual(unknown.body);
    expect(wrong.headers['set-cookie']).toBeUndefined();
  });

  it('rejects malformed login bodies', async () => {
    const res = await request(ctx.app).post('/api/auth/login').send({ email: 'x' });
    expect(res.status).toBe(400);
  });

  it('returns the profile for a valid access token', async () => {
    const login = await request(ctx.app).post('/api/auth/login').send(account);
    const res = await request(ctx.app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${login.body.accessToken}`);
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(account.email);
  });

  it.each([
    ['no header', undefined],
    ['wrong scheme', 'Basic abc'],
    ['garbage token', 'Bearer not.a.jwt'],
  ])('rejects /me with %s', async (_name, header) => {
    const req = request(ctx.app).get('/api/auth/me');
    const res = await (header ? req.set('Authorization', header) : req);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('rejects an expired token', async () => {
    const login = await request(ctx.app).post('/api/auth/login').send(account);
    const sub = (jwt.decode(login.body.accessToken) as { sub: string }).sub;
    const expired = jwt.sign({}, env().JWT_ACCESS_SECRET, {
      subject: sub,
      expiresIn: -10,
    });
    const res = await request(ctx.app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expired}`);
    expect(res.status).toBe(401);
  });

  it('rejects a token signed with another secret and an alg none token', async () => {
    const sub = (await ctx.db.collection('users').findOne({}))?._id.toHexString() ?? '';
    const forged = jwt.sign({}, 'a-different-secret-with-32-characters!', { subject: sub });
    const none = `${Buffer.from('{"alg":"none","typ":"JWT"}').toString('base64url')}.${Buffer.from(JSON.stringify({ sub })).toString('base64url')}.`;
    for (const token of [forged, none]) {
      const res = await request(ctx.app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(401);
    }
  });

  it('rejects a token for a deleted user', async () => {
    const login = await request(ctx.app).post('/api/auth/login').send(account);
    await ctx.db.collection('users').deleteMany({});
    const res = await request(ctx.app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${login.body.accessToken}`);
    expect(res.status).toBe(401);
  });
});

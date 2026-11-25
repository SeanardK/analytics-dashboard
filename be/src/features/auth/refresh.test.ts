import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { startTestApp, stopTestApp, type TestContext } from '../../shared/testing/testApp.js';

const account = { email: 'ana@example.test', password: 'long-enough-password' };

function cookieOf(res: request.Response): string {
  const raw = String(res.headers['set-cookie']);
  return /refresh_token=[^;]*/.exec(raw)?.[0] ?? '';
}

describe('refresh rotation and logout', () => {
  let ctx: TestContext;

  async function signIn(): Promise<request.Response> {
    return request(ctx.app).post('/api/auth/login').send(account);
  }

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

  it('issues a new access token and a different refresh cookie', async () => {
    const login = await signIn();
    const res = await request(ctx.app)
      .post('/api/auth/refresh')
      .set('Cookie', cookieOf(login));
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(account.email);
    const me = await request(ctx.app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${res.body.accessToken}`);
    expect(me.status).toBe(200);
    expect(cookieOf(res)).not.toBe('');
    expect(cookieOf(res)).not.toBe(cookieOf(login));
  });

  it('keeps one family across several rotations', async () => {
    let cookie = cookieOf(await signIn());
    for (let i = 0; i < 3; i += 1) {
      const res = await request(ctx.app).post('/api/auth/refresh').set('Cookie', cookie);
      expect(res.status).toBe(200);
      cookie = cookieOf(res);
    }
    const families = await ctx.db.collection('refreshTokens').distinct('family');
    expect(families).toHaveLength(1);
  });

  it('rejects the old token after rotation and revokes the whole family', async () => {
    const first = cookieOf(await signIn());
    const rotated = await request(ctx.app).post('/api/auth/refresh').set('Cookie', first);
    const second = cookieOf(rotated);

    const replay = await request(ctx.app).post('/api/auth/refresh').set('Cookie', first);
    expect(replay.status).toBe(401);

    const afterTheft = await request(ctx.app).post('/api/auth/refresh').set('Cookie', second);
    expect(afterTheft.status).toBe(401);
    expect(await ctx.db.collection('refreshTokens').countDocuments()).toBe(0);
  });

  it('lets only one of two simultaneous refreshes succeed', async () => {
    const cookie = cookieOf(await signIn());
    const results = await Promise.all([
      request(ctx.app).post('/api/auth/refresh').set('Cookie', cookie),
      request(ctx.app).post('/api/auth/refresh').set('Cookie', cookie),
    ]);
    const statuses = results.map((r) => r.status);
    expect(statuses.filter((s) => s === 200).length).toBeLessThanOrEqual(1);
    expect(statuses).toContain(401);
  });

  it('does not touch other sign ins when one family is revoked', async () => {
    const phone = cookieOf(await signIn());
    const laptop = cookieOf(await signIn());
    await request(ctx.app).post('/api/auth/logout').set('Cookie', phone);
    const res = await request(ctx.app).post('/api/auth/refresh').set('Cookie', laptop);
    expect(res.status).toBe(200);
  });

  it('rejects missing, unknown, and expired refresh tokens', async () => {
    const none = await request(ctx.app).post('/api/auth/refresh');
    expect(none.status).toBe(401);
    const unknown = await request(ctx.app)
      .post('/api/auth/refresh')
      .set('Cookie', 'refresh_token=nothing-stored-here');
    expect(unknown.status).toBe(401);

    const cookie = cookieOf(await signIn());
    await ctx.db
      .collection('refreshTokens')
      .updateMany({}, { $set: { expiresAt: new Date(Date.now() - 1000) } });
    const expired = await request(ctx.app).post('/api/auth/refresh').set('Cookie', cookie);
    expect(expired.status).toBe(401);
  });

  it('rejects a refresh whose user no longer exists', async () => {
    const cookie = cookieOf(await signIn());
    await ctx.db.collection('users').deleteMany({});
    const res = await request(ctx.app).post('/api/auth/refresh').set('Cookie', cookie);
    expect(res.status).toBe(401);
  });

  it('rejects a foreign origin and accepts the app origin', async () => {
    const cookie = cookieOf(await signIn());
    const foreign = await request(ctx.app)
      .post('/api/auth/refresh')
      .set('Cookie', cookie)
      .set('Origin', 'https://evil.example');
    expect(foreign.status).toBe(403);
    const own = await request(ctx.app)
      .post('/api/auth/refresh')
      .set('Cookie', cookie)
      .set('Origin', 'http://localhost:4700');
    expect(own.status).toBe(200);
  });

  it('logs out: revokes the token, clears the cookie, stays quiet without one', async () => {
    const cookie = cookieOf(await signIn());
    const out = await request(ctx.app).post('/api/auth/logout').set('Cookie', cookie);
    expect(out.status).toBe(204);
    expect(String(out.headers['set-cookie'])).toMatch(/refresh_token=;/);
    const after = await request(ctx.app).post('/api/auth/refresh').set('Cookie', cookie);
    expect(after.status).toBe(401);
    const anon = await request(ctx.app).post('/api/auth/logout');
    expect(anon.status).toBe(204);
  });

  it('blocks logout from a foreign origin', async () => {
    const cookie = cookieOf(await signIn());
    const res = await request(ctx.app)
      .post('/api/auth/logout')
      .set('Cookie', cookie)
      .set('Origin', 'https://evil.example');
    expect(res.status).toBe(403);
    const still = await request(ctx.app).post('/api/auth/refresh').set('Cookie', cookie);
    expect(still.status).toBe(200);
  });
});

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { startTestApp, stopTestApp, type TestContext } from '../../shared/testing/testApp.js';
import { generateDemoEvents } from './demoData.js';
import { seedDemo } from './seed.js';

const now = new Date('2026-11-27T10:00:00Z');

describe('generateDemoEvents', () => {
  const events = generateDemoEvents(now, 60);

  it('is reproducible for the same seed and differs for another', () => {
    const again = generateDemoEvents(now, 60);
    expect(again.length).toBe(events.length);
    expect(again[100]).toEqual(events[100]);
    expect(generateDemoEvents(now, 60, 7).length).not.toBe(events.length);
  });

  it('covers the last 60 days and never the future', () => {
    const times = events.map((e) => e.occurredAt.getTime());
    expect(Math.max(...times)).toBeLessThanOrEqual(now.getTime());
    expect(Math.min(...times)).toBeGreaterThanOrEqual(Date.UTC(2026, 8, 29));
  });

  it('has realistic proportions: more views than signups than purchases', () => {
    const count = (type: string) => events.filter((e) => e.type === type).length;
    expect(count('page_view')).toBeGreaterThan(15_000);
    expect(count('signup')).toBeGreaterThan(count('purchase'));
    expect(count('purchase')).toBeGreaterThan(50);
  });

  it('only uses dimension keys and values the ingest rules allow', () => {
    for (const event of events.slice(0, 2000)) {
      for (const [key, value] of Object.entries(event.dimensions)) {
        expect(key).toMatch(/^[a-z][a-z0-9_]{0,31}$/);
        expect(value.length).toBeLessThanOrEqual(64);
      }
    }
  });

  it('gives purchases a positive amount', () => {
    for (const event of events.filter((e) => e.type === 'purchase')) {
      expect(event.value).toBeGreaterThan(0);
    }
  });
});

describe('seedDemo', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await startTestApp();
  });

  beforeEach(async () => {
    await ctx.db.collection('users').deleteMany({});
    await ctx.db.collection('events').deleteMany({});
    await ctx.db.collection('dashboards').deleteMany({});
  });

  afterAll(async () => {
    await stopTestApp(ctx.db);
  });

  it('creates the demo account that can sign in and marks every event as demo', async () => {
    const result = await seedDemo(ctx.db, {
      email: 'demo@example.test',
      password: 'demo-password-123',
      now,
      days: 7,
    });
    const stored = await ctx.db.collection('events').countDocuments({ demo: true });
    expect(stored).toBe(result.events);
    expect(await ctx.db.collection('events').countDocuments({ demo: { $ne: true } })).toBe(0);
    const login = await request(ctx.app)
      .post('/api/auth/login')
      .send({ email: 'demo@example.test', password: 'demo-password-123' });
    expect(login.status).toBe(200);
  });

  it('is repeatable: a second run replaces the demo events and keeps the account', async () => {
    const options = { email: 'demo@example.test', password: 'demo-password-123', now, days: 7 };
    const first = await seedDemo(ctx.db, options);
    const second = await seedDemo(ctx.db, options);
    expect(second.userId).toBe(first.userId);
    expect(await ctx.db.collection('events').countDocuments()).toBe(first.events);
    expect(await ctx.db.collection('users').countDocuments()).toBe(1);
  });

  it('creates one demo dashboard and does not duplicate it on a rerun', async () => {
    const options = { email: 'demo@example.test', password: 'demo-password-123', now, days: 7 };
    await seedDemo(ctx.db, options);
    await seedDemo(ctx.db, options);
    const dashboards = await ctx.db.collection('dashboards').find({}).toArray();
    expect(dashboards).toHaveLength(1);
    expect(dashboards[0]?.name).toBe('Demo overview');
    expect(dashboards[0]?.widgets.length).toBeGreaterThan(5);
  });

  it('leaves real events of the same account alone', async () => {
    const options = { email: 'demo@example.test', password: 'demo-password-123', now, days: 7 };
    const first = await seedDemo(ctx.db, options);
    const { ObjectId } = await import('mongodb');
    await ctx.db.collection('events').insertOne({
      ownerId: new ObjectId(first.userId),
      type: 'real_event',
      value: 1,
      dimensions: {},
      occurredAt: now,
      receivedAt: now,
    });
    await seedDemo(ctx.db, options);
    expect(await ctx.db.collection('events').countDocuments({ type: 'real_event' })).toBe(1);
  });
});

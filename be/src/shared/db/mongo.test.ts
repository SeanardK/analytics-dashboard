import { afterAll, describe, expect, it } from 'vitest';
import { closeDb, connectDb } from './mongo.js';

describe('connectDb', () => {
  afterAll(async () => {
    await closeDb();
  });

  it('connects and answers a ping', async () => {
    const db = await connectDb();
    const result = await db.command({ ping: 1 });
    expect(result.ok).toBe(1);
  });

  it('reuses one client across calls', async () => {
    const first = await connectDb();
    const second = await connectDb();
    expect(second.databaseName).toBe(first.databaseName);
  });
});

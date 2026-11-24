import type { Express } from 'express';
import type { Db } from 'mongodb';
import { createApp, type AppOptions } from '../../app.js';
import { ensureIndexes } from '../db/indexes.js';
import { closeDb, connectDb } from '../db/mongo.js';

export interface TestContext {
  app: Express;
  db: Db;
}

export async function startTestApp(options?: AppOptions): Promise<TestContext> {
  const db = await connectDb();
  await ensureIndexes(db);
  return { app: createApp(db, options), db };
}

export async function stopTestApp(db: Db): Promise<void> {
  await db.dropDatabase();
  await closeDb();
}

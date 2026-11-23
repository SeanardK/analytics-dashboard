import type { Express } from 'express';
import type { Db } from 'mongodb';
import { createApp } from '../../app.js';
import { closeDb, connectDb } from '../db/mongo.js';

export interface TestContext {
  app: Express;
  db: Db;
}

export async function startTestApp(): Promise<TestContext> {
  const db = await connectDb();
  return { app: createApp(db), db };
}

export async function stopTestApp(db: Db): Promise<void> {
  await db.dropDatabase();
  await closeDb();
}

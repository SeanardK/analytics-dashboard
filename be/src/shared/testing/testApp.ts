import type { Server } from 'node:http';
import type { Db } from 'mongodb';
import { createApp, type AppOptions } from '../../app.js';
import { ensureIndexes } from '../db/indexes.js';
import { closeDb, connectDb } from '../db/mongo.js';

export interface TestContext {
  app: Server;
  db: Db;
}

const servers = new Set<Server>();

export async function startTestApp(options?: AppOptions): Promise<TestContext> {
  const db = await connectDb();
  await ensureIndexes(db);
  const server = createApp(db, options).listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  servers.add(server);
  return { app: server, db };
}

export async function stopTestApp(db: Db): Promise<void> {
  for (const server of servers) {
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
  servers.clear();
  await db.dropDatabase();
  await closeDb();
}

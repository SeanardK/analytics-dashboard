import { MongoClient, type Db } from 'mongodb';
import { env } from '../config/env.js';

let client: MongoClient | undefined;

export async function connectDb(): Promise<Db> {
  const { MONGO_URL, MONGO_DB } = env();
  client ??= new MongoClient(MONGO_URL, { serverSelectionTimeoutMS: 5000 });
  await client.connect();
  return client.db(MONGO_DB);
}

export async function closeDb(): Promise<void> {
  await client?.close();
  client = undefined;
}

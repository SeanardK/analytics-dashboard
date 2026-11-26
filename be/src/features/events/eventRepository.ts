import { ObjectId, type Collection, type Db } from 'mongodb';
import type { EventInput } from './eventSchemas.js';

export interface EventDoc {
  _id: ObjectId;
  ownerId: ObjectId;
  type: string;
  value: number;
  dimensions: Record<string, string>;
  occurredAt: Date;
  receivedAt: Date;
  demo?: true;
}

export function eventsCollection(db: Db): Collection<EventDoc> {
  return db.collection<EventDoc>('events');
}

export async function insertEvents(db: Db, ownerId: string, events: EventInput[]): Promise<number> {
  const owner = new ObjectId(ownerId);
  const receivedAt = new Date();
  const docs: EventDoc[] = events.map((event) => ({
    _id: new ObjectId(),
    ownerId: owner,
    type: event.type,
    value: event.value,
    dimensions: event.dimensions,
    occurredAt: event.occurredAt,
    receivedAt,
  }));
  const result = await eventsCollection(db).insertMany(docs, { ordered: false });
  return result.insertedCount;
}

export async function ensureEventIndexes(db: Db): Promise<void> {
  const events = eventsCollection(db);
  await events.createIndex({ ownerId: 1, occurredAt: 1 });
  await events.createIndex({ ownerId: 1, type: 1, occurredAt: 1 });
  await events.createIndex({ ownerId: 1, demo: 1 }, { sparse: true });
}

import { ObjectId, type Db } from 'mongodb';

export interface SeedEvent {
  type?: string;
  value?: number;
  at: string;
  dimensions?: Record<string, string>;
}

export async function insertFixture(db: Db, ownerId: string, events: SeedEvent[]): Promise<void> {
  await db.collection('events').insertMany(
    events.map((event) => ({
      ownerId: new ObjectId(ownerId),
      type: event.type ?? 'page_view',
      value: event.value ?? 1,
      dimensions: event.dimensions ?? {},
      occurredAt: new Date(event.at),
      receivedAt: new Date(),
    })),
  );
}

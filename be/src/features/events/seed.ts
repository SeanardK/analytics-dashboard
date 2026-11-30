import bcrypt from 'bcryptjs';
import { ObjectId, type Db } from 'mongodb';
import { env } from '../../shared/config/env.js';
import { dashboardsCollection, insertDashboard } from '../dashboards/dashboardRepository.js';
import { DEMO_DASHBOARD_NAME, demoDashboard } from '../dashboards/demoDashboard.js';
import { findUserByEmail, insertUser } from '../auth/userRepository.js';
import { generateDemoEvents } from './demoData.js';
import { eventsCollection, type EventDoc } from './eventRepository.js';

export interface SeedOptions {
  email: string;
  password: string;
  now?: Date;
  days?: number;
}

export interface SeedResult {
  userId: string;
  events: number;
}

const CHUNK = 5000;

export async function seedDemo(db: Db, options: SeedOptions): Promise<SeedResult> {
  const now = options.now ?? new Date();
  const existing = await findUserByEmail(db, options.email);
  const user =
    existing ??
    (await insertUser(db, {
      email: options.email,
      passwordHash: await bcrypt.hash(options.password, env().BCRYPT_COST),
    }));

  const events = eventsCollection(db);
  await events.deleteMany({ ownerId: user._id, demo: true });

  const generated = generateDemoEvents(now, options.days ?? 60);
  for (let start = 0; start < generated.length; start += CHUNK) {
    const docs: EventDoc[] = generated.slice(start, start + CHUNK).map((event) => ({
      _id: new ObjectId(),
      ownerId: user._id,
      type: event.type,
      value: event.value,
      dimensions: event.dimensions,
      occurredAt: event.occurredAt,
      receivedAt: now,
      demo: true,
    }));
    await events.insertMany(docs, { ordered: false });
  }
  await dashboardsCollection(db).deleteMany({ ownerId: user._id, name: DEMO_DASHBOARD_NAME });
  await insertDashboard(db, user._id.toHexString(), demoDashboard);
  return { userId: user._id.toHexString(), events: generated.length };
}

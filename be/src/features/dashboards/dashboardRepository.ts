import { ObjectId, type Collection, type Db } from 'mongodb';
import type { DashboardInput, Widget } from './dashboardSchemas.js';

export interface DashboardDoc {
  _id: ObjectId;
  ownerId: ObjectId;
  name: string;
  widgets: Widget[];
  createdAt: Date;
  updatedAt: Date;
}

export interface DashboardView {
  id: string;
  name: string;
  widgets: Widget[];
  updatedAt: string;
}

export function toView(doc: DashboardDoc): DashboardView {
  return {
    id: doc._id.toHexString(),
    name: doc.name,
    widgets: doc.widgets,
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function dashboardsCollection(db: Db): Collection<DashboardDoc> {
  return db.collection<DashboardDoc>('dashboards');
}

export async function listDashboards(db: Db, ownerId: string): Promise<DashboardDoc[]> {
  return dashboardsCollection(db)
    .find({ ownerId: new ObjectId(ownerId) })
    .sort({ updatedAt: -1, _id: 1 })
    .toArray();
}

export async function findDashboard(db: Db, ownerId: string, id: string): Promise<DashboardDoc | null> {
  if (!ObjectId.isValid(id)) return null;
  return dashboardsCollection(db).findOne({ _id: new ObjectId(id), ownerId: new ObjectId(ownerId) });
}

export async function countDashboards(db: Db, ownerId: string): Promise<number> {
  return dashboardsCollection(db).countDocuments({ ownerId: new ObjectId(ownerId) });
}

export async function insertDashboard(db: Db, ownerId: string, input: DashboardInput): Promise<DashboardDoc> {
  const now = new Date();
  const doc: DashboardDoc = {
    _id: new ObjectId(),
    ownerId: new ObjectId(ownerId),
    name: input.name,
    widgets: input.widgets,
    createdAt: now,
    updatedAt: now,
  };
  await dashboardsCollection(db).insertOne(doc);
  return doc;
}

export async function replaceDashboard(
  db: Db,
  ownerId: string,
  id: string,
  input: DashboardInput,
): Promise<DashboardDoc | null> {
  if (!ObjectId.isValid(id)) return null;
  return dashboardsCollection(db).findOneAndUpdate(
    { _id: new ObjectId(id), ownerId: new ObjectId(ownerId) },
    { $set: { name: input.name, widgets: input.widgets, updatedAt: new Date() } },
    { returnDocument: 'after' },
  );
}

export async function deleteDashboard(db: Db, ownerId: string, id: string): Promise<boolean> {
  if (!ObjectId.isValid(id)) return false;
  const result = await dashboardsCollection(db).deleteOne({
    _id: new ObjectId(id),
    ownerId: new ObjectId(ownerId),
  });
  return result.deletedCount === 1;
}

export async function ensureDashboardIndexes(db: Db): Promise<void> {
  await dashboardsCollection(db).createIndex({ ownerId: 1, updatedAt: -1 });
}

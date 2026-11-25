import { createHash, randomBytes } from 'node:crypto';
import { ObjectId, type Collection, type Db } from 'mongodb';
import { env } from '../../shared/config/env.js';

export interface RefreshDoc {
  _id: ObjectId;
  userId: ObjectId;
  family: ObjectId;
  tokenHash: string;
  usedAt?: Date;
  createdAt: Date;
  expiresAt: Date;
}

export function refreshCollection(db: Db): Collection<RefreshDoc> {
  return db.collection<RefreshDoc>('refreshTokens');
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function newTokenValue(): string {
  return randomBytes(32).toString('base64url');
}

export async function issueRefreshToken(
  db: Db,
  userId: ObjectId,
  family: ObjectId = new ObjectId(),
): Promise<{ token: string; expiresAt: Date }> {
  const token = newTokenValue();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + env().REFRESH_TTL_DAYS * 86_400_000);
  await refreshCollection(db).insertOne({
    _id: new ObjectId(),
    userId,
    family,
    tokenHash: hashToken(token),
    createdAt: now,
    expiresAt,
  });
  return { token, expiresAt };
}

export async function ensureRefreshIndexes(db: Db): Promise<void> {
  const refresh = refreshCollection(db);
  await refresh.createIndex({ tokenHash: 1 }, { unique: true });
  await refresh.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  await refresh.createIndex({ family: 1 });
}

export type RotateResult =
  | { kind: 'rotated'; userId: ObjectId; token: string; expiresAt: Date }
  | { kind: 'invalid' }
  | { kind: 'reused' };

export async function rotateRefreshToken(db: Db, presented: string): Promise<RotateResult> {
  const refresh = refreshCollection(db);
  const tokenHash = hashToken(presented);
  const current = await refresh.findOne({ tokenHash });
  if (!current) return { kind: 'invalid' };
  if (current.expiresAt.getTime() <= Date.now()) return { kind: 'invalid' };

  const claimed = await refresh.findOneAndUpdate(
    { _id: current._id, usedAt: { $exists: false } },
    { $set: { usedAt: new Date() } },
  );
  if (!claimed) {
    await refresh.deleteMany({ family: current.family });
    return { kind: 'reused' };
  }
  const next = await issueRefreshToken(db, current.userId, current.family);
  return { kind: 'rotated', userId: current.userId, ...next };
}

export async function revokeFamilyOf(db: Db, presented: string): Promise<void> {
  const refresh = refreshCollection(db);
  const current = await refresh.findOne({ tokenHash: hashToken(presented) });
  if (current) await refresh.deleteMany({ family: current.family });
}

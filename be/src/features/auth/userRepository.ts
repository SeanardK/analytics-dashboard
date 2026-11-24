import { MongoServerError, ObjectId, type Collection, type Db } from 'mongodb';
import { HttpError } from '../../shared/http/errors.js';

export interface UserDoc {
  _id: ObjectId;
  email: string;
  passwordHash: string;
  createdAt: Date;
}

export interface PublicUser {
  id: string;
  email: string;
}

export function toPublicUser(user: UserDoc): PublicUser {
  return { id: user._id.toHexString(), email: user.email };
}

export function usersCollection(db: Db): Collection<UserDoc> {
  return db.collection<UserDoc>('users');
}

export async function insertUser(
  db: Db,
  input: { email: string; passwordHash: string },
): Promise<UserDoc> {
  const doc: UserDoc = { _id: new ObjectId(), ...input, createdAt: new Date() };
  try {
    await usersCollection(db).insertOne(doc);
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) {
      throw new HttpError('CONFLICT', 'An account with this email already exists');
    }
    throw error;
  }
  return doc;
}

export async function findUserByEmail(db: Db, email: string): Promise<UserDoc | null> {
  return usersCollection(db).findOne({ email });
}

export async function findUserById(db: Db, id: string): Promise<UserDoc | null> {
  if (!ObjectId.isValid(id)) return null;
  return usersCollection(db).findOne({ _id: new ObjectId(id) });
}

export async function ensureUserIndexes(db: Db): Promise<void> {
  await usersCollection(db).createIndex({ email: 1 }, { unique: true });
}

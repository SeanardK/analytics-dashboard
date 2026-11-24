import bcrypt from 'bcryptjs';
import type { Db } from 'mongodb';
import { env } from '../../shared/config/env.js';
import type { RegisterInput } from './authSchemas.js';
import { insertUser, toPublicUser, findUserByEmail, type PublicUser } from './userRepository.js';
import { HttpError } from '../../shared/http/errors.js';

export async function register(db: Db, input: RegisterInput): Promise<PublicUser> {
  const existing = await findUserByEmail(db, input.email);
  if (existing) throw new HttpError('CONFLICT', 'An account with this email already exists');
  const passwordHash = await bcrypt.hash(input.password, env().BCRYPT_COST);
  const user = await insertUser(db, { email: input.email, passwordHash });
  return toPublicUser(user);
}

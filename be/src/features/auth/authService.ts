import bcrypt from 'bcryptjs';
import type { Db } from 'mongodb';
import { env } from '../../shared/config/env.js';
import { HttpError } from '../../shared/http/errors.js';
import { signAccessToken } from './accessToken.js';
import type { LoginInput, RegisterInput } from './authSchemas.js';
import { issueRefreshToken, revokeFamilyOf, rotateRefreshToken } from './refreshTokens.js';
import {
  findUserByEmail,
  findUserById,
  insertUser,
  toPublicUser,
  type PublicUser,
} from './userRepository.js';

export interface Session {
  user: PublicUser;
  accessToken: string;
  expiresIn: number;
  refreshToken: string;
  refreshExpiresAt: Date;
}

const decoyHash = bcrypt.hashSync('decoy-password-for-timing', 4);

export async function register(db: Db, input: RegisterInput): Promise<PublicUser> {
  const existing = await findUserByEmail(db, input.email);
  if (existing) throw new HttpError('CONFLICT', 'An account with this email already exists');
  const passwordHash = await bcrypt.hash(input.password, env().BCRYPT_COST);
  const user = await insertUser(db, { email: input.email, passwordHash });
  return toPublicUser(user);
}

export async function login(db: Db, input: LoginInput): Promise<Session> {
  const user = await findUserByEmail(db, input.email);
  const valid = await bcrypt.compare(input.password, user?.passwordHash ?? decoyHash);
  if (!user || !valid) throw new HttpError('UNAUTHENTICATED', 'Email or password is wrong');
  const access = signAccessToken(user._id.toHexString());
  const refresh = await issueRefreshToken(db, user._id);
  return {
    user: toPublicUser(user),
    accessToken: access.token,
    expiresIn: access.expiresIn,
    refreshToken: refresh.token,
    refreshExpiresAt: refresh.expiresAt,
  };
}

export async function currentUser(db: Db, userId: string): Promise<PublicUser> {
  const user = await findUserById(db, userId);
  if (!user) throw new HttpError('UNAUTHENTICATED', 'Sign in again');
  return toPublicUser(user);
}

export async function refreshSession(db: Db, presented: string): Promise<Session> {
  const result = await rotateRefreshToken(db, presented);
  if (result.kind !== 'rotated') throw new HttpError('UNAUTHENTICATED', 'Sign in again');
  const user = await findUserById(db, result.userId.toHexString());
  if (!user) throw new HttpError('UNAUTHENTICATED', 'Sign in again');
  const access = signAccessToken(user._id.toHexString());
  return {
    user: toPublicUser(user),
    accessToken: access.token,
    expiresIn: access.expiresIn,
    refreshToken: result.token,
    refreshExpiresAt: result.expiresAt,
  };
}

export async function logout(db: Db, presented: string | undefined): Promise<void> {
  if (presented) await revokeFamilyOf(db, presented);
}

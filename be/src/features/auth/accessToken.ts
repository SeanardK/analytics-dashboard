import jwt from 'jsonwebtoken';
import { env } from '../../shared/config/env.js';
import { HttpError } from '../../shared/http/errors.js';

export interface AccessClaims {
  userId: string;
}

export function signAccessToken(userId: string): { token: string; expiresIn: number } {
  const expiresIn = env().ACCESS_TTL_SECONDS;
  const token = jwt.sign({}, env().JWT_ACCESS_SECRET, {
    algorithm: 'HS256',
    subject: userId,
    expiresIn,
  });
  return { token, expiresIn };
}

export function verifyAccessToken(token: string): AccessClaims {
  try {
    const payload = jwt.verify(token, env().JWT_ACCESS_SECRET, { algorithms: ['HS256'] });
    if (typeof payload === 'string' || typeof payload.sub !== 'string') {
      throw new Error('bad payload');
    }
    return { userId: payload.sub };
  } catch {
    throw new HttpError('UNAUTHENTICATED', 'Sign in again');
  }
}

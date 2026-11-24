import type { RequestHandler } from 'express';
import { HttpError } from '../../shared/http/errors.js';
import { verifyAccessToken } from './accessToken.js';

declare module 'express-serve-static-core' {
  interface Request {
    userId?: string;
  }
}

export const requireAuth: RequestHandler = (req, _res, next) => {
  const header = req.get('authorization') ?? '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    next(new HttpError('UNAUTHENTICATED', 'Sign in to continue'));
    return;
  }
  try {
    req.userId = verifyAccessToken(token).userId;
    next();
  } catch (error) {
    next(error);
  }
};

export function currentUserId(req: { userId?: string }): string {
  if (!req.userId) throw new HttpError('UNAUTHENTICATED', 'Sign in to continue');
  return req.userId;
}

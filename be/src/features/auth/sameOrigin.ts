import type { RequestHandler } from 'express';
import { env } from '../../shared/config/env.js';
import { HttpError } from '../../shared/http/errors.js';

export const requireSameOrigin: RequestHandler = (req, _res, next) => {
  const origin = req.get('origin');
  if (origin && origin !== new URL(env().APP_URL).origin) {
    next(new HttpError('FORBIDDEN', 'Request origin is not allowed'));
    return;
  }
  next();
};

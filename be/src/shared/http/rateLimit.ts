import { rateLimit } from 'express-rate-limit';
import { HttpError } from './errors.js';

export function limiter(perMinute: number) {
  return rateLimit({
    windowMs: 60_000,
    limit: perMinute,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, _res, next) => {
      next(new HttpError('RATE_LIMITED', 'Too many requests, try again in a minute'));
    },
  });
}

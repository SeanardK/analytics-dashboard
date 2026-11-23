import { Router } from 'express';
import type { Db } from 'mongodb';
import { HttpError } from '../../shared/http/errors.js';

export function healthRoutes(db: Db): Router {
  const router = Router();
  router.get('/health', async (_req, res) => {
    try {
      await db.command({ ping: 1 });
    } catch {
      throw new HttpError('UNAVAILABLE', 'Database is not reachable');
    }
    res.json({ status: 'ok' });
  });
  return router;
}

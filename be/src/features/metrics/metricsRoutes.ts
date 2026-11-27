import { Router } from 'express';
import type { Db } from 'mongodb';
import { parseWith } from '../../shared/http/validate.js';
import { currentUserId, requireAuth } from '../auth/requireAuth.js';
import { totalQuerySchema } from './metricsQuery.js';
import { totals } from './metricsRepository.js';

export function metricsRoutes(db: Db): Router {
  const router = Router();
  router.use(requireAuth);

  router.get('/total', async (req, res) => {
    const query = parseWith(totalQuerySchema, req.query);
    const result = await totals(db, currentUserId(req), query);
    res.json({ ...result, from: query.from.toISOString(), to: query.to.toISOString() });
  });

  return router;
}

import { Router } from 'express';
import type { Db } from 'mongodb';
import { parseWith } from '../../shared/http/validate.js';
import { currentUserId, requireAuth } from '../auth/requireAuth.js';
import { breakdownQuerySchema, seriesQuerySchema, totalQuerySchema } from './metricsQuery.js';
import { breakdown, meta, series, totals } from './metricsRepository.js';

export function metricsRoutes(db: Db): Router {
  const router = Router();
  router.use(requireAuth);

  router.get('/total', async (req, res) => {
    const query = parseWith(totalQuerySchema, req.query);
    const result = await totals(db, currentUserId(req), query);
    res.json({ ...result, from: query.from.toISOString(), to: query.to.toISOString() });
  });

  router.get('/series', async (req, res) => {
    const query = parseWith(seriesQuerySchema, req.query);
    const points = await series(db, currentUserId(req), query);
    res.json({ interval: query.interval, points });
  });

  router.get('/breakdown', async (req, res) => {
    const query = parseWith(breakdownQuerySchema, req.query);
    const items = await breakdown(db, currentUserId(req), query);
    res.json({ dimension: query.dimension, items });
  });

  router.get('/meta', async (req, res) => {
    res.json(await meta(db, currentUserId(req)));
  });

  return router;
}

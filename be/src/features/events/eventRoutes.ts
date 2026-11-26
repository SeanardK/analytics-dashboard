import { Router } from 'express';
import type { Db } from 'mongodb';
import { currentUserId, requireAuth } from '../auth/requireAuth.js';
import { limiter } from '../../shared/http/rateLimit.js';
import { insertEvents } from './eventRepository.js';
import { parseIngestBody } from './eventSchemas.js';

export function eventRoutes(db: Db, perMinute: number): Router {
  const router = Router();

  router.post('/', requireAuth, limiter(perMinute), async (req, res) => {
    const events = parseIngestBody(req.body);
    const accepted = await insertEvents(db, currentUserId(req), events);
    res.status(201).json({ accepted });
  });

  return router;
}

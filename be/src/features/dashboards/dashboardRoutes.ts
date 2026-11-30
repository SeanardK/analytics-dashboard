import { Router } from 'express';
import type { Db } from 'mongodb';
import { HttpError } from '../../shared/http/errors.js';
import { parseWith } from '../../shared/http/validate.js';
import { currentUserId, requireAuth } from '../auth/requireAuth.js';
import {
  countDashboards,
  deleteDashboard,
  findDashboard,
  insertDashboard,
  listDashboards,
  replaceDashboard,
  toView,
} from './dashboardRepository.js';
import { MAX_DASHBOARDS, dashboardInputSchema } from './dashboardSchemas.js';

export function dashboardRoutes(db: Db): Router {
  const router = Router();
  router.use(requireAuth);

  router.get('/', async (req, res) => {
    const docs = await listDashboards(db, currentUserId(req));
    res.json({ dashboards: docs.map(toView) });
  });

  router.get('/:id', async (req, res) => {
    const doc = await findDashboard(db, currentUserId(req), String(req.params.id));
    if (!doc) throw new HttpError('NOT_FOUND', 'Dashboard not found');
    res.json(toView(doc));
  });

  router.post('/', async (req, res) => {
    const owner = currentUserId(req);
    const input = parseWith(dashboardInputSchema, req.body);
    if ((await countDashboards(db, owner)) >= MAX_DASHBOARDS) {
      throw new HttpError('CONFLICT', `You can keep at most ${MAX_DASHBOARDS} dashboards`);
    }
    res.status(201).json(toView(await insertDashboard(db, owner, input)));
  });

  router.put('/:id', async (req, res) => {
    const input = parseWith(dashboardInputSchema, req.body);
    const updated = await replaceDashboard(db, currentUserId(req), String(req.params.id), input);
    if (!updated) throw new HttpError('NOT_FOUND', 'Dashboard not found');
    res.json(toView(updated));
  });

  router.delete('/:id', async (req, res) => {
    const removed = await deleteDashboard(db, currentUserId(req), String(req.params.id));
    if (!removed) throw new HttpError('NOT_FOUND', 'Dashboard not found');
    res.status(204).end();
  });

  return router;
}

import { Router } from 'express';
import type { Db } from 'mongodb';
import { limiter } from '../../shared/http/rateLimit.js';
import { parseWith } from '../../shared/http/validate.js';
import { registerSchema } from './authSchemas.js';
import { register } from './authService.js';

export function authRoutes(db: Db, perMinute: number): Router {
  const router = Router();
  router.use(limiter(perMinute));

  router.post('/register', async (req, res) => {
    const input = parseWith(registerSchema, req.body);
    const user = await register(db, input);
    res.status(201).json({ user });
  });

  return router;
}

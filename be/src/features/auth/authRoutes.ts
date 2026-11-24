import { Router } from 'express';
import type { Db } from 'mongodb';
import { limiter } from '../../shared/http/rateLimit.js';
import { parseWith } from '../../shared/http/validate.js';
import { loginSchema, registerSchema } from './authSchemas.js';
import { currentUser, login, register } from './authService.js';
import { setRefreshCookie } from './refreshCookie.js';
import { currentUserId, requireAuth } from './requireAuth.js';

export function authRoutes(db: Db, perMinute: number): Router {
  const router = Router();
  const limit = limiter(perMinute);

  router.post('/register', limit, async (req, res) => {
    const input = parseWith(registerSchema, req.body);
    const user = await register(db, input);
    res.status(201).json({ user });
  });

  router.post('/login', limit, async (req, res) => {
    const input = parseWith(loginSchema, req.body);
    const session = await login(db, input);
    setRefreshCookie(res, session.refreshToken, session.refreshExpiresAt);
    res.json({
      user: session.user,
      accessToken: session.accessToken,
      expiresIn: session.expiresIn,
    });
  });

  router.get('/me', requireAuth, async (req, res) => {
    res.json({ user: await currentUser(db, currentUserId(req)) });
  });

  return router;
}

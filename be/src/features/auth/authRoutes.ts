import { Router } from 'express';
import type { Db } from 'mongodb';
import { HttpError } from '../../shared/http/errors.js';
import { limiter } from '../../shared/http/rateLimit.js';
import { parseWith } from '../../shared/http/validate.js';
import { loginSchema, registerSchema } from './authSchemas.js';
import { currentUser, login, logout, refreshSession, register } from './authService.js';
import { REFRESH_COOKIE, clearRefreshCookie, setRefreshCookie } from './refreshCookie.js';
import { currentUserId, requireAuth } from './requireAuth.js';
import { requireSameOrigin } from './sameOrigin.js';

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

  router.post('/refresh', limit, requireSameOrigin, async (req, res) => {
    const presented: unknown = req.cookies?.[REFRESH_COOKIE];
    if (typeof presented !== 'string' || presented === '') {
      throw new HttpError('UNAUTHENTICATED', 'Sign in again');
    }
    try {
      const session = await refreshSession(db, presented);
      setRefreshCookie(res, session.refreshToken, session.refreshExpiresAt);
      res.json({
        user: session.user,
        accessToken: session.accessToken,
        expiresIn: session.expiresIn,
      });
    } catch (error) {
      clearRefreshCookie(res);
      throw error;
    }
  });

  router.post('/logout', requireSameOrigin, async (req, res) => {
    const presented: unknown = req.cookies?.[REFRESH_COOKIE];
    await logout(db, typeof presented === 'string' ? presented : undefined);
    clearRefreshCookie(res);
    res.status(204).end();
  });

  router.get('/me', requireAuth, async (req, res) => {
    res.json({ user: await currentUser(db, currentUserId(req)) });
  });

  return router;
}

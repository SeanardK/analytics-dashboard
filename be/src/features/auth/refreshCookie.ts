import type { CookieOptions, Response } from 'express';
import { env } from '../../shared/config/env.js';

export const REFRESH_COOKIE = 'refresh_token';

function options(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'strict',
    secure: env().COOKIE_SECURE,
    path: '/api/auth',
  };
}

export function setRefreshCookie(res: Response, token: string, expiresAt: Date): void {
  res.cookie(REFRESH_COOKIE, token, { ...options(), expires: expiresAt });
}

export function clearRefreshCookie(res: Response): void {
  res.clearCookie(REFRESH_COOKIE, options());
}

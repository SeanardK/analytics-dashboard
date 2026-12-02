import { http, HttpResponse } from 'msw';

export const DEMO_USER = { id: 'u1', email: 'demo@example.test' };

export function sessionBody(accessToken = 'token-1') {
  return { user: DEMO_USER, accessToken, expiresIn: 900 };
}

export function errorBody(code: string, message: string, details?: { path: string; message: string }[]) {
  return { error: { code, message, ...(details ? { details } : {}) } };
}

export const signedOutHandlers = [
  http.post('/api/auth/refresh', () => HttpResponse.json(errorBody('UNAUTHENTICATED', 'Sign in required.'), { status: 401 })),
];

export const signedInHandlers = [
  http.post('/api/auth/refresh', () => HttpResponse.json(sessionBody())),
  http.post('/api/auth/logout', () => new HttpResponse(null, { status: 204 })),
];

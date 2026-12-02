import { request } from '@/lib/api-client';
import type { Session, User } from '@/features/auth/types';
import { isRecord, readRecord, readString } from '@/utils/guards';

function parseUser(data: unknown): User {
  if (!isRecord(data)) throw new Error('Unexpected response: user');
  return { id: readString(data, 'id'), email: readString(data, 'email') };
}

function parseSession(data: unknown): Session {
  if (!isRecord(data)) throw new Error('Unexpected response: session');
  return { user: parseUser(readRecord(data, 'user')), accessToken: readString(data, 'accessToken') };
}

export function login(email: string, password: string): Promise<Session> {
  return request('/auth/login', { method: 'POST', body: { email, password }, auth: false, parse: parseSession });
}

export function register(email: string, password: string): Promise<User> {
  return request('/auth/register', {
    method: 'POST',
    body: { email, password },
    auth: false,
    parse: (data) => {
      if (!isRecord(data)) throw new Error('Unexpected response: register');
      return parseUser(readRecord(data, 'user'));
    },
  });
}

export function refresh(): Promise<Session> {
  return request('/auth/refresh', { method: 'POST', auth: false, parse: parseSession });
}

export function logout(): Promise<void> {
  return request('/auth/logout', { method: 'POST', auth: false, parse: () => undefined });
}

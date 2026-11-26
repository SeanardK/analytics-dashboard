import request from 'supertest';
import type { Express } from 'express';

export async function signUp(
  app: Express,
  email: string,
  password = 'long-enough-password',
): Promise<{ token: string; id: string }> {
  await request(app).post('/api/auth/register').send({ email, password });
  const login = await request(app).post('/api/auth/login').send({ email, password });
  return { token: login.body.accessToken, id: login.body.user.id };
}

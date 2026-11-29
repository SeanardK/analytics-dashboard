import request from 'supertest';
import type { Server } from 'node:http';

export async function signUp(
  app: Server,
  email: string,
  password = 'long-enough-password',
): Promise<{ token: string; id: string }> {
  await request(app).post('/api/auth/register').send({ email, password });
  const login = await request(app).post('/api/auth/login').send({ email, password });
  return { token: login.body.accessToken, id: login.body.user.id };
}

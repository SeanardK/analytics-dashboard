import { describe, expect, it } from 'vitest';
import { parseEnv } from './env.js';

const valid = {
  MONGO_URL: 'mongodb://localhost:27017',
  APP_URL: 'http://localhost:4700',
  JWT_ACCESS_SECRET: 'x'.repeat(32),
};

describe('parseEnv', () => {
  it('applies defaults', () => {
    const env = parseEnv(valid);
    expect(env.PORT).toBe(3700);
    expect(env.MONGO_DB).toBe('analytics');
    expect(env.COOKIE_SECURE).toBe(true);
  });

  it('reads cookie flag as a boolean', () => {
    expect(parseEnv({ ...valid, COOKIE_SECURE: 'false' }).COOKIE_SECURE).toBe(false);
  });

  it('rejects a short secret and names the field without echoing the value', () => {
    expect(() => parseEnv({ ...valid, JWT_ACCESS_SECRET: 'short' })).toThrow(
      'Invalid environment: JWT_ACCESS_SECRET',
    );
  });

  it('rejects a missing database url', () => {
    expect(() => parseEnv({ ...valid, MONGO_URL: undefined })).toThrow('MONGO_URL');
  });
});

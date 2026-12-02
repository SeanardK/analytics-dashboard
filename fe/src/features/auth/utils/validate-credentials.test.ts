import { validateCredentials } from '@/features/auth/utils/validate-credentials';

describe('validateCredentials', () => {
  it('accepts a valid login', () => {
    expect(validateCredentials({ email: 'a@b.co', password: 'x' }, 'login')).toEqual({});
  });

  it('asks for both fields when empty', () => {
    expect(validateCredentials({ email: ' ', password: '' }, 'login')).toEqual({
      email: 'Enter your email address.',
      password: 'Enter your password.',
    });
  });

  it('rejects an email without a domain', () => {
    expect(validateCredentials({ email: 'name@', password: 'x' }, 'login').email).toMatch(/valid email/);
  });

  it('enforces the password length only when registering', () => {
    expect(validateCredentials({ email: 'a@b.co', password: 'short' }, 'login')).toEqual({});
    expect(validateCredentials({ email: 'a@b.co', password: 'short' }, 'register').password).toMatch(/at least 10/);
    expect(validateCredentials({ email: 'a@b.co', password: 'x'.repeat(73) }, 'register').password).toMatch(/at most 72/);
  });
});

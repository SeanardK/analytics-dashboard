import { redirectTarget } from '@/features/auth/utils/safe-redirect';

describe('redirectTarget', () => {
  it('keeps a local path', () => {
    expect(redirectTarget({ from: '/dashboards/1?range=7d' })).toBe('/dashboards/1?range=7d');
  });

  it.each([undefined, null, {}, { from: 5 }, { from: 'https://evil.test' }, { from: '//evil.test' }, { from: '/login' }, { from: '/register' }])(
    'falls back to home for %j',
    (state) => {
      expect(redirectTarget(state)).toBe('/');
    },
  );
});

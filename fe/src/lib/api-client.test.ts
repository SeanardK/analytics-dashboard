import { http, HttpResponse } from 'msw';
import { setAccessToken } from '@/lib/access-token';
import { ApiError } from '@/lib/api-error';
import { refreshSession, request, setSessionHandlers } from '@/lib/api-client';
import { errorBody } from '@/test/fixtures';
import { server } from '@/test/server';

const parseValue = (data: unknown) => data;

describe('request', () => {
  it('sends the bearer token and returns the parsed body', async () => {
    setAccessToken('abc');
    let header: string | null = null;
    server.use(
      http.get('/api/things', ({ request: req }) => {
        header = req.headers.get('Authorization');
        return HttpResponse.json({ ok: true });
      }),
    );
    await expect(request('/things', { parse: parseValue })).resolves.toEqual({ ok: true });
    expect(header).toBe('Bearer abc');
  });

  it('repeats query keys and skips undefined values', async () => {
    let search = '';
    server.use(
      http.get('/api/things', ({ request: req }) => {
        search = new URL(req.url).search;
        return HttpResponse.json({});
      }),
    );
    await request('/things', { query: { dim: ['a:b', 'c:d'], limit: 5, skip: undefined }, parse: parseValue });
    expect(search).toBe('?dim=a%3Ab&dim=c%3Ad&limit=5');
  });

  it('maps the error envelope to ApiError', async () => {
    server.use(
      http.post('/api/things', () =>
        HttpResponse.json(errorBody('VALIDATION', 'Bad input.', [{ path: 'type', message: 'Required' }]), { status: 400 }),
      ),
    );
    const error = await request('/things', { method: 'POST', body: {}, parse: parseValue }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 400, code: 'VALIDATION', message: 'Bad input.', details: [{ path: 'type', message: 'Required' }] });
  });

  it('reports a network failure without leaking internals', async () => {
    server.use(http.get('/api/things', () => HttpResponse.error()));
    await expect(request('/things', { parse: parseValue })).rejects.toMatchObject({ status: 0, code: 'NETWORK' });
  });

  it('turns a body that fails parsing into BAD_RESPONSE', async () => {
    server.use(http.get('/api/things', () => HttpResponse.json({ nope: 1 })));
    await expect(
      request('/things', {
        parse: () => {
          throw new Error('shape');
        },
      }),
    ).rejects.toMatchObject({ code: 'BAD_RESPONSE' });
  });

  it('refreshes once after a 401 and retries with the new token', async () => {
    setAccessToken('old');
    const seen: (string | null)[] = [];
    server.use(
      http.get('/api/things', ({ request: req }) => {
        const header = req.headers.get('Authorization');
        seen.push(header);
        return header === 'Bearer new' ? HttpResponse.json({ ok: true }) : HttpResponse.json(errorBody('UNAUTHENTICATED', 'No.'), { status: 401 });
      }),
    );
    setSessionHandlers({
      refresh: async () => {
        setAccessToken('new');
        return true;
      },
      onExpired: () => undefined,
    });
    await expect(request('/things', { parse: parseValue })).resolves.toEqual({ ok: true });
    expect(seen).toEqual(['Bearer old', 'Bearer new']);
  });

  it('shares one refresh between concurrent 401 responses', async () => {
    setAccessToken('old');
    let refreshCalls = 0;
    server.use(
      http.get('/api/things', ({ request: req }) =>
        req.headers.get('Authorization') === 'Bearer new' ? HttpResponse.json({ ok: true }) : HttpResponse.json(errorBody('UNAUTHENTICATED', 'No.'), { status: 401 }),
      ),
    );
    setSessionHandlers({
      refresh: async () => {
        refreshCalls += 1;
        await new Promise((resolve) => setTimeout(resolve, 20));
        setAccessToken('new');
        return true;
      },
      onExpired: () => undefined,
    });
    await Promise.all([request('/things', { parse: parseValue }), request('/things', { parse: parseValue }), request('/things', { parse: parseValue })]);
    expect(refreshCalls).toBe(1);
  });

  it('signs out when the refresh fails', async () => {
    setAccessToken('old');
    const onExpired = vi.fn();
    server.use(http.get('/api/things', () => HttpResponse.json(errorBody('UNAUTHENTICATED', 'No.'), { status: 401 })));
    setSessionHandlers({ refresh: async () => false, onExpired });
    await expect(request('/things', { parse: parseValue })).rejects.toMatchObject({ status: 401 });
    expect(onExpired).toHaveBeenCalledOnce();
  });

  it('does not refresh for unauthenticated calls such as login', async () => {
    const refresh = vi.fn(async () => true);
    server.use(http.post('/api/auth/login', () => HttpResponse.json(errorBody('UNAUTHENTICATED', 'Wrong.'), { status: 401 })));
    setSessionHandlers({ refresh, onExpired: () => undefined });
    await expect(request('/auth/login', { method: 'POST', body: {}, auth: false, parse: parseValue })).rejects.toMatchObject({ status: 401 });
    expect(refresh).not.toHaveBeenCalled();
  });
});

describe('refreshSession', () => {
  it('answers false without handlers', async () => {
    await expect(refreshSession()).resolves.toBe(false);
  });
});

import { getAccessToken } from '@/lib/access-token';
import { apiErrorFromBody, badResponseError, networkError } from '@/lib/api-error';

type QueryValue = string | number | undefined;

export type RequestOptions<T> = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  query?: Record<string, QueryValue | QueryValue[]>;
  signal?: AbortSignal;
  auth?: boolean;
  parse: (data: unknown) => T;
};

type SessionHandlers = {
  refresh: () => Promise<boolean>;
  onExpired: () => void;
};

let handlers: SessionHandlers | null = null;
let inflightRefresh: Promise<boolean> | null = null;

export function setSessionHandlers(next: SessionHandlers | null): void {
  handlers = next;
}

export function refreshSession(): Promise<boolean> {
  const current = handlers;
  if (!current) return Promise.resolve(false);
  inflightRefresh ??= current
    .refresh()
    .catch(() => false)
    .finally(() => {
      inflightRefresh = null;
    });
  return inflightRefresh;
}

function buildUrl(path: string, query: RequestOptions<unknown>['query']): string {
  const url = new URL(`/api${path}`, window.location.origin);
  for (const [key, value] of Object.entries(query ?? {})) {
    for (const item of Array.isArray(value) ? value : [value]) {
      if (item !== undefined) url.searchParams.append(key, String(item));
    }
  }
  return url.toString();
}

async function send(path: string, options: RequestOptions<unknown>, token: string | null): Promise<Response> {
  const headers = new Headers();
  if (options.body !== undefined) headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);
  try {
    return await fetch(buildUrl(path, options.query), {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: options.signal,
      credentials: 'same-origin',
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw networkError();
  }
}

async function readBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

export async function request<T>(path: string, options: RequestOptions<T>): Promise<T> {
  const useAuth = options.auth ?? true;
  const sentToken = useAuth ? getAccessToken() : null;
  let response = await send(path, options, sentToken);

  if (response.status === 401 && useAuth) {
    const latest = getAccessToken();
    const rotated = latest !== null && latest !== sentToken;
    if (rotated || (await refreshSession())) {
      response = await send(path, options, getAccessToken());
    }
    if (response.status === 401) handlers?.onExpired();
  }

  const body = await readBody(response);
  if (!response.ok) throw apiErrorFromBody(response.status, body);
  try {
    return options.parse(body);
  } catch {
    throw badResponseError(response.status);
  }
}

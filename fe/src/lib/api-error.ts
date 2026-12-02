import { isRecord } from '@/utils/guards';

export type ApiErrorDetail = { path: string; message: string };

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: ApiErrorDetail[];

  constructor(status: number, code: string, message: string, details: ApiErrorDetail[] = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function networkError(): ApiError {
  return new ApiError(0, 'NETWORK', 'Cannot reach the server. Check your connection and try again.');
}

export function badResponseError(status: number): ApiError {
  return new ApiError(status, 'BAD_RESPONSE', 'The server sent an unexpected response. Try again.');
}

function parseDetails(value: unknown): ApiErrorDetail[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) =>
    isRecord(item) && typeof item.path === 'string' && typeof item.message === 'string'
      ? [{ path: item.path, message: item.message }]
      : [],
  );
}

export function apiErrorFromBody(status: number, body: unknown): ApiError {
  if (isRecord(body) && isRecord(body.error)) {
    const { code, message, details } = body.error;
    return new ApiError(
      status,
      typeof code === 'string' ? code : 'UNKNOWN',
      typeof message === 'string' ? message : 'Something went wrong. Try again.',
      parseDetails(details),
    );
  }
  return new ApiError(status, 'UNKNOWN', 'Something went wrong. Try again.');
}

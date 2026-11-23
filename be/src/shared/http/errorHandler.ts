import type { ErrorRequestHandler, RequestHandler } from 'express';
import { HttpError, errorBody } from './errors.js';

export const notFoundHandler: RequestHandler = (_req, _res, next) => {
  next(new HttpError('NOT_FOUND', 'Route not found'));
};

function toHttpError(error: unknown): HttpError {
  if (error instanceof HttpError) return error;
  const type = (error as { type?: string } | null)?.type;
  if (type === 'entity.parse.failed') return new HttpError('VALIDATION', 'Body is not valid JSON');
  if (type === 'entity.too.large') return new HttpError('PAYLOAD_TOO_LARGE', 'Body is too large');
  return new HttpError('INTERNAL', 'Something went wrong');
}

export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }
  const httpError = toHttpError(error);
  if (httpError.code === 'INTERNAL') console.error(error);
  res.status(httpError.status).json(errorBody(httpError));
};

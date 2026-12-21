import { NextFunction, Request, Response } from 'express';

import { env } from '../config/env';
import { HttpError } from '../utils/httpError';

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(
    new HttpError(
      404,
      `Route not found: ${req.method} ${req.originalUrl}`,
      'NOT_FOUND',
    ),
  );
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof HttpError) {
    res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined ? { details: err.details } : {}),
      },
    });
    return;
  }

  console.error('[Unhandled Error]', err);
  res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message:
        env.NODE_ENV === 'production' || env.isCloudRuntime
          ? 'An unexpected server error occurred.'
          : err instanceof Error
            ? err.message
            : 'Unknown server error.',
    },
  });
}

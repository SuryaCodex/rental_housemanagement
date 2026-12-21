import { NextFunction, Request, Response } from 'express';

import { getAdminAuth, isFirebaseAdminReady } from '../config/firebase';
import { HttpError } from '../utils/httpError';

/**
 * Verifies Firebase ID token from the Authorization header.
 * Never trusts a userId sent from client body, params, or query string.
 */
export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      next(
        new HttpError(
          401,
          'Missing or invalid Authorization header. Expected Bearer <token>.',
          'UNAUTHORIZED',
        ),
      );
      return;
    }

    if (!isFirebaseAdminReady()) {
      next(
        new HttpError(
          503,
          'Firebase Admin SDK is not configured on the backend server.',
          'FIREBASE_NOT_CONFIGURED',
        ),
      );
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      next(new HttpError(401, 'Empty bearer token.', 'UNAUTHORIZED'));
      return;
    }

    const decoded = await getAdminAuth().verifyIdToken(token);
    req.auth = {
      uid: decoded.uid,
      email: decoded.email ?? '',
      displayName:
        typeof decoded.name === 'string' && decoded.name.trim().length > 0
          ? decoded.name.trim()
          : (decoded.email?.split('@')[0] ?? 'Owner'),
    };
    next();
  } catch (err) {
    console.warn('[Auth Middleware] Token verification failed:', (err as Error).message);
    next(
      new HttpError(
        401,
        'Invalid or expired authentication token.',
        'INVALID_TOKEN',
      ),
    );
  }
}

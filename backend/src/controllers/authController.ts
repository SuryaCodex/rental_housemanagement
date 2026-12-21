import { NextFunction, Request, Response } from 'express';

import { ensureAndGetUserProfile } from '../services/userService';
import { HttpError } from '../utils/httpError';

export async function verifyTokenController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.auth) {
      throw new HttpError(401, 'Unauthorized', 'UNAUTHORIZED');
    }
    const profile = await ensureAndGetUserProfile(req.auth);
    res.status(200).json({
      success: true,
      data: {
        verified: true,
        user: profile,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getMeController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.auth) {
      throw new HttpError(401, 'Unauthorized', 'UNAUTHORIZED');
    }
    const profile = await ensureAndGetUserProfile(req.auth);
    res.status(200).json({
      success: true,
      data: profile,
    });
  } catch (err) {
    next(err);
  }
}

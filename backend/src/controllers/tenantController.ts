import { NextFunction, Request, Response } from 'express';

import {
  createTenantAndMoveIn,
  getTenantWithHistory,
  listTenants,
  moveOutTenant,
  updateTenant,
} from '../services/tenantService';
import { HttpError } from '../utils/httpError';
import {
  CreateTenantInput,
  MoveOutInput,
  OccupancyStatus,
  UpdateTenantInput,
} from '../validators/tenantValidator';

export async function listTenantsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.auth) throw new HttpError(401, 'Unauthorized', 'UNAUTHORIZED');
    const tenants = await listTenants(req.auth.uid, {
      status: req.query.status as OccupancyStatus | undefined,
      houseId: req.query.houseId as string | undefined,
      search: req.query.search as string | undefined,
    });
    res.status(200).json({ success: true, data: tenants });
  } catch (err) {
    next(err);
  }
}

export async function getTenantController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.auth) throw new HttpError(401, 'Unauthorized', 'UNAUTHORIZED');
    const result = await getTenantWithHistory(req.auth.uid, req.params.id);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function createTenantController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.auth) throw new HttpError(401, 'Unauthorized', 'UNAUTHORIZED');
    const tenant = await createTenantAndMoveIn(
      req.auth.uid,
      req.body as CreateTenantInput,
    );
    res.status(201).json({ success: true, data: tenant });
  } catch (err) {
    next(err);
  }
}

export async function updateTenantController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.auth) throw new HttpError(401, 'Unauthorized', 'UNAUTHORIZED');
    const tenant = await updateTenant(
      req.auth.uid,
      req.params.id,
      req.body as UpdateTenantInput,
    );
    res.status(200).json({ success: true, data: tenant });
  } catch (err) {
    next(err);
  }
}

export async function moveOutTenantController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.auth) throw new HttpError(401, 'Unauthorized', 'UNAUTHORIZED');
    const tenant = await moveOutTenant(
      req.auth.uid,
      req.params.id,
      (req.body ?? {}) as MoveOutInput,
    );
    res.status(200).json({
      success: true,
      data: tenant,
      message: 'Tenant moved out safely. Historical records are preserved.',
    });
  } catch (err) {
    next(err);
  }
}

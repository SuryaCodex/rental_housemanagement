import { NextFunction, Request, Response } from 'express';

import {
  archiveHouse,
  createHouse,
  getHouseById,
  listHouses,
  updateHouse,
} from '../services/houseService';
import { HttpError } from '../utils/httpError';
import {
  CreateHouseInput,
  HouseStatus,
  UpdateHouseInput,
} from '../validators/houseValidator';

export async function listHousesController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.auth) throw new HttpError(401, 'Unauthorized', 'UNAUTHORIZED');
    const houses = await listHouses(req.auth.uid, {
      status: req.query.status as HouseStatus | undefined,
      search: req.query.search as string | undefined,
    });
    res.status(200).json({ success: true, data: houses });
  } catch (err) {
    next(err);
  }
}

export async function getHouseController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.auth) throw new HttpError(401, 'Unauthorized', 'UNAUTHORIZED');
    const house = await getHouseById(req.auth.uid, req.params.id);
    res.status(200).json({ success: true, data: house });
  } catch (err) {
    next(err);
  }
}

export async function createHouseController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.auth) throw new HttpError(401, 'Unauthorized', 'UNAUTHORIZED');
    const house = await createHouse(req.auth.uid, req.body as CreateHouseInput);
    res.status(201).json({ success: true, data: house });
  } catch (err) {
    next(err);
  }
}

export async function updateHouseController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.auth) throw new HttpError(401, 'Unauthorized', 'UNAUTHORIZED');
    const house = await updateHouse(
      req.auth.uid,
      req.params.id,
      req.body as UpdateHouseInput,
    );
    res.status(200).json({ success: true, data: house });
  } catch (err) {
    next(err);
  }
}

export async function deleteHouseController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.auth) throw new HttpError(401, 'Unauthorized', 'UNAUTHORIZED');
    const house = await archiveHouse(req.auth.uid, req.params.id);
    res.status(200).json({
      success: true,
      data: house,
      message: 'House archived successfully. Historical records are preserved.',
    });
  } catch (err) {
    next(err);
  }
}

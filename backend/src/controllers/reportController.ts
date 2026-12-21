import { NextFunction, Request, Response } from 'express';

import {
  getDashboardSummary,
  getHouseReport,
  getMonthlyReport,
} from '../services/reportService';
import { HttpError } from '../utils/httpError';

export async function dashboardController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.auth) throw new HttpError(401, 'Unauthorized', 'UNAUTHORIZED');
    const data = await getDashboardSummary(req.auth.uid, {
      month: req.query.month ? Number(req.query.month) : undefined,
      year: req.query.year ? Number(req.query.year) : undefined,
      houseId: req.query.houseId ? String(req.query.houseId) : undefined,
    });
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function monthlyReportController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.auth) throw new HttpError(401, 'Unauthorized', 'UNAUTHORIZED');
    const data = await getMonthlyReport(req.auth.uid, {
      month: req.query.month ? Number(req.query.month) : undefined,
      year: req.query.year ? Number(req.query.year) : undefined,
      houseId: req.query.houseId ? String(req.query.houseId) : undefined,
    });
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function houseReportController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.auth) throw new HttpError(401, 'Unauthorized', 'UNAUTHORIZED');
    const data = await getHouseReport(req.auth.uid, req.params.id);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

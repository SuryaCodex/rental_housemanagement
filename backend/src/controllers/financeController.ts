import { NextFunction, Request, Response } from 'express';

import {
  createRentRecord,
  getAdvanceById,
  getPaymentById,
  getRentRecordWithPayments,
  listAdvanceTransactions,
  listPayments,
  listRentRecords,
  recordAdvanceTransaction,
  recordPayment,
  reversePayment,
  updateRentRecord,
} from '../services/financeService';
import { HttpError } from '../utils/httpError';
import { RentPaymentStatus } from '../utils/money';
import {
  CreateAdvanceInput,
  CreatePaymentInput,
  CreateRentInput,
  ReversePaymentInput,
  UpdateRentInput,
} from '../validators/financeValidator';

/* --- RENT --- */

export async function listRentController(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.auth) throw new HttpError(401, 'Unauthorized', 'UNAUTHORIZED');
    const data = await listRentRecords(req.auth.uid, {
      houseId: req.query.houseId as string | undefined,
      tenantId: req.query.tenantId as string | undefined,
      month: req.query.month ? Number(req.query.month) : undefined,
      year: req.query.year ? Number(req.query.year) : undefined,
      status: req.query.status as RentPaymentStatus | undefined,
    });
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function createRentController(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.auth) throw new HttpError(401, 'Unauthorized', 'UNAUTHORIZED');
    const data = await createRentRecord(req.auth.uid, req.body as CreateRentInput);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getRentController(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.auth) throw new HttpError(401, 'Unauthorized', 'UNAUTHORIZED');
    const data = await getRentRecordWithPayments(req.auth.uid, req.params.id);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function updateRentController(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.auth) throw new HttpError(401, 'Unauthorized', 'UNAUTHORIZED');
    const data = await updateRentRecord(
      req.auth.uid,
      req.params.id,
      req.body as UpdateRentInput,
    );
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

/* --- PAYMENTS --- */

export async function listPaymentsController(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.auth) throw new HttpError(401, 'Unauthorized', 'UNAUTHORIZED');
    const data = await listPayments(req.auth.uid, {
      houseId: req.query.houseId as string | undefined,
      tenantId: req.query.tenantId as string | undefined,
      month: req.query.month ? Number(req.query.month) : undefined,
      year: req.query.year ? Number(req.query.year) : undefined,
      paymentDate: req.query.paymentDate as string | undefined,
    });
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function createPaymentController(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.auth) throw new HttpError(401, 'Unauthorized', 'UNAUTHORIZED');
    const data = await recordPayment(req.auth.uid, req.body as CreatePaymentInput);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getPaymentController(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.auth) throw new HttpError(401, 'Unauthorized', 'UNAUTHORIZED');
    const data = await getPaymentById(req.auth.uid, req.params.id);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function reversePaymentController(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.auth) throw new HttpError(401, 'Unauthorized', 'UNAUTHORIZED');
    const data = await reversePayment(
      req.auth.uid,
      req.params.id,
      req.body as ReversePaymentInput,
    );
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

/* --- ADVANCE --- */

export async function listAdvanceController(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.auth) throw new HttpError(401, 'Unauthorized', 'UNAUTHORIZED');
    const data = await listAdvanceTransactions(req.auth.uid, {
      houseId: req.query.houseId as string | undefined,
      tenantId: req.query.tenantId as string | undefined,
    });
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function createAdvanceController(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.auth) throw new HttpError(401, 'Unauthorized', 'UNAUTHORIZED');
    const data = await recordAdvanceTransaction(
      req.auth.uid,
      req.body as CreateAdvanceInput,
    );
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getAdvanceController(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.auth) throw new HttpError(401, 'Unauthorized', 'UNAUTHORIZED');
    const data = await getAdvanceById(req.auth.uid, req.params.id);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

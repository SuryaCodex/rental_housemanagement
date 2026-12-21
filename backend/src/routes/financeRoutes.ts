import { Router } from 'express';

import {
  createAdvanceController,
  createPaymentController,
  createRentController,
  getAdvanceController,
  getPaymentController,
  getRentController,
  listAdvanceController,
  listPaymentsController,
  listRentController,
  reversePaymentController,
  updateRentController,
} from '../controllers/financeController';
import { requireAuth } from '../middleware/authMiddleware';
import { validateRequest } from '../middleware/validateMiddleware';
import {
  AdvanceQuerySchema,
  CreateAdvanceSchema,
  CreatePaymentSchema,
  CreateRentSchema,
  PaymentQuerySchema,
  RentQuerySchema,
  ReversePaymentSchema,
  UpdateRentSchema,
} from '../validators/financeValidator';

export const rentRouter = Router();
rentRouter.use(requireAuth);
rentRouter.get('/', validateRequest({ query: RentQuerySchema }), listRentController);
rentRouter.post('/', validateRequest({ body: CreateRentSchema }), createRentController);
rentRouter.get('/:id', getRentController);
rentRouter.put('/:id', validateRequest({ body: UpdateRentSchema }), updateRentController);

export const paymentRouter = Router();
paymentRouter.use(requireAuth);
paymentRouter.get('/', validateRequest({ query: PaymentQuerySchema }), listPaymentsController);
paymentRouter.post('/', validateRequest({ body: CreatePaymentSchema }), createPaymentController);
paymentRouter.get('/:id', getPaymentController);
paymentRouter.post(
  '/:id/reverse',
  validateRequest({ body: ReversePaymentSchema }),
  reversePaymentController,
);

export const advanceRouter = Router();
advanceRouter.use(requireAuth);
advanceRouter.get('/', validateRequest({ query: AdvanceQuerySchema }), listAdvanceController);
advanceRouter.post('/', validateRequest({ body: CreateAdvanceSchema }), createAdvanceController);
advanceRouter.get('/:id', getAdvanceController);

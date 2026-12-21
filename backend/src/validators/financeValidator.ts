import { z } from 'zod';

import {
  IsoDateSchema,
  RentMonthSchema,
  RentYearSchema,
} from '../utils/dateUtils';

export const PaymentMethodSchema = z.enum([
  'Cash',
  'UPI',
  'Bank transfer',
  'Other',
]);

export const AdvanceTypeSchema = z.enum([
  'Initial Advance',
  'Additional Advance',
  'Partial Refund',
  'Full Refund',
  'Adjustment',
]);

export const CreateRentSchema = z.object({
  tenancyId: z.string().trim().min(1, 'Tenancy ID is required'),
  rentMonth: RentMonthSchema,
  rentYear: RentYearSchema,
  dueDate: IsoDateSchema.optional(),
  rentAmount: z.coerce.number().finite().positive().max(10000000).optional(),
  notes: z.string().trim().max(500).optional().transform((v) => v || ''),
});

export const UpdateRentSchema = z.object({
  dueDate: IsoDateSchema.optional(),
  notes: z.string().trim().max(500).optional(),
});

export const RentQuerySchema = z.object({
  houseId: z.string().trim().optional(),
  tenantId: z.string().trim().optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
  status: z.enum(['Paid', 'Partially Paid', 'Pending', 'Overdue']).optional(),
});

export const CreatePaymentSchema = z.object({
  rentRecordId: z.string().trim().min(1, 'Rent record ID is required'),
  paymentDate: IsoDateSchema,
  amountReceived: z.coerce
    .number()
    .finite()
    .positive('Payment amount must be greater than 0')
    .max(10000000),
  paymentMethod: PaymentMethodSchema,
  referenceNumber: z.string().trim().max(100).optional().transform((v) => v || ''),
  notes: z.string().trim().max(500).optional().transform((v) => v || ''),
});

export const ReversePaymentSchema = z.object({
  paymentDate: IsoDateSchema.optional(),
  reason: z.string().trim().min(3, 'Please provide a reason for reversal').max(300),
});

export const PaymentQuerySchema = z.object({
  houseId: z.string().trim().optional(),
  tenantId: z.string().trim().optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
  paymentDate: IsoDateSchema.optional(),
});

export const CreateAdvanceSchema = z.object({
  tenantId: z.string().trim().min(1, 'Tenant is required'),
  transactionDate: IsoDateSchema,
  type: AdvanceTypeSchema,
  amount: z.coerce
    .number()
    .finite()
    .positive('Amount must be greater than 0')
    .max(100000000),
  notes: z.string().trim().max(500).optional().transform((v) => v || ''),
});

export const AdvanceQuerySchema = z.object({
  houseId: z.string().trim().optional(),
  tenantId: z.string().trim().optional(),
});

export type CreateRentInput = z.infer<typeof CreateRentSchema>;
export type UpdateRentInput = z.infer<typeof UpdateRentSchema>;
export type CreatePaymentInput = z.infer<typeof CreatePaymentSchema>;
export type ReversePaymentInput = z.infer<typeof ReversePaymentSchema>;
export type CreateAdvanceInput = z.infer<typeof CreateAdvanceSchema>;
export type PaymentMethod = z.infer<typeof PaymentMethodSchema>;
export type AdvanceType = z.infer<typeof AdvanceTypeSchema>;

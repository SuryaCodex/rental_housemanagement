import { z } from 'zod';

import { IsoDateSchema } from '../utils/dateUtils';

export const OccupancyStatusSchema = z.enum(['Active', 'Moved Out']);

export const CreateTenantSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(100),
  mobile: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{7,15}$/, 'Enter a valid mobile number'),
  email: z
    .union([z.string().trim().email('Enter a valid email address'), z.literal('')])
    .optional()
    .transform((val) => val || ''),
  houseId: z.string().trim().min(1, 'Please select a house'),
  joiningDate: IsoDateSchema,
  agreedMonthlyRent: z.coerce
    .number()
    .finite()
    .positive('Agreed monthly rent must be greater than 0')
    .max(10000000),
  advancePaid: z.coerce
    .number()
    .finite()
    .min(0, 'Advance paid cannot be negative')
    .max(100000000)
    .default(0),
  notes: z
    .string()
    .trim()
    .max(500)
    .optional()
    .transform((val) => val || ''),
});

export const UpdateTenantSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  mobile: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{7,15}$/)
    .optional(),
  email: z
    .union([z.string().trim().email(), z.literal('')])
    .optional(),
  agreedMonthlyRent: z.coerce.number().finite().positive().max(10000000).optional(),
  notes: z.string().trim().max(500).optional(),
});

export const MoveOutSchema = z.object({
  moveOutDate: IsoDateSchema.optional(),
  notes: z.string().trim().max(500).optional(),
});

export const TenantQuerySchema = z.object({
  status: OccupancyStatusSchema.optional(),
  houseId: z.string().trim().optional(),
  search: z.string().trim().max(100).optional(),
});

export type CreateTenantInput = z.infer<typeof CreateTenantSchema>;
export type UpdateTenantInput = z.infer<typeof UpdateTenantSchema>;
export type MoveOutInput = z.infer<typeof MoveOutSchema>;
export type OccupancyStatus = z.infer<typeof OccupancyStatusSchema>;

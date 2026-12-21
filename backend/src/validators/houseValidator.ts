import { z } from 'zod';

export const HouseStatusSchema = z.enum(['Vacant', 'Occupied', 'Archived']);

export const CreateHouseSchema = z.object({
  houseName: z.string().trim().min(2, 'House name must be at least 2 characters').max(100),
  location: z.string().trim().min(2, 'Location is required').max(100),
  address: z.string().trim().min(4, 'Complete address is required').max(300),
  monthlyRent: z.coerce
    .number()
    .finite()
    .positive('Monthly rent must be greater than 0')
    .max(10000000, 'Monthly rent is too large'),
  defaultAdvance: z.coerce
    .number()
    .finite()
    .min(0, 'Default advance cannot be negative')
    .max(100000000, 'Default advance is too large'),
  rooms: z
    .union([z.coerce.number().int().min(1).max(100), z.literal(''), z.null()])
    .optional()
    .transform((val) => (val === '' || val === null || val === undefined ? null : val)),
  description: z
    .string()
    .trim()
    .max(500)
    .optional()
    .transform((val) => (val ? val : '')),
  houseCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]{2,20}$/, 'House ID must be 2–20 letters, numbers, or hyphens')
    .optional(),
});

export const UpdateHouseSchema = z.object({
  houseName: z.string().trim().min(2).max(100).optional(),
  location: z.string().trim().min(2).max(100).optional(),
  address: z.string().trim().min(4).max(300).optional(),
  monthlyRent: z.coerce.number().finite().positive().max(10000000).optional(),
  defaultAdvance: z.coerce.number().finite().min(0).max(100000000).optional(),
  rooms: z
    .union([z.coerce.number().int().min(1).max(100), z.literal(''), z.null()])
    .optional()
    .transform((val) => (val === '' || val === null ? null : val)),
  description: z.string().trim().max(500).optional(),
  status: z.enum(['Vacant', 'Archived']).optional(),
});

export const HouseQuerySchema = z.object({
  status: HouseStatusSchema.optional(),
  search: z.string().trim().max(100).optional(),
});

export type CreateHouseInput = z.infer<typeof CreateHouseSchema>;
export type UpdateHouseInput = z.infer<typeof UpdateHouseSchema>;
export type HouseStatus = z.infer<typeof HouseStatusSchema>;

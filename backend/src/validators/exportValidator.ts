import { z } from 'zod';

export const ExportScopeSchema = z.enum(['complete', 'house', 'month', 'year']);

export const PdfReportTypeSchema = z.enum([
  'complete',
  'house',
  'tenant',
  'monthly',
  'payments',
  'advance',
  'summary',
]);

export const ExportQuerySchema = z.object({
  scope: ExportScopeSchema.default('complete'),
  houseId: z.string().trim().optional(),
  tenantId: z.string().trim().optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
  reportType: PdfReportTypeSchema.optional(),
});

export type ExportScope = z.infer<typeof ExportScopeSchema>;
export type PdfReportType = z.infer<typeof PdfReportTypeSchema>;
export type ExportQuery = z.infer<typeof ExportQuerySchema>;

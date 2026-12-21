import { Router } from 'express';

import {
  exportExcelController,
  exportPdfController,
  exportWordController,
} from '../controllers/exportController';
import { requireAuth } from '../middleware/authMiddleware';
import { validateRequest } from '../middleware/validateMiddleware';
import { ExportQuerySchema } from '../validators/exportValidator';

const exportRouter = Router();
exportRouter.use(requireAuth);

exportRouter.get(
  '/excel',
  validateRequest({ query: ExportQuerySchema }),
  exportExcelController,
);
exportRouter.get(
  '/pdf',
  validateRequest({ query: ExportQuerySchema }),
  exportPdfController,
);
exportRouter.get(
  '/word',
  validateRequest({ query: ExportQuerySchema }),
  exportWordController,
);

export default exportRouter;

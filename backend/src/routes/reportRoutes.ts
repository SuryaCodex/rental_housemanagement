import { Router } from 'express';

import {
  dashboardController,
  houseReportController,
  monthlyReportController,
} from '../controllers/reportController';
import { requireAuth } from '../middleware/authMiddleware';

const reportRouter = Router();
reportRouter.use(requireAuth);

reportRouter.get('/dashboard', dashboardController);
reportRouter.get('/monthly', monthlyReportController);
reportRouter.get('/house/:id', houseReportController);

export default reportRouter;

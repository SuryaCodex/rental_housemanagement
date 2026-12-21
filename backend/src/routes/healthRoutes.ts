import { Router } from 'express';

import {
  getFirebaseAdminMode,
  isFirebaseAdminReady,
} from '../config/firebase';

const healthRouter = Router();

healthRouter.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    data: {
      service: 'Rental House Manager API',
      status: 'ok',
      firebaseAdminReady: isFirebaseAdminReady(),
      firebaseMode: getFirebaseAdminMode(),
      timestamp: new Date().toISOString(),
    },
  });
});

export default healthRouter;

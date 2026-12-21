import { Router } from 'express';

import {
  getMeController,
  verifyTokenController,
} from '../controllers/authController';
import { requireAuth } from '../middleware/authMiddleware';

const authRouter = Router();

authRouter.post('/verify', requireAuth, verifyTokenController);
authRouter.get('/me', requireAuth, getMeController);

export default authRouter;

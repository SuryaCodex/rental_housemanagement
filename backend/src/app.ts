import cors from 'cors';
import express from 'express';
import helmet from 'helmet';

import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware';
import authRouter from './routes/authRoutes';
import exportRouter from './routes/exportRoutes';
import { advanceRouter, paymentRouter, rentRouter } from './routes/financeRoutes';
import healthRouter from './routes/healthRoutes';
import houseRouter from './routes/houseRoutes';
import reportRouter from './routes/reportRoutes';
import tenantRouter from './routes/tenantRoutes';

function isOriginAllowed(origin: string): boolean {
  if (env.corsOrigins.includes(origin)) return true;
  if (env.NODE_ENV === 'development' && !env.isCloudRuntime) return true;

  // Firebase Hosting domains for this project (live + preview channels).
  const projectId = env.firebaseProjectId;
  if (projectId) {
    if (
      origin === `https://${projectId}.web.app` ||
      origin === `https://${projectId}.firebaseapp.com`
    ) {
      return true;
    }
    if (origin.startsWith(`https://${projectId}--`) && origin.endsWith('.web.app')) {
      return true;
    }
  }

  return false;
}

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow mobile native requests (no Origin header) and configured web origins
        if (!origin || isOriginAllowed(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error('Origin not allowed by CORS'));
      },
      credentials: true,
    }),
  );

  app.use(express.json({ limit: '2mb' }));

  app.use('/api', healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/houses', houseRouter);
  app.use('/api/tenants', tenantRouter);
  app.use('/api/rent', rentRouter);
  app.use('/api/payments', paymentRouter);
  app.use('/api/advance', advanceRouter);
  app.use('/api/reports', reportRouter);
  app.use('/api/exports', exportRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

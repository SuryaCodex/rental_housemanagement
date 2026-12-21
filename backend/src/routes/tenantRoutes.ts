import { Router } from 'express';

import {
  createTenantController,
  getTenantController,
  listTenantsController,
  moveOutTenantController,
  updateTenantController,
} from '../controllers/tenantController';
import { requireAuth } from '../middleware/authMiddleware';
import { validateRequest } from '../middleware/validateMiddleware';
import {
  CreateTenantSchema,
  MoveOutSchema,
  TenantQuerySchema,
  UpdateTenantSchema,
} from '../validators/tenantValidator';

const tenantRouter = Router();

tenantRouter.use(requireAuth);

tenantRouter.get('/', validateRequest({ query: TenantQuerySchema }), listTenantsController);
tenantRouter.post('/', validateRequest({ body: CreateTenantSchema }), createTenantController);
tenantRouter.get('/:id', getTenantController);
tenantRouter.put('/:id', validateRequest({ body: UpdateTenantSchema }), updateTenantController);
tenantRouter.post('/:id/move-out', validateRequest({ body: MoveOutSchema }), moveOutTenantController);
tenantRouter.delete('/:id', moveOutTenantController);

export default tenantRouter;

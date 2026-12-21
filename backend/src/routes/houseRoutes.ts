import { Router } from 'express';

import {
  createHouseController,
  deleteHouseController,
  getHouseController,
  listHousesController,
  updateHouseController,
} from '../controllers/houseController';
import { requireAuth } from '../middleware/authMiddleware';
import { validateRequest } from '../middleware/validateMiddleware';
import {
  CreateHouseSchema,
  HouseQuerySchema,
  UpdateHouseSchema,
} from '../validators/houseValidator';

const houseRouter = Router();

houseRouter.use(requireAuth);

houseRouter.get('/', validateRequest({ query: HouseQuerySchema }), listHousesController);
houseRouter.post('/', validateRequest({ body: CreateHouseSchema }), createHouseController);
houseRouter.get('/:id', getHouseController);
houseRouter.put('/:id', validateRequest({ body: UpdateHouseSchema }), updateHouseController);
houseRouter.delete('/:id', deleteHouseController);

export default houseRouter;

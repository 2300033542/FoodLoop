import { Router } from 'express';
import * as requestController from '../controllers/requestController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { rejectRequestSchema } from '../validators/requestValidators.js';

const router = Router();

router.get('/', requireAuth, requireRole('donor', 'ngo', 'admin'), requestController.listRequests);
router.post('/:id/approve', requireAuth, requireRole('donor', 'admin'), requestController.approveRequest);
router.post('/:id/reject', requireAuth, requireRole('donor', 'admin'), validate(rejectRequestSchema), requestController.rejectRequest);

export default router;

import { Router } from 'express';
import * as deliveryController from '../controllers/deliveryController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import {
  assignVolunteerSchema,
  confirmDeliverySchema,
  updateDeliveryStatusSchema,
} from '../validators/deliveryValidators.js';

const router = Router();

router.get('/', requireAuth, requireRole('volunteer', 'ngo', 'donor', 'admin'), deliveryController.listDeliveries);
router.get('/volunteers', requireAuth, requireRole('ngo', 'donor', 'admin'), deliveryController.listVolunteers);
router.post('/:id/accept', requireAuth, requireRole('volunteer'), deliveryController.acceptPickup);
router.post('/:id/assign', requireAuth, requireRole('ngo', 'donor', 'admin'), validate(assignVolunteerSchema), deliveryController.assignVolunteer);
router.patch('/:id/status', requireAuth, requireRole('volunteer', 'admin'), validate(updateDeliveryStatusSchema), deliveryController.updateDeliveryStatus);
router.post('/:id/confirm', requireAuth, requireRole('ngo', 'admin'), validate(confirmDeliverySchema), deliveryController.confirmDelivery);

export default router;

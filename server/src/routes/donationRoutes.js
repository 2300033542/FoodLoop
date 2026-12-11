import { Router } from 'express';
import * as donationController from '../controllers/donationController.js';
import * as requestController from '../controllers/requestController.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import {
  cancelDonationSchema,
  createDonationSchema,
  donationQuerySchema,
  reportDonationSchema,
  updateDonationSchema,
} from '../validators/donationValidators.js';
import { createRequestSchema } from '../validators/requestValidators.js';

const router = Router();

router.get('/', optionalAuth, validate(donationQuerySchema, 'query'), donationController.listDonations);
router.get('/mine', requireAuth, requireRole('donor', 'admin'), donationController.listMyDonations);
router.post('/', requireAuth, requireRole('donor', 'admin'), validate(createDonationSchema), donationController.createDonation);
router.get('/:id', optionalAuth, donationController.getDonationById);
router.patch('/:id', requireAuth, requireRole('donor', 'admin'), validate(updateDonationSchema), donationController.updateDonation);
router.post('/:id/cancel', requireAuth, requireRole('donor', 'admin'), validate(cancelDonationSchema), donationController.cancelDonation);
router.post('/:id/report', requireAuth, validate(reportDonationSchema), donationController.reportDonation);
router.post('/:id/requests', requireAuth, requireRole('ngo'), validate(createRequestSchema), requestController.createRequest);

export default router;

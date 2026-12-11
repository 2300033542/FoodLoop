import { Router } from 'express';
import * as adminController from '../controllers/adminController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { adminReviewReportSchema, adminUpdateUserSchema } from '../validators/adminValidators.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));

router.get('/overview', adminController.getAdminOverview);
router.get('/users', adminController.listUsers);
router.patch('/users/:id', validate(adminUpdateUserSchema), adminController.updateUser);
router.get('/reports', adminController.listReportedDonations);
router.patch('/reports/:donationId/:reportId', validate(adminReviewReportSchema), adminController.reviewDonationReport);

export default router;

import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { optionalAuth, requireAuth } from '../middleware/authMiddleware.js';
import { authRateLimiter } from '../middleware/rateLimitMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
  updateProfileSchema,
} from '../validators/authValidators.js';

const router = Router();

router.get('/csrf-token', authController.getCsrfToken);
router.post('/register', authRateLimiter, validate(registerSchema), authController.register);
router.post('/login', authRateLimiter, validate(loginSchema), authController.login);
router.post('/logout', optionalAuth, authController.logout);
router.get('/me', requireAuth, authController.me);
router.patch('/profile', requireAuth, validate(updateProfileSchema), authController.updateProfile);
router.patch('/password', requireAuth, validate(changePasswordSchema), authController.changePassword);

export default router;

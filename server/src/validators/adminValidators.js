import { z } from 'zod';
import { USER_ROLES } from '../models/User.js';

export const adminUpdateUserSchema = z.object({
  role: z.enum(USER_ROLES).optional(),
  isActive: z.boolean().optional(),
});

export const adminReviewReportSchema = z.object({
  status: z.enum(['Reviewed', 'Dismissed']),
});

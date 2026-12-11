import { z } from 'zod';
import { SELF_REGISTER_ROLES } from '../models/User.js';

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(100),
  email: z.string().trim().email('Valid email address is required.').max(160),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(100)
    .regex(/[A-Za-z]/, 'Password must contain at least one letter.')
    .regex(/[0-9]/, 'Password must contain at least one number.'),
  role: z.enum(SELF_REGISTER_ROLES, {
    errorMap: () => ({ message: 'Role must be donor, ngo, or volunteer.' }),
  }),
  organizationName: z.string().trim().max(140).optional().default(''),
  phone: z.string().trim().max(30).optional().default(''),
  address: z.string().trim().max(240).optional().default(''),
  city: z.string().trim().max(100).optional().default(''),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email address is required.'),
  password: z.string().min(1, 'Password is required.'),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  organizationName: z.string().trim().max(140).optional(),
  phone: z.string().trim().max(30).optional(),
  address: z.string().trim().max(240).optional(),
  city: z.string().trim().max(100).optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.'),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters.')
    .max(100)
    .regex(/[A-Za-z]/, 'New password must contain at least one letter.')
    .regex(/[0-9]/, 'New password must contain at least one number.'),
});

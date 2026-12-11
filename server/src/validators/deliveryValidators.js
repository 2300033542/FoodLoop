import { z } from 'zod';

export const assignVolunteerSchema = z.object({
  volunteerId: z.string().trim().min(1, 'Volunteer ID is required.').optional(),
});

export const updateDeliveryStatusSchema = z.object({
  status: z.enum(['Collected', 'Delivered']),
  notes: z.string().trim().max(500).optional().default(''),
});

export const confirmDeliverySchema = z.object({
  notes: z.string().trim().max(500).optional().default(''),
});

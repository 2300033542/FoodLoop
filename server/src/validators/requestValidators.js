import { z } from 'zod';

export const createRequestSchema = z.object({
  requestedQuantity: z.coerce.number().positive('Requested quantity must be positive.'),
  message: z.string().trim().max(500).optional().default(''),
});

export const rejectRequestSchema = z.object({
  rejectionReason: z.string().trim().max(300).optional().default(''),
});

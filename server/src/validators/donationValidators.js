import { z } from 'zod';
import {
  ALLERGEN_STATUSES,
  FOOD_CATEGORIES,
  QUANTITY_UNITS,
  STORAGE_TYPES,
} from '../models/Donation.js';

const safeImageUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(
    (val) => !val || val.startsWith('https://') || val.startsWith('http://') || val.startsWith('/'),
    'Image URL must start with http://, https://, or /'
  )
  .optional()
  .default('');

const coordinatesSchema = z
  .object({
    lat: z.coerce.number().min(-90).max(90),
    lng: z.coerce.number().min(-180).max(180),
  })
  .optional();

export const createDonationSchema = z
  .object({
    foodName: z.string().trim().min(2).max(140),
    category: z.enum(FOOD_CATEGORIES),
    description: z.string().trim().min(5).max(1000),
    quantity: z.coerce.number().positive('Quantity must be greater than 0.'),
    quantityUnit: z.enum(QUANTITY_UNITS),
    preparationTime: z.coerce.date(),
    collectionDeadline: z.coerce.date(),
    pickupArea: z.string().trim().min(2).max(120),
    pickupAddress: z.string().trim().min(5).max(280),
    pickupInstructions: z.string().trim().max(400).optional().default(''),
    coordinates: coordinatesSchema,
    storageInfo: z.enum(STORAGE_TYPES),
    allergenStatus: z.enum(ALLERGEN_STATUSES).default('unknown'),
    allergens: z.array(z.string().trim().min(1).max(60)).max(20).optional().default([]),
    contactName: z.string().trim().min(2).max(100),
    contactPhone: z.string().trim().min(5).max(30),
    imageUrl: safeImageUrlSchema,
    safetyDeclarationAccepted: z.literal(true, {
      errorMap: () => ({
        message: 'You must accept the donor food safety declaration.',
      }),
    }),
  })
  .superRefine((data, ctx) => {
    const now = new Date();
    if (data.collectionDeadline <= data.preparationTime) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['collectionDeadline'],
        message: 'Collection deadline must be after the preparation time.',
      });
    }
    if (data.collectionDeadline <= now) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['collectionDeadline'],
        message: 'Collection deadline must be in the future.',
      });
    }
    if (data.allergenStatus === 'known' && (!data.allergens || data.allergens.length === 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['allergens'],
        message: 'Please list allergens when allergen status is marked as known.',
      });
    }
  });

export const updateDonationSchema = z
  .object({
    foodName: z.string().trim().min(2).max(140).optional(),
    category: z.enum(FOOD_CATEGORIES).optional(),
    description: z.string().trim().min(5).max(1000).optional(),
    quantity: z.coerce.number().positive().optional(),
    quantityUnit: z.enum(QUANTITY_UNITS).optional(),
    preparationTime: z.coerce.date().optional(),
    collectionDeadline: z.coerce.date().optional(),
    pickupArea: z.string().trim().min(2).max(120).optional(),
    pickupAddress: z.string().trim().min(5).max(280).optional(),
    pickupInstructions: z.string().trim().max(400).optional(),
    coordinates: coordinatesSchema,
    storageInfo: z.enum(STORAGE_TYPES).optional(),
    allergenStatus: z.enum(ALLERGEN_STATUSES).optional(),
    allergens: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
    contactName: z.string().trim().min(2).max(100).optional(),
    contactPhone: z.string().trim().min(5).max(30).optional(),
    imageUrl: safeImageUrlSchema,
  })
  .superRefine((data, ctx) => {
    if (data.preparationTime && data.collectionDeadline && data.collectionDeadline <= data.preparationTime) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['collectionDeadline'],
        message: 'Collection deadline must be after preparation time.',
      });
    }
    if (data.collectionDeadline && data.collectionDeadline <= new Date()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['collectionDeadline'],
        message: 'Collection deadline must be in the future.',
      });
    }
  });

export const cancelDonationSchema = z.object({
  reason: z.string().trim().min(3, 'Please provide a cancellation reason.').max(300),
});

export const reportDonationSchema = z.object({
  reason: z.string().trim().min(3, 'Report reason is required.').max(160),
  details: z.string().trim().max(600).optional().default(''),
});

export const donationQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  category: z.enum([...FOOD_CATEGORIES, 'all']).optional().default('all'),
  availability: z.enum(['available', 'all', 'expired', 'reserved', 'completed']).optional().default('available'),
  sortBy: z.enum(['deadline', 'newest', 'oldest']).optional().default('deadline'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(9),
});

const { z } = require('zod');

const positiveInt = z.coerce.number().int().positive('Invalid ID');
const isoDate = z
  .string()
  .refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid date')
  .optional();

// Additions: quantity must be a positive integer. Batch/expiry optional.
const inSchema = z.object({
  productId: positiveInt,
  variantId: positiveInt.optional().nullable(),
  quantity: z.coerce.number().int().positive('Quantity must be a positive whole number'),
  reason: z.string().max(300).optional(),
  batchNumber: z.string().max(100).optional(),
  expiryDate: isoDate,
  reference: z.string().max(120).optional(),
});

// Removals: quantity positive; batch/expiry not applicable.
const outSchema = z.object({
  productId: positiveInt,
  variantId: positiveInt.optional().nullable(),
  quantity: z.coerce.number().int().positive('Quantity must be a positive whole number'),
  reason: z.string().max(300).optional(),
  reference: z.string().max(120).optional(),
});

// Adjustment: signed non-zero delta, reason required.
const adjustmentSchema = z.object({
  productId: positiveInt,
  variantId: positiveInt.optional().nullable(),
  delta: z.coerce.number().int().refine((n) => n !== 0, 'Adjustment cannot be zero'),
  reason: z.string().min(2, 'A reason is required').max(300),
});

const logsQuerySchema = z.object({
  product: positiveInt.optional(),
  type: z.enum(['stockIn', 'stockOut', 'adjustment', 'transfer', 'damage', 'purchase']).optional(),
  from: isoDate,
  to: isoDate,
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

const expiringQuerySchema = z.object({
  days: z.coerce.number().int().min(0).max(1000).optional().default(30),
  limit: z.coerce.number().int().min(1).max(500).optional().default(100),
});

module.exports = {
  inSchema,
  outSchema,
  adjustmentSchema,
  logsQuerySchema,
  expiringQuerySchema,
};

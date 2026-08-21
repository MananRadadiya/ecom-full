const { z } = require('zod');

// Safe ISO date -> Date. Rejects invalid dates instead of producing "Invalid Date".
const isoDate = z.preprocess(
  (arg) => (arg === '' || arg === null ? undefined : arg),
  z.string()
    .refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid date')
    .transform((v) => new Date(v))
    .optional()
);

const isoEndDate = z.preprocess(
  (arg) => (arg === '' || arg === null ? undefined : arg),
  z.string()
    .refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid date')
    .transform((v) => {
      const d = new Date(v);
      d.setUTCHours(23, 59, 59, 999);
      return d;
    })
    .optional()
);

const baseRange = {
  from: isoDate,
  to: isoEndDate,
};

const salesQuerySchema = z.object({
  period: z.enum(['daily', 'weekly', 'monthly', 'yearly', 'custom']).optional().default('daily'),
  ...baseRange,
}).refine(
  (q) => !(q.from && q.to) || q.from <= q.to,
  { message: '`from` must be before or equal to `to`', path: ['from'] }
);

const productQuerySchema = z.object({
  metric: z.enum(['quantity', 'revenue']).optional().default('quantity'),
  limit: z.coerce.number().int().min(1).max(50).optional().default(10),
  ...baseRange,
});

const categoryQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
  ...baseRange,
});

const rangeQuerySchema = z.object({ ...baseRange });

const inventoryQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).optional().default(50),
});

const couponQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
  ...baseRange,
});

const taxQuerySchema = z.object({
  period: z.enum(['daily', 'weekly', 'monthly', 'yearly', 'custom']).optional().default('monthly'),
  ...baseRange,
});

module.exports = {
  salesQuerySchema,
  productQuerySchema,
  categoryQuerySchema,
  rangeQuerySchema,
  inventoryQuerySchema,
  couponQuerySchema,
  taxQuerySchema,
};



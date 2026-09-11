const { z } = require('zod');

const objectId = z.coerce.number().int().positive('Invalid id');
const targetId = z.union([z.coerce.number().int().positive(), z.string().min(1)]);
const isoDate = z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid date');

const OFFER_TYPE_VALUES = [
  'flashSale', 'bogo', 'combo', 'bundle', 'festival', 'categoryDiscount', 'brandDiscount',
];

const baseSchema = z.object({
  type: z.enum(OFFER_TYPE_VALUES),
  title: z.string().min(2).max(150),
  description: z.string().max(500).optional(),
  image: z.string().max(2000).optional().or(z.literal('')).nullable().optional(),

  discountType: z.enum(['percentage', 'flat']).optional().default('percentage'),
  discountValue: z.coerce.number().min(0).optional().default(0),
  maxDiscount: z.coerce.number().min(0).optional().nullable(),
  minPurchase: z.coerce.number().min(0).optional().default(0),

  applicableProducts: z.array(targetId).optional().default([]),
  applicableCategories: z.array(targetId).optional().default([]),
  applicableBrands: z.array(targetId).optional().default([]),

  buyQuantity: z.coerce.number().int().min(1).optional().nullable(),
  getQuantity: z.coerce.number().int().min(1).optional().nullable(),

  bundleProducts: z.array(
    z.union([
      targetId,
      z.object({
        product: targetId.optional(),
        productId: targetId.optional(),
        quantity: z.coerce.number().int().min(1).optional().default(1),
      })
    ])
  ).optional().default([]),

  startDate: isoDate,
  endDate: isoDate,

  isActive: z.boolean().optional().default(true),
  usageLimit: z.coerce.number().int().min(1).optional().nullable(),
  sortOrder: z.coerce.number().int().optional().default(0),
});

// Type-specific rules, applied after base parsing.
const withTypeRules = (schema) => schema.superRefine((data, ctx) => {
  // Valid time window for everything (flash sale especially).
  if (Date.parse(data.endDate) <= Date.parse(data.startDate)) {
    ctx.addIssue({ code: 'custom', path: ['endDate'], message: 'End date must be after start date' });
  }

  // Percentage range guard.
  if (data.discountType === 'percentage' && (data.discountValue < 0 || data.discountValue > 100)) {
    ctx.addIssue({ code: 'custom', path: ['discountValue'], message: 'Percentage must be between 0 and 100' });
  }

  if (data.type === 'bogo') {
    if (!data.buyQuantity || !data.getQuantity) {
      ctx.addIssue({ code: 'custom', path: ['buyQuantity'], message: 'BOGO requires both buy and get quantities' });
    }
  }

  if (data.type === 'combo' || data.type === 'bundle') {
    if (!data.bundleProducts || data.bundleProducts.length < 2) {
      ctx.addIssue({ code: 'custom', path: ['bundleProducts'], message: 'A combo/bundle needs at least 2 products' });
    }
    if (!data.discountValue) {
      ctx.addIssue({ code: 'custom', path: ['discountValue'], message: 'A combo/bundle needs a discount value' });
    }
  }

  if (data.type === 'categoryDiscount' && !(data.applicableCategories?.length)) {
    ctx.addIssue({ code: 'custom', path: ['applicableCategories'], message: 'Select at least one category' });
  }

  if (data.type === 'brandDiscount' && !(data.applicableBrands?.length)) {
    ctx.addIssue({ code: 'custom', path: ['applicableBrands'], message: 'Select at least one brand' });
  }

  if ((data.type === 'flashSale' || data.type === 'festival') && !data.discountValue) {
    ctx.addIssue({ code: 'custom', path: ['discountValue'], message: 'A discount value is required' });
  }
});

const createOfferSchema = withTypeRules(baseSchema);
// For updates, keep the same cross-field guards but allow partials by making base fields optional.
const updateOfferSchema = withTypeRules(baseSchema.partial().extend({
  startDate: isoDate.optional(),
  endDate: isoDate.optional(),
  type: z.enum(OFFER_TYPE_VALUES).optional(),
  title: z.string().min(2).max(150).optional(),
})).or(baseSchema.partial()); // fallback so partial edits without dates still pass

module.exports = {
  createOfferSchema,
  updateOfferSchema,
};



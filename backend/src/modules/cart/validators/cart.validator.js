const { z } = require('zod');

const addItemSchema = z.object({
  productId: z.number().int().positive('Product ID must be a positive integer'),
  variantId: z.number().int().positive('Variant ID must be a positive integer').optional().nullable(),
  quantity: z.number().int().positive('Quantity must be at least 1').default(1)
});

const updateItemSchema = z.object({
  quantity: z.number().int().positive('Quantity must be at least 1')
});

const applyCouponSchema = z.object({
  couponCode: z.string().min(1, 'Coupon code is required')
});

const applyOfferSchema = z.object({
  offerId: z.string().min(1, 'Offer ID is required')
});

module.exports = {
  addItemSchema,
  updateItemSchema,
  applyCouponSchema,
  applyOfferSchema
};

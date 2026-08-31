const { z } = require('zod');

const updateSettingsSchema = z.object({
  // Site identity
  site: z.object({
    storeName: z.string().max(100).optional(),
    logo: z.string().url().optional().or(z.literal('')),
    currency: z.string().max(10).optional(),
    timezone: z.string().max(60).optional(),
  }).optional(),

  // Delivery (Stage 2)
  deliveryCharge: z.coerce.number().min(0).optional(),
  freeDeliveryThreshold: z.coerce.number().min(0).optional(),
  minOrderAmount: z.coerce.number().min(0).optional(),
  monthlyRevenueGoal: z.coerce.number().min(0).max(1000000000, 'Value is too large').optional(),
  aovTarget: z.coerce.number().min(0).max(1000000000, 'Value is too large').optional(),
  estimatedDeliveryTime: z.string().max(100).optional(),
  isServiceabilityEnabled: z.boolean().optional(),
  serviceablePincodes: z.array(z.string()).optional(),

  // Invoice
  invoice: z.object({
    gstNumber: z.string().max(30).optional(),
    invoicePrefix: z.string().max(10).optional(),
    invoiceFooter: z.string().max(500).optional(),
  }).optional(),

  // Contact
  contact: z.object({
    email: z.string().email().optional().or(z.literal('')),
    phone: z.string().max(20).optional(),
    address: z.string().max(300).optional(),
  }).optional(),

  // Social
  social: z.object({
    facebook: z.string().optional(),
    instagram: z.string().optional(),
    twitter: z.string().optional(),
    youtube: z.string().optional(),
  }).optional(),
});

const slotSchema = z.object({
  label: z.string().min(2, 'Label is required').max(100),
  startTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Start time must be HH:mm'),
  endTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'End time must be HH:mm'),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.coerce.number().int().optional().default(0),
});

const updateSlotSchema = slotSchema.partial();

module.exports = { updateSettingsSchema, slotSchema, updateSlotSchema };



const { z } = require('zod');

const updateProfileSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  email: z.string().email().optional(),
  mobile: z.string().regex(/^[6-9]\d{9}$/, 'Invalid mobile number').optional(),
  currentPassword: z.string().optional(),
  otp: z.string().length(6).optional(),
  useOtpForMobile: z.boolean().optional(),
  notificationPrefs: z.object({
    email: z.boolean().optional(),
    sms: z.boolean().optional(),
    push: z.boolean().optional(),
  }).optional(),
});

const addressSchema = z.object({
  type: z.enum(['home', 'work', 'other']).optional().default('home'),
  name: z.string().min(2, 'Name is required').max(100),
  mobile: z.string().regex(/^[6-9]\d{9}$/, 'Invalid mobile number'),
  addressLine1: z.string().min(5, 'Address is required').max(200),
  addressLine2: z.string().max(200).optional(),
  city: z.string().min(2, 'City is required').max(100),
  state: z.string().min(2, 'State is required').max(100),
  pincode: z.string().regex(/^\d{6}$/, 'Invalid pincode'),
  landmark: z.string().max(200).optional(),
  isDefault: z.boolean().optional().default(false),
  lat: z.number().optional(),
  lng: z.number().optional(),
});

const addSavedPaymentSchema = z.object({
  type: z.enum(['card', 'upi', 'wallet']),
  label: z.string().min(1, 'Label is required').max(100),
  brand: z.string().max(50).optional(),
  last4: z.string().length(4).optional(),
  upiVpa: z.string().max(100).optional(),
  gatewayToken: z.string().max(500).optional(),
  isDefault: z.boolean().optional().default(false),
});

module.exports = {
  updateProfileSchema,
  addressSchema,
  addSavedPaymentSchema,
};

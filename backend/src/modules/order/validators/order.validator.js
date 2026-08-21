const { z } = require('zod');

const createOrderSchema = z.object({
  addressId: z.number().int().positive('Invalid address ID'),
  paymentMethod: z.enum(['cod', 'online'], {
    errorMap: () => ({ message: 'Invalid payment method' }),
  }),
  customerNote: z.string().max(500).nullable().optional(),
  deliverySlotId: z.number().int().positive().nullable().optional(),
  expectedTotal: z.number().positive().optional(),
});

module.exports = {
  createOrderSchema,
};

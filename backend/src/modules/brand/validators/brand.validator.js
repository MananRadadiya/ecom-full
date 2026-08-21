const { z } = require('zod');

const createBrandSchema = z.object({
  name: z.string().min(2).max(100),
  description: z.string().max(500).optional(),
  logo: z.string().optional(),
  banner: z.string().optional(),
  website: z.string().url().optional().or(z.literal('')),
  country: z.string().max(100).optional(),
  isActive: z.preprocess(v => v === true || v === 'true' || v === 1 || v === '1', z.boolean()).optional().default(true),
  isFeatured: z.preprocess(v => v === true || v === 'true' || v === 1 || v === '1', z.boolean()).optional().default(false),
  metaTitle: z.string().max(100).optional(),
  metaDescription: z.string().max(200).optional(),
});

const updateBrandSchema = createBrandSchema.partial();

module.exports = {
  createBrandSchema,
  updateBrandSchema,
};

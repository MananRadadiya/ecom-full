const { z } = require('zod');

const createCategorySchema = z.object({
  name: z.string().min(2).max(100),
  description: z.string().max(500).optional(),
  image: z.string().url().optional().or(z.literal('')),
  banner: z.string().url().optional().or(z.literal('')),
  icon: z.string().max(50).optional(),
  parent: z.string().optional().nullable(),
  isActive: z.preprocess(v => v === true || v === 'true' || v === 1 || v === '1', z.boolean()).optional().default(true),
  isFeatured: z.preprocess(v => v === true || v === 'true' || v === 1 || v === '1', z.boolean()).optional().default(false),
  sortOrder: z.coerce.number().int().optional().default(0),
  metaTitle: z.string().max(100).optional(),
  metaDescription: z.string().max(200).optional(),
  metaKeywords: z.array(z.string()).optional(),
});

const updateCategorySchema = createCategorySchema.partial();

module.exports = {
  createCategorySchema,
  updateCategorySchema,
};

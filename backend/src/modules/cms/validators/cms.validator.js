const { z } = require('zod');

const createCmsPageSchema = z.object({
  title: z.string().min(2, 'Title must be at least 2 characters').max(150),
  slug: z.string().max(150).optional(),
  content: z.string().optional().default(''),
  isActive: z.boolean().optional().default(true),
  metaTitle: z.string().max(150).optional(),
  metaDescription: z.string().max(300).optional(),
  sortOrder: z.coerce.number().int().optional().default(0),
});

const updateCmsPageSchema = createCmsPageSchema.partial();

module.exports = {
  createCmsPageSchema,
  updateCmsPageSchema,
};
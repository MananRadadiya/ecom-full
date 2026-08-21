const { z } = require('zod');

const variantSchema = z.object({
  name: z.string().min(1).max(50),
  sku: z.string().min(1).max(100),
  price: z.coerce.number().min(0),
  mrp: z.coerce.number().min(0),
  stock: z.coerce.number().int().min(0).optional().default(0),
  weight: z.coerce.number().min(0).optional(),
  unit: z.enum(['g', 'kg', 'ml', 'L', 'pcs', 'pack', 'box']).optional(),
  isDefault: z.boolean().optional().default(false),
  barcode: z.string().optional(),
});

const createProductSchema = z.object({
  name: z.string().min(2).max(200),
  description: z.string().max(3000).optional(),
  shortDescription: z.string().max(500).optional(),
  category: z.coerce.string().min(1, 'Category is required'),
  brand: z.coerce.string().optional().nullable(),
  price: z.coerce.number().min(0).optional(),
  mrp: z.coerce.number().min(0).optional(),
  sku: z.string().max(100).optional(),
  thumbnail: z.string().optional().nullable(),
  images: z.array(z.string()).optional(),
  manufacturer: z.string().max(200).optional().nullable(),
  videoUrl: z.string().optional().nullable(),
  hasVariants: z.boolean().optional().default(false),
  variants: z.array(variantSchema).optional(),
  stock: z.coerce.number().int().min(0).optional().default(0),
  lowStockThreshold: z.coerce.number().int().min(0).optional().default(10),
  trackInventory: z.boolean().optional().default(true),
  countryOfOrigin: z.string().max(100).optional(),
  expiryDays: z.coerce.number().int().min(0).optional(),
  storageInstructions: z.string().max(500).optional(),
  ingredients: z.string().max(2000).optional(),
  nutritionalInfo: z.any().optional(),
  allergens: z.array(z.string()).optional(),
  certifications: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
  isActive: z.boolean().optional().default(true),
  isFeatured: z.boolean().optional().default(false),
  isBestSeller: z.boolean().optional().default(false),
  isNewArrival: z.boolean().optional().default(false),
  isOrganic: z.boolean().optional().default(false),
  metaTitle: z.string().max(100).optional(),
  metaDescription: z.string().max(200).optional(),
  metaKeywords: z.array(z.string()).optional(),
  sortOrder: z.coerce.number().int().optional().default(0),
});

const updateProductSchema = createProductSchema.partial();

const productQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  sort: z.string().optional().default('-createdAt'),
  search: z.string().optional(),
  category: z.string().optional(),
  brand: z.string().optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  isActive: z.string().optional(),
  isFeatured: z.string().optional(),
  isOrganic: z.string().optional(),
  status: z.string().optional(),
});

module.exports = {
  createProductSchema,
  updateProductSchema,
  productQuerySchema,
};

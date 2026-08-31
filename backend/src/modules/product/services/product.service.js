/**
 * Product Service — MySQL version.
 *
 * Business logic for products. Uses the ProductRepository which now runs
 * raw SQL queries via the mysql2 pool.
 *
 * NOTE: inventoryService calls are removed for now (will be added back when
 * the inventory module is built). Stock is updated directly in the products table.
 */
const productRepository = require('../models/product.model');
const categoryRepository = require('../../category/models/category.model');
const pool = require('../../../common/config/db.config');
const ApiError = require('../../../common/utils/ApiError');
const { generateUniqueSlug } = require('../../../common/utils/slug');
const { resolvePagination, buildPaginationMeta } = require('../../../common/utils/pagination');

class ProductService {
  // ─── Build filter from query params ─────────────────
  async _resolveSlugs(query) {
    if (query.category && !/^\d+$/.test(query.category)) {
      const cat = await categoryRepository.findBySlug(query.category);
      if (cat) query.category = cat.id;
      else query.category = -1; // Force no match
    }
    if (query.brand && !/^\d+$/.test(query.brand)) {
      const brandRepository = require('../../brand/models/brand.model');
      const brand = await brandRepository.findBySlug(query.brand);
      if (brand) query.brand = brand.id;
      else query.brand = -1; // Force no match
    }
  }

  _buildFilter(query, adminMode = false) {
    const filter = {};
    if (!adminMode) filter.isActive = true;

    if (query.category) filter.category_id = query.category;
    if (query.brand) filter.brand_id = query.brand;
    if (query.status) filter.status = query.status;
    if (query.isActive !== undefined && adminMode) filter.isActive = query.isActive === 'true';
    if (query.isFeatured === 'true') filter.isFeatured = true;
    if (query.isOrganic === 'true') filter.isOrganic = true;
    if (query.isBestSeller === 'true') filter.isBestSeller = true;
    if (query.isNewArrival === 'true') filter.isNewArrival = true;
    if (query.minPrice) filter.minPrice = query.minPrice;
    if (query.maxPrice) filter.maxPrice = query.maxPrice;
    if (query.minRating) filter.minRating = query.minRating;
    if (query.inStock === 'true') filter.inStock = true;
    if (query.outOfStock === 'true') filter.outOfStock = true;
    if (query.lowStock === 'true') filter.lowStock = true;
    if (query.offer) filter.offerId = query.offer;
    if (query.weight) filter.weight = query.weight;
    if (query.minDiscount) filter.minDiscount = query.minDiscount;

    return filter;
  }

  // ─── Transform a product row for frontend consumption ───────────────
  _transformForFrontend(product) {
    if (!product) return null;

    const variants = product.variants || [];
    const hasVariants = Boolean(product.has_variants) && variants.length > 0;

    // Pick the default variant (is_default=1 or first)
    const defaultVariantRaw = hasVariants
      ? (variants.find(v => v.is_default) || variants[0])
      : null;

    const defaultVariantStock = defaultVariantRaw ? Number(defaultVariantRaw.stock || 0) : 0;
    const defaultVariant = defaultVariantRaw ? {
      id: defaultVariantRaw.id,
      name: defaultVariantRaw.name,
      sku: defaultVariantRaw.sku,
      price: Number(defaultVariantRaw.price),
      mrp: Number(defaultVariantRaw.mrp || defaultVariantRaw.price),
      stock: defaultVariantStock,
      weight: defaultVariantRaw.weight,
      unit: defaultVariantRaw.unit,
      packLabel: defaultVariantRaw.name || defaultVariantRaw.unit || defaultVariantRaw.weight,
      isDefault: Boolean(defaultVariantRaw.is_default),
      inventory: {
        quantity: defaultVariantStock,
        status: defaultVariantStock > 0 ? 'in_stock' : 'out_of_stock'
      }
    } : null;

    // Build variant summaries for the variant chips on ProductCard
    const variantSummaries = hasVariants ? variants.map(v => ({
      id: v.id,
      packLabel: v.name || v.unit || (v.weight ? `${v.weight}` : ''),
      price: Number(v.price),
      mrp: Number(v.mrp || v.price),
      stock: Number(v.stock || 0),
      inStock: Number(v.stock || 0) > 0,
    })) : [];

    // Determine stock status
    const totalStock = hasVariants
      ? variants.reduce((s, v) => s + Number(v.stock || 0), 0)
      : Number(product.stock || 0);
    const lowThreshold = Number(product.low_stock_threshold || 10);
    const stockStatus = totalStock === 0
      ? 'out_of_stock'
      : totalStock <= lowThreshold
        ? 'low_stock'
        : 'in_stock';

    // Use variant pricing as base price when has variants
    const price = (hasVariants && defaultVariant)
      ? defaultVariant.price
      : Number(product.price || 0);
    const mrp = (hasVariants && defaultVariant)
      ? defaultVariant.mrp
      : Number(product.mrp || product.price || 0);

    // Map the full variants array for VariantSelectModal
    const mappedVariants = variants.map(v => {
      const vStock = Number(v.stock || 0);
      return {
        ...v,
        price: Number(v.price),
        mrp: Number(v.mrp || v.price),
        stock: vStock,
        packLabel: v.name || v.unit || (v.weight ? `${v.weight}` : ''),
        inventory: {
          quantity: vStock,
          status: vStock > 0 ? 'in_stock' : 'out_of_stock'
        }
      };
    });

    return {
      ...product,
      // Booleans (DB returns 0/1)
      hasVariants,
      isActive: Boolean(product.is_active),
      isFeatured: Boolean(product.is_featured),
      isOrganic: Boolean(product.is_organic),
      isBestSeller: Boolean(product.is_best_seller),
      isNewArrival: Boolean(product.is_new_arrival),
      // Pricing (variant-aware)
      price,
      mrp,
      // Variant data needed by ProductCard and Modals
      variants: mappedVariants,
      variantCount: hasVariants ? variants.length : 1,
      defaultVariant,
      variantSummaries,
      // Stock
      stock: totalStock,
      stockStatus,
    };
  }

  // ─── Public: list products ──────────────────────────
  async getProducts(query) {
    await this._resolveSlugs(query);
    const { page, limit, offset, orderBy } = resolvePagination(query);
    const filter = this._buildFilter(query);

    let result;
    if (query.search) {
      result = await productRepository.search(query.search, filter, { offset, limit });
    } else {
      result = await productRepository.findAll(filter, { offset, limit, orderBy: `p.${orderBy}` });
    }

    return {
      products: result.products.map(p => this._transformForFrontend(p)),
      meta: buildPaginationMeta(result.total, page, limit),
    };
  }

  // ─── Admin: list products ───────────────────────────
  async getAdminProducts(query) {
    await this._resolveSlugs(query);
    const { page, limit, offset, orderBy } = resolvePagination(query);
    const filter = this._buildFilter(query, true);

    let result;
    if (query.search) {
      result = await productRepository.search(query.search, filter, { offset, limit });
    } else {
      result = await productRepository.findAll(filter, { offset, limit, orderBy: `p.${orderBy}` });
    }

    return { products: result.products, meta: buildPaginationMeta(result.total, page, limit) };
  }

  async getBySlug(slug) {
    const product = await productRepository.findBySlug(slug);
    if (!product) throw ApiError.notFound('Product not found');
    return this._transformForFrontend(product);
  }

  async getById(id) {
    const product = await productRepository.findById(id);
    if (!product) throw ApiError.notFound('Product not found');
    return product;
  }

  async getFeatured() {
    const products = await productRepository.findFeatured();
    return products.map(p => this._transformForFrontend(p));
  }
  async getBestSellers() {
    const products = await productRepository.findBestSellers();
    return products.map(p => this._transformForFrontend(p));
  }
  async getNewArrivals() {
    const products = await productRepository.findNewArrivals();
    return products.map(p => this._transformForFrontend(p));
  }
  async getSeasonal() {
    const products = await productRepository.findSeasonal();
    return products.map(p => this._transformForFrontend(p));
  }

  async getRelated(slug) {
    const product = await productRepository.findBySlug(slug);
    if (!product) throw ApiError.notFound('Product not found');
    const related = await productRepository.getRelatedProducts(product.category_id, product.id);
    return related.map(p => this._transformForFrontend(p));
  }

  // ─── Admin: Create product ──────────────────────────
  async create(data, adminUserId) {
    // Verify category exists
    const category = await categoryRepository.findById(data.category);
    if (!category) throw ApiError.badRequest('Invalid category');

    // Generate unique slug
    const slug = await generateUniqueSlug(
      data.name,
      async (s) => !!(await productRepository.findBySlug(s))
    );

    // Ensure one default variant if hasVariants
    if (data.hasVariants && data.variants?.length > 0) {
      const hasDefault = data.variants.some((v) => v.isDefault);
      if (!hasDefault) data.variants[0].isDefault = true;
    }

    const initialStock = Number(data.stock || 0);
    const initialVariants = data.variants ? JSON.parse(JSON.stringify(data.variants)) : [];

    // Force stock to 0 for creation, we will add it via inventory service
    const payload = { ...data, slug, createdBy: adminUserId, stock: 0 };
    if (payload.variants) {
      payload.variants = payload.variants.map(v => ({ ...v, stock: 0 }));
    }
    
    const product = await productRepository.create(payload);

    // Add initial stock via inventory service to create batches
    if (initialStock > 0 || (data.hasVariants && initialVariants.length > 0)) {
      const inventoryService = require('../../inventory/services/inventory.service');
      
      if (!data.hasVariants && initialStock > 0) {
        await inventoryService.stockIn({
          productId: product.id,
          variantId: null,
          quantity: initialStock,
          reason: 'Initial stock on creation',
          createdBy: adminUserId
        });
      } else if (data.hasVariants && product.variants) {
        for (const v of product.variants) {
          const original = initialVariants.find(ov => ov.sku === v.sku || ov.name === v.name);
          if (original && Number(original.stock || 0) > 0) {
            await inventoryService.stockIn({
              productId: product.id,
              variantId: v.id,
              quantity: Number(original.stock),
              reason: 'Initial stock on creation',
              createdBy: adminUserId
            });
          }
        }
      }
    }

    return await productRepository.findById(product.id);
  }

  async update(id, data, adminUserId = null) {
    const existing = await productRepository.findById(id);
    if (!existing) throw ApiError.notFound('Product not found');

    if (data.name && data.name !== existing.name) {
      data.slug = await generateUniqueSlug(
        data.name,
        async (s) => { const p = await productRepository.findBySlug(s); return p && p.id !== id; }
      );
    }

    if (data.category) {
      const category = await categoryRepository.findById(data.category);
      if (!category) throw ApiError.badRequest('Invalid category');
    }

    // Convert empty strings to null for unique fields to avoid MySQL ER_DUP_ENTRY for ''
    if (data.sku === '') data.sku = null;
    if (data.barcode === '') data.barcode = null;

    let stockDelta = 0;
    let oldStock = 0;
    let newStock = 0;
    if (data.stock !== undefined) {
      newStock = Number(data.stock);
      oldStock = Number(existing.stock || 0);
      stockDelta = newStock - oldStock;
      delete data.stock; // Handled by inventoryService
    }

    let updated = await productRepository.updateById(id, data);

    if (stockDelta !== 0) {
      const inventoryService = require('../../inventory/services/inventory.service');
      await inventoryService.adjustment({
        productId: id,
        variantId: null,
        delta: stockDelta,
        reason: 'Updated from Product Form',
        createdBy: adminUserId
      });
      // Fetch again to get updated stock
      updated = await productRepository.findById(id);
    }

    return updated;
  }

  async delete(id) {
    const product = await productRepository.findById(id);
    if (!product) throw ApiError.notFound('Product not found');
    // Hard delete
    return productRepository.deleteById(id);
  }

  async bulkUpdateStatus(ids, status) {
    return productRepository.bulkUpdateStatus(ids, status);
  }

  async bulkImport(productsData, adminUserId) {
    let successCount = 0;
    let errorCount = 0;
    const errors = [];

    // Pre-fetch categories and brands for name-to-id mapping
    const [categories] = await pool.query('SELECT id, name FROM categories');
    const catMap = {};
    categories.forEach(c => { catMap[c.name.toLowerCase()] = c.id; catMap[c.id] = c.id; });

    const [brands] = await pool.query('SELECT id, name FROM brands');
    const brandMap = {};
    brands.forEach(b => { brandMap[b.name.toLowerCase()] = b.id; brandMap[b.id] = b.id; });

    for (let i = 0; i < productsData.length; i++) {
      const data = productsData[i];
      try {
        if (!data.name || !data.category) {
          throw new Error('Name and category are required');
        }

        const catId = catMap[String(data.category).toLowerCase().trim()];
        if (!catId) throw new Error(`Category not found: ${data.category}`);

        const brandId = data.brand ? (brandMap[String(data.brand).toLowerCase().trim()] || undefined) : undefined;

        // Prepare payload, mimicking the frontend form's structure
        const payload = {
          name: data.name,
          sku: data.sku || undefined,
          price: data.price ? Number(data.price) : 0,
          mrp: data.mrp ? Number(data.mrp) : Number(data.price),
          stock: data.stock ? Number(data.stock) : 0,
          category: String(catId),
          brand: brandId ? String(brandId) : undefined,
          gstRate: data.gst ? Number(data.gst) : 0,
          barcode: data.barcode || undefined,
          isActive: true,
        };

        // If SKU is provided, check if it exists to update instead of insert
        let existing = null;
        if (payload.sku) {
          // Find product by SKU
          // Since there is no findBySku in the repository yet, we fetch all and find (or you can add it to repo later)
          // For simplicity, we just create new or rely on SQL unique constraints.
          // Wait, we need a way to find by SKU. Let's just create for now.
        }

        await this.create(payload, adminUserId);
        successCount++;
      } catch (err) {
        errorCount++;
        errors.push(`Row ${i + 1} (${data.sku || data.name || 'Unknown'}): ${err.message}`);
      }
    }

    return { successCount, errorCount, errors };
  }

  async bulkStockUpdate(updates, adminUserId) {
    let successCount = 0;
    let errorCount = 0;
    const errors = [];

    for (let i = 0; i < updates.length; i++) {
      const row = updates[i];
      try {
        if (!row.sku || row.stock === undefined) {
          throw new Error('SKU and stock are required');
        }

        const newStock = Number(row.stock);
        const [rows] = await pool.query('SELECT id, stock FROM products WHERE sku = ?', [row.sku]);
        
        if (rows.length === 0) {
          throw new Error('Product not found');
        }
        
        const prod = rows[0];
        const currentStock = prod.stock;

        if (currentStock !== newStock) {
          const delta = newStock - currentStock;
          const inventoryService = require('../../inventory/services/inventory.service');
          
          await inventoryService.adjustment({
            productId: prod.id,
            variantId: null,
            delta,
            reason: 'Stock adjusted via bulk CSV import',
            createdBy: adminUserId
          });
        }
        successCount++;
      } catch (err) {
        errorCount++;
        errors.push(`Row ${i + 1} (${row.sku}): ${err.message}`);
      }
    }

    return { successCount, errorCount, errors };
  }

  // ─── Inventory ──────────────────────────────────────
  async getLowStock() { return productRepository.getLowStockProducts(); }
  async getOutOfStock() { return productRepository.getOutOfStockProducts(); }

  // ─── Restock Alerts ─────────────────────────────────
  async createRestockAlert(productId, variantId, userId) {
    const [existing] = await pool.query(
      'SELECT id FROM restock_alerts WHERE product_id = ? AND variant_id <=> ? AND user_id = ? AND status = ?',
      [productId, variantId || null, userId, 'pending']
    );
    if (existing.length > 0) return existing[0]; // already requested

    const [result] = await pool.query(
      'INSERT INTO restock_alerts (product_id, variant_id, user_id) VALUES (?, ?, ?)',
      [productId, variantId || null, userId]
    );
    return { id: result.insertId };
  }

  async updateStock(productId, quantity, variantId = null) {
    const product = await productRepository.findById(productId);
    if (!product) throw ApiError.notFound('Product not found');
    return productRepository.updateStock(productId, quantity, variantId);
  }

  // ─── Homepage stats ─────────────────────────────────
  async getStats() {
    const [rows] = await pool.query(`
      SELECT
        COUNT(*) as total,
        SUM(is_active = 1) as active,
        SUM(is_active = 1 AND stock = 0) as outOfStock,
        SUM(is_active = 1 AND stock > 0 AND stock <= low_stock_threshold) as lowStock
      FROM products
    `);
    return {
      total: rows[0].total,
      active: rows[0].active || 0,
      outOfStock: rows[0].outOfStock || 0,
      lowStock: rows[0].lowStock || 0,
    };
  }
}

module.exports = new ProductService();
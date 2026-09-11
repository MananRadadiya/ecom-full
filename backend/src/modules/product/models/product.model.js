/**
 * Product Repository
 */
const pool = require('../../../common/config/db.config');

class ProductRepository {

  // ─── Attach child data (images, tags, variants) to a product row ──
  async _attachChildren(product) {
    if (!product) return null;

    const [images] = await pool.query(
      'SELECT id, url, sort_order FROM product_images WHERE product_id = ? ORDER BY sort_order', [product.id]
    );
    product.images = images.map((img) => img.url);

    const [tags] = await pool.query(
      'SELECT tag FROM product_tags WHERE product_id = ?', [product.id]
    );
    product.tags = tags.map((t) => t.tag);

    if (product.has_variants) {
      const [variants] = await pool.query(
        'SELECT * FROM product_variants WHERE product_id = ?', [product.id]
      );
      product.variants = variants;
      if (variants.length > 0) {
        product.stock = variants.reduce((sum, v) => sum + Number(v.stock || 0), 0);
      }
    } else {
      product.variants = [];
    }

    return product;
  }

  // ─── Attach category & brand names (replaces .populate()) ──
  // Build select clause with joins for product details
  _buildSelectWithJoins(alias = 'p') {
    return `
      ${alias}.*,
      cat.name AS category_name, cat.slug AS category_slug,
      b.name AS brand_name, b.slug AS brand_slug, b.logo AS brand_logo,
      u.name AS created_by_name
    `;
  }

  // Build join clauses for product details
  _buildJoins(alias = 'p') {
    return `
      FROM products ${alias}
      LEFT JOIN categories cat ON ${alias}.category_id = cat.id
      LEFT JOIN brands b ON ${alias}.brand_id = b.id
      LEFT JOIN users u ON ${alias}.created_by = u.id
    `;
  }

  // Format raw database row into structured product object
  _shapeProduct(row) {
    if (!row) return null;
    row.category = row.category_id ? { id: row.category_id, name: row.category_name, slug: row.category_slug } : null;
    row.brand = row.brand_id ? { id: row.brand_id, name: row.brand_name, slug: row.brand_slug, logo: row.brand_logo } : null;
    row.createdBy = row.created_by ? { id: row.created_by, name: row.created_by_name } : null;
    delete row.category_name; delete row.category_slug;
    delete row.brand_name; delete row.brand_slug; delete row.brand_logo;
    delete row.created_by_name;
    return row;
  }

  // ─── Create ─────────────────────────────────────────
  // Create a new product along with its images, tags, and variants
  async create(data) {
    const discountPercent = (data.mrp && data.price && data.mrp > data.price)
      ? Math.round(((data.mrp - data.price) / data.mrp) * 100) : 0;

    const [result] = await pool.query(
      `INSERT INTO products (name, slug, description, short_description, category_id, brand_id, thumbnail, video_url, manufacturer,
        price, mrp, sku, discount_percent, has_variants, stock, low_stock_threshold, track_inventory,
        country_of_origin, expiry_days, storage_instructions, ingredients, nutritional_info,
        status, is_active, is_featured, is_best_seller, is_new_arrival, is_organic, is_seasonal,
        meta_title, meta_description, created_by, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.name, data.slug, data.description || null, data.shortDescription || null,
        data.category || data.category_id, data.brand || data.brand_id || null,
        data.thumbnail || null, data.videoUrl || null, data.manufacturer || null,
        data.price || null, data.mrp || null, data.sku || null, discountPercent,
        data.hasVariants ? 1 : 0, data.stock || 0, data.lowStockThreshold || 10, data.trackInventory !== false ? 1 : 0,
        data.countryOfOrigin || null, data.expiryDays || null, data.storageInstructions || null,
        data.ingredients || null, data.nutritionalInfo ? JSON.stringify(data.nutritionalInfo) : null,
        data.status || 'active', data.isActive !== false ? 1 : 0,
        data.isFeatured ? 1 : 0, data.isBestSeller ? 1 : 0, data.isNewArrival ? 1 : 0,
        data.isOrganic ? 1 : 0, data.isSeasonal ? 1 : 0,
        data.metaTitle || null, data.metaDescription || null, data.createdBy || null, data.sortOrder || 0,
      ]
    );
    const productId = result.insertId;

    // Insert images
    if (data.images && data.images.length > 0) {
      for (let i = 0; i < data.images.length; i++) {
        await pool.query('INSERT INTO product_images (product_id, url, sort_order) VALUES (?, ?, ?)', [productId, data.images[i], i]);
      }
    }

    // Insert tags
    if (data.tags && data.tags.length > 0) {
      for (const tag of data.tags) {
        await pool.query('INSERT INTO product_tags (product_id, tag) VALUES (?, ?)', [productId, tag]);
      }
    }

    // Insert variants
    if (data.hasVariants && data.variants && data.variants.length > 0) {
      for (const v of data.variants) {
        await pool.query(
          `INSERT INTO product_variants (product_id, name, sku, price, mrp, stock, weight, unit, is_default, barcode)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [productId, v.name, v.sku, v.price, v.mrp, v.stock || 0, v.weight || null, v.unit || null, v.isDefault ? 1 : 0, v.barcode || null]
        );
      }
    }

    return this.findById(productId);
  }

  // ─── Find by ID (full details) ──────────────────────
  // Find a product by its ID and attach related data
  async findById(id) {
    const [rows] = await pool.query(
      `SELECT ${this._buildSelectWithJoins()} ${this._buildJoins()} WHERE p.id = ?`,
      [id]
    );
    const product = this._shapeProduct(rows[0]);
    return this._attachChildren(product);
  }

  // ─── Find by Slug ───────────────────────────────────
  // Find a product by its slug and attach related data
  async findBySlug(slug) {
    const [rows] = await pool.query(
      `SELECT ${this._buildSelectWithJoins()} ${this._buildJoins()} WHERE p.slug = ? AND p.is_active = 1`,
      [slug]
    );
    const product = this._shapeProduct(rows[0]);
    return this._attachChildren(product);
  }

  // ─── Find all (paginated) ───────────────────────────
  // Find all products with pagination and filtering
  async findAll(filter = {}, options = {}) {
    const { offset = 0, limit = 20, orderBy = 'p.created_at DESC' } = options;

    let where = '1=1';
    const params = [];

    if (filter.isActive !== undefined) { where += ' AND p.is_active = ?'; params.push(filter.isActive ? 1 : 0); }
    if (filter.category_id) { where += ' AND p.category_id = ?'; params.push(filter.category_id); }
    if (filter.brand_id) { where += ' AND p.brand_id = ?'; params.push(filter.brand_id); }
    if (filter.status) { where += ' AND p.status = ?'; params.push(filter.status); }
    if (filter.isFeatured) { where += ' AND p.is_featured = 1'; }
    if (filter.isOrganic) { where += ' AND p.is_organic = 1'; }
    if (filter.isBestSeller) { where += ' AND p.is_best_seller = 1'; }
    if (filter.isNewArrival) { where += ' AND p.is_new_arrival = 1'; }
    if (filter.minPrice) { where += ' AND p.price >= ?'; params.push(Number(filter.minPrice)); }
    if (filter.maxPrice) { where += ' AND p.price <= ?'; params.push(Number(filter.maxPrice)); }
    if (filter.minRating) { where += ' AND p.average_rating >= ?'; params.push(Number(filter.minRating)); }
    if (filter.inStock) { where += ' AND p.stock > 0'; }
    if (filter.outOfStock) { where += ' AND p.stock = 0'; }
    if (filter.lowStock) { where += ' AND p.stock > 0 AND p.stock <= p.low_stock_threshold'; }
    if (filter.minDiscount) { where += ' AND p.discount_percent >= ?'; params.push(Number(filter.minDiscount)); }
    if (filter.weight) { where += ' AND EXISTS (SELECT 1 FROM product_variants pv WHERE pv.product_id = p.id AND pv.weight = ?)'; params.push(filter.weight); }

    if (filter.offerId) {
      const [offerRows] = await pool.query('SELECT * FROM promotions WHERE id = ?', [filter.offerId]);
      if (offerRows.length > 0) {
        const offer = offerRows[0];
        const parseArr = val => { 
          if (Array.isArray(val)) return val;
          try { return val ? JSON.parse(val) : []; } catch { return []; } 
        };
        const categories = parseArr(offer.applicable_categories);
        const brands = parseArr(offer.applicable_brands);
        const productsList = parseArr(offer.applicable_products);
        const bundleProductsRaw = parseArr(offer.bundle_products);
        const bundleProducts = bundleProductsRaw.map(bp => bp.productId).filter(Boolean);
        const combinedProducts = [...productsList, ...bundleProducts];

        const offerWhere = [];
        if (categories.length > 0) offerWhere.push(`p.category_id IN (${categories.map(c => pool.escape(c)).join(',')})`);
        if (brands.length > 0) offerWhere.push(`p.brand_id IN (${brands.map(b => pool.escape(b)).join(',')})`);
        if (combinedProducts.length > 0) {
          const productIds = [];
          const variantIds = [];
          for (const item of combinedProducts) {
            const str = String(item).trim();
            if (str.startsWith('v:')) {
              const vid = Number(str.slice(2));
              if (!isNaN(vid)) variantIds.push(vid);
            } else {
              const pid = Number(str);
              if (!isNaN(pid)) productIds.push(pid);
            }
          }

          const targetConds = [];
          if (productIds.length > 0) {
            targetConds.push(`p.id IN (${productIds.map(id => pool.escape(id)).join(',')})`);
          }
          if (variantIds.length > 0) {
            targetConds.push(`EXISTS (SELECT 1 FROM product_variants pv WHERE pv.product_id = p.id AND pv.id IN (${variantIds.map(id => pool.escape(id)).join(',')}))`);
          }
          if (targetConds.length > 0) {
            offerWhere.push(`(${targetConds.join(' OR ')})`);
          }
        }

        if (offerWhere.length > 0) {
          where += ` AND (${offerWhere.join(' OR ')})`;
        } else {
          where += ' AND 1=0';
        }
      } else {
        where += ' AND 1=0';
      }
    }

    const [products] = await pool.query(
      `SELECT ${this._buildSelectWithJoins()} ${this._buildJoins()} WHERE ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const [countResult] = await pool.query(
      `SELECT COUNT(*) as total FROM products p WHERE ${where}`,
      params
    );

    // Shape products and attach children
    const shaped = products.map((p) => this._shapeProduct(p));
    for (const p of shaped) {
      await this._attachChildren(p);
    }

    return { products: shaped, total: countResult[0].total };
  }

  // ─── Search ─────────────────────────────────────────
  // Search products by name or description
  async search(query, filter = {}, options = {}) {
    const { offset = 0, limit = 20 } = options;
    const searchTerm = `%${query}%`;

    let where = 'p.is_active = 1 AND (p.name LIKE ? OR p.description LIKE ?)';
    const params = [searchTerm, searchTerm];

    if (filter.category_id) { where += ' AND p.category_id = ?'; params.push(filter.category_id); }
    if (filter.brand_id) { where += ' AND p.brand_id = ?'; params.push(filter.brand_id); }
    if (filter.minDiscount) { where += ' AND p.discount_percent >= ?'; params.push(Number(filter.minDiscount)); }
    if (filter.weight) { where += ' AND EXISTS (SELECT 1 FROM product_variants pv WHERE pv.product_id = p.id AND pv.weight = ?)'; params.push(filter.weight); }

    const [products] = await pool.query(
      `SELECT ${this._buildSelectWithJoins()} ${this._buildJoins()} WHERE ${where} ORDER BY p.average_rating DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const [countResult] = await pool.query(
      `SELECT COUNT(*) as total FROM products p WHERE ${where}`,
      params
    );

    const shaped = products.map((p) => this._shapeProduct(p));
    for (const p of shaped) { await this._attachChildren(p); }

    return { products: shaped, total: countResult[0].total };
  }

  // ─── Find by Category ──────────────────────────────
  // Find products by category ID with pagination
  async findByCategory(categoryId, options = {}) {
    const { offset = 0, limit = 20 } = options;

    const [products] = await pool.query(
      `SELECT ${this._buildSelectWithJoins()} ${this._buildJoins()} WHERE p.category_id = ? AND p.is_active = 1 ORDER BY p.sort_order ASC, p.created_at DESC LIMIT ? OFFSET ?`,
      [categoryId, limit, offset]
    );

    const [countResult] = await pool.query(
      'SELECT COUNT(*) as total FROM products WHERE category_id = ? AND is_active = 1', [categoryId]
    );

    const shaped = products.map((p) => this._shapeProduct(p));
    for (const p of shaped) { await this._attachChildren(p); }

    return { products: shaped, total: countResult[0].total };
  }

  // ─── Featured / BestSellers / NewArrivals ───────────
  // Find featured products
  async findFeatured(limit = 12) {
    const [rows] = await pool.query(
      `SELECT ${this._buildSelectWithJoins()} ${this._buildJoins()} WHERE p.is_active = 1 AND p.is_featured = 1 ORDER BY p.sort_order ASC, p.average_rating DESC LIMIT ?`,
      [limit]
    );
    const products = rows.map((p) => this._shapeProduct(p));
    for (const p of products) { await this._attachChildren(p); }
    return products;
  }

  // Find best-selling products
  async findBestSellers(limit = 12) {
    const [rows] = await pool.query(
      `SELECT ${this._buildSelectWithJoins()} ${this._buildJoins()} WHERE p.is_active = 1 AND p.is_best_seller = 1 ORDER BY p.average_rating DESC LIMIT ?`,
      [limit]
    );
    const products = rows.map((p) => this._shapeProduct(p));
    for (const p of products) { await this._attachChildren(p); }
    return products;
  }

  // Find recently added products
  async findNewArrivals(limit = 12) {
    const [rows] = await pool.query(
      `SELECT ${this._buildSelectWithJoins()} ${this._buildJoins()} WHERE p.is_active = 1 AND p.is_new_arrival = 1 ORDER BY p.created_at DESC LIMIT ?`,
      [limit]
    );
    const products = rows.map((p) => this._shapeProduct(p));
    for (const p of products) { await this._attachChildren(p); }
    return products;
  }

  // Find seasonal products
  async findSeasonal(limit = 12) {
    const [rows] = await pool.query(
      `SELECT ${this._buildSelectWithJoins()} ${this._buildJoins()} WHERE p.is_active = 1 AND p.is_seasonal = 1 ORDER BY p.sort_order ASC, p.average_rating DESC LIMIT ?`,
      [limit]
    );
    const products = rows.map((p) => this._shapeProduct(p));
    for (const p of products) { await this._attachChildren(p); }
    return products;
  }

  // ─── Update ─────────────────────────────────────────
  // Update a product by its ID
  async updateById(id, data) {
    const columnMap = {
      name: 'name', slug: 'slug', description: 'description', shortDescription: 'short_description',
      category: 'category_id', brand: 'brand_id', thumbnail: 'thumbnail', videoUrl: 'video_url',
      manufacturer: 'manufacturer', price: 'price', mrp: 'mrp', sku: 'sku',
      hasVariants: 'has_variants', stock: 'stock', lowStockThreshold: 'low_stock_threshold',
      trackInventory: 'track_inventory', countryOfOrigin: 'country_of_origin',
      expiryDays: 'expiry_days', storageInstructions: 'storage_instructions',
      ingredients: 'ingredients', status: 'status', isActive: 'is_active',
      isFeatured: 'is_featured', isBestSeller: 'is_best_seller', isNewArrival: 'is_new_arrival',
      isOrganic: 'is_organic', isSeasonal: 'is_seasonal',
      metaTitle: 'meta_title', metaDescription: 'meta_description', sortOrder: 'sort_order',
    };

    const sqlFields = {};
    for (const [key, val] of Object.entries(data)) {
      const col = columnMap[key];
      if (col) sqlFields[col] = val;
    }

    // Auto-calculate discount
    if (sqlFields.price !== undefined && sqlFields.mrp !== undefined) {
      sqlFields.discount_percent = (sqlFields.mrp > sqlFields.price)
        ? Math.round(((sqlFields.mrp - sqlFields.price) / sqlFields.mrp) * 100) : 0;
    }

    if (Object.keys(sqlFields).length > 0) {
      const setClauses = Object.keys(sqlFields).map((k) => `${k} = ?`).join(', ');
      await pool.query(`UPDATE products SET ${setClauses} WHERE id = ?`, [...Object.values(sqlFields), id]);
    }

    // Update images if provided
    if (data.images) {
      await pool.query('DELETE FROM product_images WHERE product_id = ?', [id]);
      for (let i = 0; i < data.images.length; i++) {
        await pool.query('INSERT INTO product_images (product_id, url, sort_order) VALUES (?, ?, ?)', [id, data.images[i], i]);
      }
    }

    // Update tags if provided
    if (data.tags) {
      await pool.query('DELETE FROM product_tags WHERE product_id = ?', [id]);
      for (const tag of data.tags) {
        await pool.query('INSERT INTO product_tags (product_id, tag) VALUES (?, ?)', [id, tag]);
      }
    }

    return this.findById(id);
  }

  // Update the average rating and total reviews for a product
  async updateRating(productId, averageRating, totalReviews) {
    await pool.query(
      'UPDATE products SET average_rating = ?, total_reviews = ? WHERE id = ?',
      [averageRating, totalReviews, productId]
    );
    return this.findById(productId);
  }

  // Update the stock quantity of a product or its variant
  async updateStock(productId, quantity, variantId = null) {
    if (variantId) {
      await pool.query(
        'UPDATE product_variants SET stock = stock + ? WHERE id = ? AND product_id = ?',
        [quantity, variantId, productId]
      );
      await pool.query(
        'UPDATE products SET stock = (SELECT COALESCE(SUM(stock), 0) FROM product_variants WHERE product_id = ?) WHERE id = ?',
        [productId, productId]
      );
    } else {
      await pool.query(
        'UPDATE products SET stock = stock + ? WHERE id = ?',
        [quantity, productId]
      );
    }
    return this.findById(productId);
  }

  // ─── Inventory queries ──────────────────────────────
  async getLowStockProducts() {
    const [rows] = await pool.query(
      `SELECT id, name, stock, low_stock_threshold, has_variants, NULL as variant_id
       FROM products
       WHERE is_active = 1 AND track_inventory = 1 AND has_variants = 0 AND stock > 0 AND stock <= low_stock_threshold
       UNION ALL
       SELECT CONCAT(p.id, '_v', pv.id) as id, CONCAT(p.name, ' - ', pv.name) as name, pv.stock, p.low_stock_threshold, p.has_variants, pv.id as variant_id
       FROM product_variants pv
       JOIN products p ON pv.product_id = p.id
       WHERE p.is_active = 1 AND p.track_inventory = 1 AND pv.stock > 0 AND pv.stock <= p.low_stock_threshold
       ORDER BY stock ASC
       LIMIT 50`
    );
    return rows;
  }

  async getOutOfStockProducts() {
    const [rows] = await pool.query(
      `SELECT id, name, stock, has_variants, NULL as variant_id
       FROM products
       WHERE is_active = 1 AND track_inventory = 1 AND has_variants = 0 AND stock <= 0
       UNION ALL
       SELECT CONCAT(p.id, '_v', pv.id) as id, CONCAT(p.name, ' - ', pv.name) as name, pv.stock, p.has_variants, pv.id as variant_id
       FROM product_variants pv
       JOIN products p ON pv.product_id = p.id
       WHERE p.is_active = 1 AND p.track_inventory = 1 AND pv.stock <= 0
       ORDER BY name ASC
       LIMIT 50`
    );
    return rows;
  }

  // Delete a product by its ID
  async deleteById(id) {
    const [result] = await pool.query('DELETE FROM products WHERE id = ?', [id]);
    return result.affectedRows > 0;
  }

  // Count the number of products matching a filter
  async count(filter = {}) {
    let where = '1=1';
    const params = [];
    if (filter.isActive !== undefined) { where += ' AND is_active = ?'; params.push(filter.isActive ? 1 : 0); }
    const [rows] = await pool.query(`SELECT COUNT(*) as cnt FROM products WHERE ${where}`, params);
    return rows[0].cnt;
  }

  // Bulk update the status of multiple products
  async bulkUpdateStatus(ids, status) {
    if (!ids || ids.length === 0) return;
    const placeholders = ids.map(() => '?').join(',');
    const isActive = status === 'active' ? 1 : 0;
    await pool.query(
      `UPDATE products SET status = ?, is_active = ? WHERE id IN (${placeholders})`,
      [status, isActive, ...ids]
    );
  }

  // Retrieve related products based on category
  async getRelatedProducts(categoryId, excludeId, limit = 6) {
    const [rows] = await pool.query(
      `SELECT ${this._buildSelectWithJoins()} ${this._buildJoins()}
       WHERE p.category_id = ? AND p.id != ? AND p.is_active = 1
       ORDER BY p.average_rating DESC LIMIT ?`,
      [categoryId, excludeId, limit]
    );
    const products = rows.map((p) => this._shapeProduct(p));
    for (const p of products) { await this._attachChildren(p); }
    return products;
  }

  // Find a product by its SKU
  async findBySku(sku) {
    const [rows] = await pool.query('SELECT * FROM products WHERE sku = ?', [sku]);
    return rows[0] || null;
  }
}

module.exports = new ProductRepository();

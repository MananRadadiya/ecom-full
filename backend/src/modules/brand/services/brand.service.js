/**
 * Brand Service — MySQL version.
 *
 * Business logic for brands. Uses the BrandRepository which now
 * runs raw SQL queries via the mysql2 pool.
 */
const brandRepository = require('../models/brand.model');
const pool = require('../../../common/config/db.config');
const ApiError = require('../../../common/utils/ApiError');
const { generateUniqueSlug } = require('../../../common/utils/slug');
const { resolvePagination, buildPaginationMeta } = require('../../../common/utils/pagination');

class BrandService {
  async getAll(query = {}) {
    const { page, limit, offset, orderBy } = resolvePagination(query);
    const filter = {};

    if (query.isActive !== undefined) filter.isActive = query.isActive === 'true';
    if (query.search) filter.search = query.search;

    const { brands, total } = await brandRepository.findAll(filter, { offset, limit, orderBy });
    const meta = buildPaginationMeta(total, page, limit);
    return { brands, meta };
  }

  async getActive() { return brandRepository.findActive(); }
  async getFeatured() { return brandRepository.findFeatured(); }

  async getBySlug(slug) {
    const brand = await brandRepository.findBySlug(slug);
    if (!brand || !brand.is_active) throw ApiError.notFound('Brand not found');
    return brand;
  }

  async getById(id) {
    const brand = await brandRepository.findById(id);
    if (!brand) throw ApiError.notFound('Brand not found');
    return brand;
  }

  async create(data) {
    const slug = await generateUniqueSlug(
      data.name,
      async (s) => !!(await brandRepository.findBySlug(s))
    );
    return brandRepository.create({ ...data, slug });
  }

  async update(id, data) {
    const existing = await brandRepository.findById(id);
    if (!existing) throw ApiError.notFound('Brand not found');

    if (data.name && data.name !== existing.name) {
      data.slug = await generateUniqueSlug(
        data.name,
        async (s) => {
          const b = await brandRepository.findBySlug(s);
          return b && b.id !== Number(id);
        }
      );
    }
    return brandRepository.updateById(id, data);
  }

  async delete(id) {
    const brand = await brandRepository.findById(id);
    if (!brand) throw ApiError.notFound('Brand not found');

    // Check if products reference this brand
    const [countResult] = await pool.query(
      'SELECT COUNT(*) as cnt FROM products WHERE brand_id = ?', [id]
    );
    if (countResult[0].cnt > 0) {
      throw ApiError.conflict(`Cannot delete: ${countResult[0].cnt} products use this brand`);
    }

    return brandRepository.deleteById(id);
  }
}

module.exports = new BrandService();

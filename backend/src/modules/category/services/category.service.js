/**
 * Category Service 
 *
 * Business logic for categories. Uses the CategoryRepository which now
 * runs raw SQL queries via the mysql2 pool.
 */
const categoryRepository = require('../models/category.model');
const pool = require('../../../common/config/db.config');
const ApiError = require('../../../common/utils/ApiError');
const { generateUniqueSlug } = require('../../../common/utils/slug');

class CategoryService { 
  async getAll(includeInactive = false) {
    const filter = includeInactive ? {} : { isActive: true };
    return categoryRepository.findAll(filter);
  }

  async getTree() {
    const roots = await categoryRepository.findRoots();
    const tree = [];
    for (const root of roots) {
      const children = await categoryRepository.findChildren(root.id);
      tree.push({ ...root, children });
    }
    return tree;
  }

  async getFeatured() {
    return categoryRepository.findFeatured();
  }

  async getBySlug(slug) {
    const category = await categoryRepository.findBySlug(slug);
    if (!category || !category.is_active) throw ApiError.notFound('Category not found');
    return category;
  }

  async getById(id) {
    const category = await categoryRepository.findById(id);
    if (!category) throw ApiError.notFound('Category not found');
    return category;
  }

  async create(data) {
    const slug = await generateUniqueSlug(
      data.name,
      async (s) => !!(await categoryRepository.findBySlug(s))
    );
    return categoryRepository.create({ ...data, slug });
  }

  async update(id, data) {
    const existing = await categoryRepository.findById(id);
    if (!existing) throw ApiError.notFound('Category not found');

    if (data.name && data.name !== existing.name) {
      data.slug = await generateUniqueSlug(
        data.name,
        async (s) => {
          const c = await categoryRepository.findBySlug(s);
          return c && c.id !== id;
        }
      );
    }

    return categoryRepository.updateById(id, data);
  }

  async delete(id) {
    const category = await categoryRepository.findById(id);
    if (!category) throw ApiError.notFound('Category not found');

    // Check if products exist in this category
    const [countResult] = await pool.query(
      'SELECT COUNT(*) as cnt FROM products WHERE category_id = ?', [id]
    );
    if (countResult[0].cnt > 0) {
      throw ApiError.conflict(`Cannot delete: ${countResult[0].cnt} products are in this category`);
    }

    // Check for subcategories
    const children = await categoryRepository.findChildren(id);
    if (children.length > 0) {
      throw ApiError.conflict('Cannot delete: category has subcategories');
    }

    return categoryRepository.deleteById(id);
  }

  async getWithProductCount() {
    return categoryRepository.findWithProductCount();
  }
}

module.exports = new CategoryService();

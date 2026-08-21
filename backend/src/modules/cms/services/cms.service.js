/**
 * CMS Service — MySQL
 */
const cmsModel = require('../models/cms.model');
const ApiError = require('../../../common/utils/ApiError');
const { slugify } = require('../../../common/utils/slug');
const pool = require('../../../common/config/db.config');

class CmsService {
  async getAll(query = {}) {
    return cmsModel.findAll(query);
  }

  async getPublicPages() {
    const [rows] = await pool.query(
      'SELECT id, title, slug, meta_title, meta_description, sort_order FROM cms_pages WHERE is_active = 1 ORDER BY sort_order ASC'
    );
    return rows.map(r => ({ _id: r.id, id: r.id, title: r.title, slug: r.slug, metaTitle: r.meta_title, metaDescription: r.meta_description }));
  }

  async getPublicBySlug(slug) {
    return this.getBySlug(slug);
  }

  async getBySlug(slug) {
    const page = await cmsModel.findBySlug(slug);
    if (!page) throw ApiError.notFound('Page not found');
    return page;
  }

  async getById(id) {
    const page = await cmsModel.findById(id);
    if (!page) throw ApiError.notFound('Page not found');
    return page;
  }

  async create(data) {
    if (!data.slug) data.slug = slugify(data.title);
    return cmsModel.create(data);
  }

  async update(id, data) {
    const page = await cmsModel.findById(id);
    if (!page) throw ApiError.notFound('Page not found');
    if (data.title && !data.slug) data.slug = slugify(data.title);
    return cmsModel.update(id, data);
  }

  async delete(id) {
    const page = await cmsModel.findById(id);
    if (!page) throw ApiError.notFound('Page not found');
    return cmsModel.delete(id);
  }

  async toggleActive(id) {
    const page = await cmsModel.findById(id);
    if (!page) throw ApiError.notFound('Page not found');
    return cmsModel.update(id, { isActive: !page.isActive });
  }
}

module.exports = new CmsService();
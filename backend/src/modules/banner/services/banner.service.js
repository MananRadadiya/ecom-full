/**
 * Banner Service — MySQL
 */
const bannerModel = require('../models/banner.model');
const { deleteImage } = require('../../upload/services/cloudinary.service');
const ApiError = require('../../../common/utils/ApiError');

class BannerService {
  async getAll(query = {}) {
    return bannerModel.findAll(query);
  }

  async getById(id) {
    const banner = await bannerModel.findById(id);
    if (!banner) throw ApiError.notFound('Banner not found');
    return banner;
  }

  async create(data) {
    return bannerModel.create(data);
  }

  async update(id, data) {
    const banner = await bannerModel.findById(id);
    if (!banner) throw ApiError.notFound('Banner not found');
    if (data.imagePublicId && banner.imagePublicId && data.imagePublicId !== banner.imagePublicId) {
      deleteImage(banner.imagePublicId).catch(console.error);
    }
    return bannerModel.update(id, data);
  }

  async delete(id) {
    const banner = await bannerModel.findById(id);
    if (!banner) throw ApiError.notFound('Banner not found');
    if (banner.imagePublicId) {
      deleteImage(banner.imagePublicId).catch(console.error);
    }
    return bannerModel.delete(id);
  }

  async toggleActive(id) {
    const banner = await bannerModel.findById(id);
    if (!banner) throw ApiError.notFound('Banner not found');
    return bannerModel.toggleActive(id);
  }

  async reorder(orderedIds) {
    return bannerModel.reorder(orderedIds);
  }
}

module.exports = new BannerService();

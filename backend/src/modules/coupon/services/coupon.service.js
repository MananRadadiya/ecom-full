/**
 * Coupon Service — MySQL
 */
const couponModel = require('../models/coupon.model');
const ApiError = require('../../../common/utils/ApiError');

class CouponService {
  async getAll(query = {}) {
    return couponModel.findAll(query);
  }

  async getById(id) {
    const coupon = await couponModel.findById(id);
    if (!coupon) throw ApiError.notFound('Coupon not found');
    return coupon;
  }

  async getByCode(code) {
    const coupon = await couponModel.findByCode(code);
    if (!coupon) throw ApiError.notFound('Coupon not found');
    return coupon;
  }

  async create(data) {
    data.code = data.code.toUpperCase().trim();
    const exists = await couponModel.findByCode(data.code);
    if (exists) throw ApiError.conflict('Coupon code already exists');
    return couponModel.create(data);
  }

  async update(id, data) {
    const coupon = await couponModel.findById(id);
    if (!coupon) throw ApiError.notFound('Coupon not found');
    return couponModel.update(id, data);
  }

  async delete(id) {
    const coupon = await couponModel.findById(id);
    if (!coupon) throw ApiError.notFound('Coupon not found');
    return couponModel.delete(id);
  }

  async toggleActive(id) {
    const coupon = await couponModel.findById(id);
    if (!coupon) throw ApiError.notFound('Coupon not found');
    return couponModel.toggleActive(id);
  }

  async assertFirstOrderEligible(coupon, userId) {
    if (!coupon.isFirstOrderOnly) return;
    const pool = require('../../../common/config/db.config');
    const [[{ cnt }]] = await pool.query(
      `SELECT COUNT(*) as cnt FROM orders WHERE user_id = ? AND status NOT IN ('cancelled','returned')`,
      [userId]
    );
    if (cnt > 0) {
      throw ApiError.badRequest('This coupon is valid only on your first order');
    }
  }

  async validate(code, userId, cartSubtotal) {
    const coupon = await couponModel.findByCode(code);
    if (!coupon || !coupon.isActive) throw ApiError.badRequest('Invalid or expired coupon');

    const now = new Date();
    if (new Date(coupon.startsAt) > now) throw ApiError.badRequest('This coupon is not yet active');
    if (new Date(coupon.expiresAt) < now) throw ApiError.badRequest('This coupon has expired');

    if (coupon.maxUsageCount && coupon.usedCount >= coupon.maxUsageCount) {
      throw ApiError.badRequest('Coupon usage limit reached');
    }
    if (coupon.perUserLimit) {
      const userUsage = await couponModel.getUserUsageCount(coupon.id, userId);
      if (userUsage >= coupon.perUserLimit) throw ApiError.badRequest('You have already used this coupon');
    }
    if (coupon.minOrderAmount && cartSubtotal < coupon.minOrderAmount) {
      throw ApiError.badRequest(`Minimum order amount is ₹${coupon.minOrderAmount}`);
    }

    await this.assertFirstOrderEligible(coupon, userId);

    let discount = 0;
    if (coupon.type === 'flat') {
      discount = Math.min(coupon.value, cartSubtotal);
    } else if (coupon.type === 'percentage') {
      discount = (cartSubtotal * coupon.value) / 100;
      if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
    }
    // freeDelivery — handled at order level

    return { coupon, discount: Math.round(discount * 100) / 100 };
  }
}

module.exports = new CouponService();
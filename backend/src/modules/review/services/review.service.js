/**
 * Review Service — MySQL
 */
const reviewModel = require('../models/review.model');
const ApiError = require('../../../common/utils/ApiError');
const pool = require('../../../common/config/db.config');

class ReviewService {
  async getProductReviews(productId, query = {}) {
    return reviewModel.getProductReviews(productId, query);
  }

  async getAllReviews(query = {}) {
    return reviewModel.getAllReviews(query);
  }

  async getReviewStats() {
    return reviewModel.getReviewStats();
  }

  async createReview(userId, { productId, orderId, rating, title, comment, images }) {
    const existing = await reviewModel.findByProductAndUser(productId, userId);
    if (existing) throw ApiError.conflict('You have already reviewed this product');

    let verified = false;
    let finalOrderId = orderId || null;

    if (finalOrderId) {
      const [orderRows] = await pool.query(
        `SELECT o.id, o.status FROM orders o
         JOIN order_items oi ON o.id = oi.order_id
         WHERE o.id = ? AND o.user_id = ? AND oi.product_id = ?`,
        [finalOrderId, userId, productId]
      );
      if (orderRows[0] && orderRows[0].status === 'delivered') {
        verified = true;
      }
    } else {
      // Check if user has an existing delivered order for this product
      const [orders] = await pool.query(
        `SELECT o.id FROM orders o
         JOIN order_items oi ON o.id = oi.order_id
         WHERE o.user_id = ? AND oi.product_id = ? AND o.status = 'delivered'
         LIMIT 1`,
        [userId, productId]
      );
      if (orders[0]) {
        finalOrderId = orders[0].id;
        verified = true;
      }
    }

    const review = await reviewModel.create({
      productId,
      userId,
      orderId: finalOrderId,
      rating: Number(rating) || 5,
      title: title?.trim() || 'Customer Review',
      comment: comment?.trim() || '',
      images: images || [],
      isVerifiedPurchase: verified,
      status: 'approved',
    });

    await reviewModel.updateProductRating(productId);
    return review;
  }

  async updateReviewStatus(reviewId, status, adminId, adminReply) {
    const review = await reviewModel.findById(reviewId);
    if (!review) throw ApiError.notFound('Review not found');
    const updated = await reviewModel.updateStatus(reviewId, status, adminReply, adminId);
    await reviewModel.updateProductRating(updated.product._id || updated.product);
    return updated;
  }

  async deleteReview(reviewId, userId, isAdmin = false) {
    const review = await reviewModel.findById(reviewId);
    if (!review) throw ApiError.notFound('Review not found');
    const reviewUserId = review.user?._id || review.user?.id || review.user;
    if (!isAdmin && String(reviewUserId) !== String(userId)) {
      throw ApiError.forbidden('Not authorized to delete this review');
    }
    const productId = review.product?._id || review.product?.id || review.product;
    await reviewModel.delete(reviewId);
    await reviewModel.updateProductRating(productId);
    return { message: 'Review deleted' };
  }

  async updateReview(reviewId, userId, data) {
    const review = await reviewModel.findById(reviewId);
    if (!review) throw ApiError.notFound('Review not found');
    const reviewUserId = review.user._id || review.user.id || review.user;
    if (String(reviewUserId) !== String(userId)) {
      throw ApiError.forbidden('Not authorized to edit this review');
    }
    const updated = await reviewModel.update(reviewId, data);
    await reviewModel.updateProductRating(updated.product._id || updated.product);
    return updated;
  }

  async voteHelpful(reviewId, userId) {
    const review = await reviewModel.findById(reviewId);
    if (!review) throw ApiError.notFound('Review not found');
    return reviewModel.toggleHelpful(reviewId, userId);
  }
}

module.exports = new ReviewService();

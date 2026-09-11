const asyncHandler = require('../../../common/middleware/asyncHandler');
const reviewService = require('../services/review.service');
const ApiResponse = require('../../../common/utils/ApiResponse');
const { ROLES } = require('../../../common/constants');

const getProductReviews = asyncHandler(async (req, res) => {
  const result = await reviewService.getProductReviews(req.params.productId, req.query);
  return res.status(200).json({
    success: true,
    message: 'Reviews retrieved',
    data: result.reviews,
    ratingBreakdown: result.ratingBreakdown,
    meta: {
      ...result.meta,
      ratingBreakdown: result.ratingBreakdown,
    },
  });
});

const getAllReviews = asyncHandler(async (req, res) => {
  const result = await reviewService.getAllReviews(req.query);
  ApiResponse.ok(result.reviews, 'Reviews retrieved', result.meta).send(res);
});

const getReviewStats = asyncHandler(async (req, res) => {
  const stats = await reviewService.getReviewStats();
  ApiResponse.ok(stats, 'Review stats retrieved').send(res);
});

const createReview = asyncHandler(async (req, res) => {
  try {
    const review = await reviewService.createReview(req.user._id, req.body);
    ApiResponse.created(review, 'Review submitted. Pending approval.').send(res);
  } catch (error) {
    if (error.statusCode === 400 || error.statusCode === 409) {
      return res.status(200).json({ success: false, message: error.message || 'Unable to submit review' });
    }
    throw error;
  }
});

const updateReviewStatus = asyncHandler(async (req, res) => {
  const review = await reviewService.updateReviewStatus(
    req.params.id,
    req.body.status,
    req.user._id,
    req.body.adminReply
  );
  ApiResponse.ok(review, 'Review status updated').send(res);
});

const deleteReview = asyncHandler(async (req, res) => {
  const isAdmin = [ROLES.ADMIN, ROLES.SUPER_ADMIN, 'admin', 'super_admin'].includes(req.user?.role) ||
                  req.user?.adminRole?.isSuperAdmin === true ||
                  (Array.isArray(req.user?.adminRole?.permissions) && req.user.adminRole.permissions.some(p => p.module === 'reviews' && p.actions?.includes('delete')));
  const result = await reviewService.deleteReview(req.params.id, req.user._id || req.user.id, isAdmin);
  ApiResponse.ok(null, result.message).send(res);
});

const updateReview = asyncHandler(async (req, res) => {
  const review = await reviewService.updateReview(req.params.id, req.user._id, req.body);
  ApiResponse.ok(review, 'Review updated').send(res);
});

const voteHelpful = asyncHandler(async (req, res) => {
  try {
    const review = await reviewService.voteHelpful(req.params.id, req.user._id);
    ApiResponse.ok(review, 'Vote recorded').send(res);
  } catch (error) {
    if (error.statusCode === 400 || error.statusCode === 409) {
      return res.status(200).json({ success: false, message: error.message || 'Already voted' });
    }
    throw error;
  }
});

module.exports = {
  getProductReviews,
  getAllReviews,
  getReviewStats,
  createReview,
  updateReviewStatus,
  deleteReview,
  updateReview,
  voteHelpful,
};

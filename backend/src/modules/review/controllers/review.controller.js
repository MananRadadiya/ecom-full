const asyncHandler = require('../../../common/middleware/asyncHandler');
const reviewService = require('../services/review.service');
const ApiResponse = require('../../../common/utils/ApiResponse');

const getProductReviews = asyncHandler(async (req, res) => {
  const result = await reviewService.getProductReviews(req.params.productId, req.query);
  ApiResponse.ok(result.reviews, 'Reviews retrieved', result.meta).send(res);
});

const getAllReviews = asyncHandler(async (req, res) => {
  const result = await reviewService.getAllReviews(req.query);
  ApiResponse.ok(result.reviews, 'Reviews retrieved', result.meta).send(res);
});

const createReview = asyncHandler(async (req, res) => {
  const review = await reviewService.createReview(req.user._id, req.body);
  ApiResponse.created(review, 'Review submitted. Pending approval.').send(res);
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
  const isAdmin = req.user.role === 'admin';
  const result = await reviewService.deleteReview(req.params.id, req.user._id, isAdmin);
  ApiResponse.ok(null, result.message).send(res);
});

const updateReview = asyncHandler(async (req, res) => {
  const review = await reviewService.updateReview(req.params.id, req.user._id, req.body);
  ApiResponse.ok(review, 'Review updated').send(res);
});

const voteHelpful = asyncHandler(async (req, res) => {
  const review = await reviewService.voteHelpful(req.params.id, req.user._id);
  ApiResponse.ok(review, 'Vote recorded').send(res);
});

module.exports = {
  getProductReviews,
  getAllReviews,
  createReview,
  updateReviewStatus,
  deleteReview,
  updateReview,
  voteHelpful,
};

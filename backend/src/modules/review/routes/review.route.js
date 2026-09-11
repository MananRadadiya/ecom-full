const express = require('express');
const router = express.Router();
const c = require('../controllers/review.controller');
const authenticate = require('../../../common/middleware/authenticate');
const authorizePermission = require('../../../common/middleware/authorizePermission');

router.get('/product/:productId', c.getProductReviews);
router.get('/admin/all', authenticate, authorizePermission('reviews', 'read'), c.getAllReviews);
router.get('/admin/stats', authenticate, authorizePermission('reviews', 'read'), c.getReviewStats);
router.post('/', authenticate, c.createReview);
router.put('/:id', authenticate, c.updateReview);          // edit own review (service already enforces ownership)
router.patch('/:id/status', authenticate, authorizePermission('reviews', 'update'), c.updateReviewStatus);
router.delete('/:id', authenticate, c.deleteReview);
router.post('/:id/helpful', authenticate, c.voteHelpful);

module.exports = router;

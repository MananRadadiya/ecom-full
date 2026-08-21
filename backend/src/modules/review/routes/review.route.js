const express = require('express');
const router = express.Router();
const c = require('../controllers/review.controller');
const authenticate = require('../../../common/middleware/authenticate');
const authorize = require('../../../common/middleware/authorize');
const { ROLES } = require('../../../common/constants');

router.get('/product/:productId', c.getProductReviews);
router.get('/admin/all', authenticate, authorize(ROLES.ADMIN), c.getAllReviews);
router.post('/', authenticate, c.createReview);
router.put('/:id', authenticate, c.updateReview);          // edit own review (service already enforces ownership)
router.patch('/:id/status', authenticate, authorize(ROLES.ADMIN), c.updateReviewStatus);
router.delete('/:id', authenticate, c.deleteReview);
router.post('/:id/helpful', authenticate, c.voteHelpful);

module.exports = router;

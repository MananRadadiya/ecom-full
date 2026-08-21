const express = require('express');
const router = express.Router();
const c = require('../controllers/wishlist.controller');
const authenticate = require('../../../common/middleware/authenticate');

router.get('/', authenticate, c.getWishlist);
router.post('/', authenticate, c.addToWishlist);
router.delete('/:productId', authenticate, c.removeFromWishlist);
router.get('/check/:productId', authenticate, c.checkWishlist);

module.exports = router;

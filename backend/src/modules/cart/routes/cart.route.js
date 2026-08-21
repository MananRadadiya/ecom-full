const express = require('express');
const router = express.Router();
const c = require('../controllers/cart.controller');
const authenticate = require('../../../common/middleware/authenticate');

router.get('/', authenticate, c.getCart);
router.get('/count', authenticate, c.getCartCount);
router.post('/items', authenticate, c.addToCart);
router.put('/items/:itemId', authenticate, c.updateCartItem);
router.delete('/items/:itemId', authenticate, c.removeCartItem);
router.delete('/', authenticate, c.clearCart);

// Save for later
router.post('/items/:itemId/save-for-later', authenticate, c.saveForLater);
router.post('/saved/:savedId/move', authenticate, c.moveToCart);
router.delete('/saved/:savedId', authenticate, c.removeSaved);

// Coupon
router.post('/coupon', authenticate, c.applyCoupon);
router.delete('/coupon', authenticate, c.removeCoupon);

// Offer
router.post('/offer', authenticate, c.applyOffer);
router.delete('/offer', authenticate, c.removeOffer);

module.exports = router;

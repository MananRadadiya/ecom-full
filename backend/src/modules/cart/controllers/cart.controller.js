const asyncHandler = require('../../../common/middleware/asyncHandler');
const cartService = require('../services/cart.service');
const ApiResponse = require('../../../common/utils/ApiResponse');

const getCart = asyncHandler(async (req, res) => {
  const cart = await cartService.getCart(req.user._id);
  ApiResponse.ok(cart).send(res);
});

const addToCart = asyncHandler(async (req, res) => {
  try {
    const cart = await cartService.addItem(req.user._id, req.body);
    ApiResponse.ok(cart, 'Added to cart').send(res);
  } catch (error) {
    if (error.statusCode === 400 && error.message.includes('units available')) {
      return res.status(200).json({ success: false, message: error.message });
    }
    throw error;
  }
});

const updateCartItem = asyncHandler(async (req, res) => {
  try {
    const cart = await cartService.updateItem(req.user._id, req.params.itemId, req.body.quantity);
    ApiResponse.ok(cart, 'Cart updated').send(res);
  } catch (error) {
    if (error.statusCode === 400 && error.message.includes('units available')) {
      return res.status(200).json({ success: false, message: error.message });
    }
    throw error;
  }
});

const removeCartItem = asyncHandler(async (req, res) => {
  const cart = await cartService.removeItem(req.user._id, req.params.itemId);
  ApiResponse.ok(cart, 'Item removed').send(res);
});

const clearCart = asyncHandler(async (req, res) => {
  const result = await cartService.clearCart(req.user._id);
  ApiResponse.ok(null, result.message).send(res);
});

// ─── Save for later ──────────────────────────────
const saveForLater = asyncHandler(async (req, res) => {
  const cart = await cartService.saveForLater(req.user._id, req.params.itemId);
  ApiResponse.ok(cart, 'Saved for later').send(res);
});

const moveToCart = asyncHandler(async (req, res) => {
  const cart = await cartService.moveToCart(req.user._id, req.params.savedId);
  ApiResponse.ok(cart, 'Moved to cart').send(res);
});

const removeSaved = asyncHandler(async (req, res) => {
  const cart = await cartService.removeSaved(req.user._id, req.params.savedId);
  ApiResponse.ok(cart, 'Removed').send(res);
});

const applyCoupon = asyncHandler(async (req, res) => {
  const cart = await cartService.applyCoupon(req.user._id, req.body.couponCode);
  ApiResponse.ok(cart, 'Coupon applied').send(res);
});

const removeCoupon = asyncHandler(async (req, res) => {
  const cart = await cartService.removeCoupon(req.user._id);
  ApiResponse.ok(cart, 'Coupon removed').send(res);
});

const applyOffer = asyncHandler(async (req, res) => {
  const cart = await cartService.applyOffer(req.user._id, req.body.offerId);
  ApiResponse.ok(cart, 'Offer applied').send(res);
});

const removeOffer = asyncHandler(async (req, res) => {
  const cart = await cartService.removeOffer(req.user._id);
  ApiResponse.ok(cart, 'Offer removed').send(res);
});

const getCartCount = asyncHandler(async (req, res) => {
  const count = await cartService.getItemCount(req.user._id);
  ApiResponse.ok({ count }).send(res);
});

module.exports = {
  getCart, addToCart, updateCartItem, removeCartItem, clearCart,
  saveForLater, moveToCart, removeSaved,
  applyCoupon, removeCoupon, applyOffer, removeOffer, getCartCount,
};

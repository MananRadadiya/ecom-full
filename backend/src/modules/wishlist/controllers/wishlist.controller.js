const asyncHandler = require('../../../common/middleware/asyncHandler');
const wishlistService = require('../services/wishlist.service');
const ApiResponse = require('../../../common/utils/ApiResponse');

const getWishlist = asyncHandler(async (req, res) => {
  const wishlist = await wishlistService.getWishlist(req.user._id);
  ApiResponse.ok(wishlist).send(res);
});

const addToWishlist = asyncHandler(async (req, res) => {
  const wishlist = await wishlistService.addProduct(req.user._id, req.body.productId);
  ApiResponse.ok(wishlist, 'Added to wishlist').send(res);
});

const removeFromWishlist = asyncHandler(async (req, res) => {
  const wishlist = await wishlistService.removeProduct(req.user._id, req.params.productId);
  ApiResponse.ok(wishlist, 'Removed from wishlist').send(res);
});

const checkWishlist = asyncHandler(async (req, res) => {
  const inWishlist = await wishlistService.isInWishlist(req.user._id, req.params.productId);
  ApiResponse.ok({ inWishlist }).send(res);
});

module.exports = {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
  checkWishlist,
};

/**
 * Wishlist Service (MySQL)
 */
const wishlistModel = require('../models/wishlist.model');
const productRepository = require('../../product/models/product.model');
const ApiError = require('../../../common/utils/ApiError');

class WishlistService {
  async getWishlist(userId) {
    const products = await wishlistModel.getProducts(userId);
    return { products };
  }

  async addProduct(userId, productId) {
    const product = await productRepository.findById(productId);
    if (!product || !product.is_active) throw ApiError.notFound('Product not found');

    await wishlistModel.add(userId, productId);
    return this.getWishlist(userId);
  }

  async removeProduct(userId, productId) {
    await wishlistModel.remove(userId, productId);
    return this.getWishlist(userId);
  }

  async isInWishlist(userId, productId) {
    return wishlistModel.check(userId, productId);
  }
}

module.exports = new WishlistService();

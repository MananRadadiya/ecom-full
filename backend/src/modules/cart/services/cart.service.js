/**
 * Cart Service (MySQL)
 */
const cartModel = require('../models/cart.model');
const productRepository = require('../../product/models/product.model');
const ApiError = require('../../../common/utils/ApiError');
const pool = require('../../../common/config/db.config');

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

class CartService {
  /**
   * Build the full cart response object with items, savedForLater, coupon, and summary.
   */
  async getCart(userId) {
    const cart = await cartModel.getOrCreateCart(userId);
    const items = await cartModel.getItems(cart.id, false);
    const savedForLater = await cartModel.getItems(cart.id, true);

    // Shape items for the frontend
    const shapedItems = items.map(this._shapeItem);
    const shapedSaved = savedForLater.map(this._shapeItem);

    // Lazy requires to avoid circular deps at module load.
    const promotionEngine = require('../../promotion/services/promotion.engine');
    const settingsService = require('../../settings/services/settings.service');

    const evalResult = await promotionEngine.evaluateCart(
      shapedItems, 
      userId, 
      cart.applied_offer_id, 
      cart.coupon_code
    );

    const settings = await settingsService.getSettings();
    const delivery = evalResult.isFreeDelivery 
      ? 0 
      : (evalResult.baseSubtotal >= settings.freeDeliveryThreshold 
          ? 0 
          : settings.deliveryCharge);

    const finalTotal = round2(Math.max(0, evalResult.baseSubtotal - evalResult.offerDiscount - evalResult.couponDiscount + delivery));

    return {
      _id: cart.id,
      items: shapedItems,
      availableOffers: evalResult.availableOffers,
      savedForLater: shapedSaved,
      coupon: cart.coupon_code ? { code: cart.coupon_code, discount: evalResult.couponDiscount, error: evalResult.couponError } : null,
      summary: {
        mrpTotal: evalResult.mrpTotal,
        baseSubtotal: evalResult.baseSubtotal,
        productDiscount: evalResult.productDiscount,
        offerDiscount: evalResult.offerDiscount,
        couponDiscount: evalResult.couponDiscount,
        appliedOffer: evalResult.appliedOffer,
        manualOfferId: cart.applied_offer_id,
        appliedCoupon: evalResult.appliedCoupon,
        delivery,
        deliveryDiscount: delivery === 0 && settings.deliveryCharge > 0 ? settings.deliveryCharge : 0,
        isFreeDelivery: evalResult.isFreeDelivery,
        taxTracked: false,
        tax: 0,
        finalTotal,
      },
    };
  }

  /**
   * Shape a cart_items row into the frontend-expected format.
   */
  _shapeItem(row) {
    return {
      _id: row.id,
      product: {
        _id: row.product_id,
        name: row.product_name || row.name,
        thumbnail: row.product_thumbnail || row.image,
        slug: row.product_slug,
        stock: row.product_stock,
      },
      productId: row.product_id,
      categoryId: row.product_category_id,
      brandId: row.product_brand_id,
      variantId: row.variant_id,
      quantity: row.quantity,
      price: Number(row.price),
      mrp: Number(row.mrp),
      name: row.name,
      image: row.image,
      packLabel: row.variant_name,
      variantName: row.variant_name,
      sku: row.sku,
    };
  }

  async addItem(userId, { productId, quantity = 1, variantId = null }) {
    const product = await productRepository.findById(productId);
    if (!product || !product.is_active) {
      throw ApiError.notFound('Product not found or unavailable');
    }

    let price, mrp, image, variantName, sku, availableStock;

    if (variantId && product.has_variants) {
      const variant = (product.variants || []).find(v => v.id === Number(variantId));
      if (!variant) throw ApiError.notFound('Product variant not found');
      price = variant.price;
      mrp = variant.mrp;
      variantName = variant.name;
      sku = variant.sku;
      availableStock = variant.stock;
    } else {
      price = product.price;
      mrp = product.mrp;
      sku = product.sku;
      image = product.thumbnail || (product.images && product.images[0]);
      availableStock = product.stock;
    }

    if (product.track_inventory && availableStock < quantity) {
      if (availableStock <= 0) {
        throw ApiError.badRequest('This product is currently out of stock');
      }
      throw ApiError.badRequest(`Only ${availableStock} unit${availableStock === 1 ? '' : 's'} available in stock`);
    }

    const cart = await cartModel.getOrCreateCart(userId);
    const existing = await cartModel.findItem(cart.id, productId, variantId);

    if (existing) {
      const newQty = existing.quantity + quantity;
      if (product.track_inventory && availableStock < newQty) {
        if (availableStock <= 0) {
          throw ApiError.badRequest('This product is currently out of stock');
        }
        throw ApiError.badRequest(`Only ${availableStock} unit${availableStock === 1 ? '' : 's'} available in stock`);
      }
      await cartModel.updateItem(existing.id, newQty, price, mrp);
    } else {
      await cartModel.addItem(cart.id, {
        productId,
        variantId: variantId || null,
        quantity,
        price,
        mrp,
        name: product.name,
        image: image || product.thumbnail,
        variantName: variantName || null,
        sku: sku || null,
      });
    }

    return this.getCart(userId);
  }

  async updateItem(userId, itemId, quantity) {
    const cart = await cartModel.getOrCreateCart(userId);
    const item = await cartModel.findItemById(itemId);
    if (!item || item.cart_id !== cart.id) throw ApiError.notFound('Cart item not found');

    if (quantity <= 0) {
      await cartModel.removeItem(itemId);
    } else {
      const product = await productRepository.findById(item.product_id);
      
      let availableStock = product?.stock || 0;
      if (item.variant_id && product?.has_variants) {
        const variant = (product.variants || []).find(v => v.id === item.variant_id);
        if (variant) availableStock = variant.stock;
      }
      
      if (product?.track_inventory && availableStock < quantity) {
        if (availableStock <= 0) {
          throw ApiError.badRequest('This product is currently out of stock');
        }
        throw ApiError.badRequest(`Only ${availableStock} unit${availableStock === 1 ? '' : 's'} available in stock`);
      }
      await cartModel.updateItem(itemId, quantity);
    }

    return this.getCart(userId);
  }

  async removeItem(userId, itemId) {
    const cart = await cartModel.getOrCreateCart(userId);
    const item = await cartModel.findItemById(itemId);
    if (!item || item.cart_id !== cart.id) throw ApiError.notFound('Cart item not found');

    await cartModel.removeItem(itemId);
    return this.getCart(userId);
  }

  async clearCart(userId) {
    const cart = await cartModel.getOrCreateCart(userId);
    await cartModel.clearActiveItems(cart.id);
    await cartModel.clearCoupon(cart.id);
    return { message: 'Cart cleared' };
  }

  // ─── Save for later ─────────────────────────────
  async saveForLater(userId, itemId) {
    const cart = await cartModel.getOrCreateCart(userId);
    const item = await cartModel.findItemById(itemId);
    if (!item || item.cart_id !== cart.id) throw ApiError.notFound('Cart item not found');
    await cartModel.setSavedForLater(itemId, true);
    return this.getCart(userId);
  }

  async moveToCart(userId, savedId) {
    const cart = await cartModel.getOrCreateCart(userId);
    const item = await cartModel.findItemById(savedId);
    if (!item || item.cart_id !== cart.id) throw ApiError.notFound('Saved item not found');
    await cartModel.setSavedForLater(savedId, false);
    return this.getCart(userId);
  }

  async removeSaved(userId, savedId) {
    const cart = await cartModel.getOrCreateCart(userId);
    const item = await cartModel.findItemById(savedId);
    if (!item || item.cart_id !== cart.id) throw ApiError.notFound('Saved item not found');
    await cartModel.removeItem(savedId);
    return this.getCart(userId);
  }

  // ─── Coupons ────────────────────────────────────
  async applyCoupon(userId, couponCode) {
    const cart = await cartModel.getOrCreateCart(userId);
    const items = await cartModel.getItems(cart.id, false);
    if (!items.length) throw ApiError.badRequest('Cart is empty');

    // Just set it on cart and let evaluateCart handle validation
    await pool.query('UPDATE carts SET coupon_code = ? WHERE id = ?', [couponCode.toUpperCase().trim(), cart.id]);
    
    // Evaluate to see if it's valid, if not, throw
    const result = await this.getCart(userId);
    if (result.coupon?.error) {
      await pool.query('UPDATE carts SET coupon_code = NULL WHERE id = ?', [cart.id]);
      throw ApiError.badRequest(result.coupon.error);
    }
    
    return result;
  }

  /**
   * Apply a specific offer to the cart
   */
  async applyOffer(userId, offerId) {
    const cart = await cartModel.getOrCreateCart(userId);
    await cartModel.setAppliedOffer(cart.id, offerId);
    return this.getCart(userId);
  }

  /**
   * Remove the applied offer from the cart
   */
  async removeOffer(userId) {
    const cart = await cartModel.getOrCreateCart(userId);
    await cartModel.removeAppliedOffer(cart.id);
    return this.getCart(userId);
  }

  async removeCoupon(userId) {
    const cart = await cartModel.getOrCreateCart(userId);
    await cartModel.clearCoupon(cart.id);
    return this.getCart(userId);
  }

  async getItemCount(userId) {
    return cartModel.getItemCount(userId);
  }
}

module.exports = new CartService();

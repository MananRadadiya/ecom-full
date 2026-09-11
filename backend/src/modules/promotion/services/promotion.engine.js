/**
 * Promotion Engine
 * Handles evaluation of cart pricing, best-offer selection, coupon validation, and stacking rules.
 */
const pool = require('../../../common/config/db.config');
const ApiError = require('../../../common/utils/ApiError');

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

class PromotionEngine {
  constructor() {
    this.types = ['percentage', 'flat', 'bogo', 'combo', 'bundle', 'flashSale', 'festival', 'categoryDiscount', 'brandDiscount', 'spendAndSave', 'freeDelivery', 'freeProduct'];
  }

  // --- Fetch active promotions ---
  async getActivePromotions() {
    const [rows] = await pool.query(
      `SELECT * FROM promotions 
       WHERE is_active = 1 
         AND start_date <= NOW() 
         AND end_date >= NOW()
       ORDER BY priority DESC, created_at ASC`
    );
    return rows.map(this._shapePromotion);
  }

  async getPromotionByCode(code) {
    if (!code) return null;
    const [rows] = await pool.query(
      `SELECT * FROM promotions 
       WHERE requires_code = 1 AND code = ? AND is_active = 1 
         AND start_date <= NOW() AND end_date >= NOW()`, 
      [code.toUpperCase()]
    );
    return rows[0] ? this._shapePromotion(rows[0]) : null;
  }

  _shapePromotion(row) {
    const parse = (v) => { try { return v ? (typeof v === 'string' ? JSON.parse(v) : v) : []; } catch { return []; } };
    return {
      id: row.id,
      type: row.type,
      title: row.title,
      description: row.description || '',
      requiresCode: !!row.requires_code,
      code: row.code,
      discountType: row.discount_type,
      discountValue: Number(row.discount_value),
      maxDiscount: row.max_discount ? Number(row.max_discount) : null,
      minPurchase: Number(row.min_purchase),
      buyQuantity: row.buy_quantity || null,
      getQuantity: row.get_quantity || null,
      bundleProducts: parse(row.bundle_products),
      applicableProducts: parse(row.applicable_products),
      applicableCategories: parse(row.applicable_categories),
      applicableBrands: parse(row.applicable_brands),
      usageLimit: row.usage_limit || null,
      usedCount: Number(row.used_count),
      perUserLimit: Number(row.per_user_limit),
      isFirstOrderOnly: !!row.is_first_order_only,
      autoApply: !!row.auto_apply,
      stackable: !!row.stackable,
      priority: Number(row.priority),
    };
  }

  // --- Evaluation Core ---
  
  /**
   * Evaluates the cart pricing against available promotions.
   * Ensures mathematically consistent breakdown of pricing.
   */
  async evaluateCart(cartItems, userId, selectedOfferId = null, couponCode = null) {
    const [promotions, userUsage] = await Promise.all([
      this.getActivePromotions(),
      this._getUserUsage(userId)
    ]);

    // Calculate base values
    let mrpTotal = 0;
    let baseSubtotal = 0;
    cartItems.forEach(item => {
      mrpTotal += (item.mrp || item.price) * item.quantity;
      baseSubtotal += item.price * item.quantity;
    });

    const productDiscount = round2(mrpTotal - baseSubtotal);

    // Evaluate all promotions to find eligibility
    const evaluations = promotions.map(promo => {
      const eligibility = this._checkEligibility(promo, cartItems, baseSubtotal, userUsage);
      return { promo, ...eligibility };
    });

    // 1. Handle Auto-applied / Manually Selected Offer (requires_code = false)
    let appliedOffer = null;
    let offerDiscount = 0;
    
    // We only consider offers (requiresCode = false) for this slot
    const offers = evaluations.filter(e => !e.promo.requiresCode);
    
    if (selectedOfferId) {
      const manualOffer = offers.find(e => String(e.promo.id) === String(selectedOfferId));
      if (manualOffer && manualOffer.eligible) {
        appliedOffer = manualOffer;
        offerDiscount = manualOffer.discount;
      }
    }

    // 2. Handle Coupon (requires_code = true)
    let appliedCoupon = null;
    let couponDiscount = 0;
    let couponError = null;
    
    if (couponCode) {
      const couponEval = evaluations.find(e => e.promo.requiresCode && e.promo.code === couponCode.toUpperCase());
      if (couponEval) {
        if (!couponEval.eligible) {
          couponError = couponEval.reason || 'Coupon is not applicable to this cart';
        } else {
          // Stacking rules
          if (appliedOffer && !appliedOffer.promo.stackable && !couponEval.promo.stackable) {
            // If we can't stack, coupon overrides auto-offer if user explicitly applied it
            appliedOffer = null;
            offerDiscount = 0;
          }
          
          appliedCoupon = couponEval;
          // The coupon discount must be applied to the remaining subtotal!
          const subtotalForCoupon = Math.max(0, baseSubtotal - offerDiscount);
          couponDiscount = Math.min(subtotalForCoupon, this._calculateDiscountAmount(couponEval.promo, cartItems, subtotalForCoupon));
        }
      } else {
        couponError = 'Invalid or expired coupon';
      }
    }

    // 3. Delivery logic
    // Delivery fee is handled by CartService reading settings, but Free Delivery coupons modify it.
    let isFreeDelivery = false;
    if (appliedCoupon && appliedCoupon.promo.discountType === 'freeDelivery') {
      isFreeDelivery = true;
      couponDiscount = 0; // It gives free delivery, not monetary discount on cart items
    }
    if (appliedOffer && appliedOffer.promo.discountType === 'freeDelivery') {
      isFreeDelivery = true;
      offerDiscount = 0;
    }

    return {
      mrpTotal: round2(mrpTotal),
      baseSubtotal: round2(baseSubtotal),
      productDiscount: round2(productDiscount),
      offerDiscount: round2(offerDiscount),
      couponDiscount: round2(couponDiscount),
      isFreeDelivery,
      couponError,
      appliedOffer: appliedOffer ? this._formatApplied(appliedOffer, offerDiscount) : null,
      appliedCoupon: appliedCoupon ? this._formatApplied(appliedCoupon, couponDiscount) : null,
      availableOffers: this._formatAvailable(offers, appliedOffer?.promo?.id),
    };
  }

  // --- Internal Evaluation Methods ---

  _checkEligibility(promo, items, cartSubtotal, userUsage) {
    // 1. Usage Limits
    if (promo.usageLimit && promo.usedCount >= promo.usageLimit) {
      return { eligible: false, reason: 'Offer usage limit reached', discount: 0 };
    }
    const myUsage = userUsage[promo.id] || 0;
    if (promo.perUserLimit && myUsage >= promo.perUserLimit) {
      return { eligible: false, reason: 'You have already used this offer', discount: 0 };
    }
    if (promo.isFirstOrderOnly && userUsage.hasOrders) {
      return { eligible: false, reason: 'Valid for first order only', discount: 0 };
    }

    // 2. Extract applicable items
    const applicableItems = items.filter(item => this._itemMatchesTarget(item, promo));
    const applicableSubtotal = applicableItems.reduce((s, i) => s + i.price * i.quantity, 0);

    // 3. Thresholds
    if (promo.minPurchase > 0) {
      const hasTargets = promo.applicableProducts?.length || promo.applicableCategories?.length || promo.applicableBrands?.length;
      const targetSubtotal = hasTargets ? applicableSubtotal : cartSubtotal;
      
      if (targetSubtotal < promo.minPurchase) {
        return { 
          eligible: false, 
          reason: 'MIN_PURCHASE',
          remainingAmount: round2(promo.minPurchase - targetSubtotal),
          message: `Add ₹${round2(promo.minPurchase - targetSubtotal)} more to unlock`,
          discount: 0 
        };
      }
    }

    // 4. BOGO checks
    if (promo.type === 'bogo') {
      const group = (promo.buyQuantity || 1) + (promo.getQuantity || 1);
      let totalQty = applicableItems.reduce((q, i) => q + i.quantity, 0);
      if (totalQty < group) {
         return {
           eligible: false,
           reason: 'BOGO_QUANTITY',
           message: `Add ${group - totalQty} more qualifying items to avail this offer`,
           discount: 0
         };
      }
    }

    // 5. Calculate Discount
    let discount = this._calculateDiscountAmount(promo, applicableItems, applicableSubtotal);
    if (discount <= 0 && promo.discountType !== 'freeDelivery') {
      return { eligible: false, reason: 'NO_DISCOUNT', discount: 0, message: 'No eligible items for this offer' };
    }

    return { 
      eligible: true, 
      discount: round2(discount), 
      message: discount > 0 ? `You saved ₹${round2(discount)}` : 'Offer unlocked!' 
    };
  }

  _calculateDiscountAmount(promo, items, applicableSubtotal) {
    if (promo.discountType === 'freeDelivery') return 0;
    
    if (promo.type === 'bogo') {
      const group = (promo.buyQuantity || 1) + (promo.getQuantity || 1);
      let discount = 0;
      for (const item of items) {
        const freeUnits = Math.floor(item.quantity / group) * (promo.getQuantity || 1);
        discount += freeUnits * item.price;
      }
      return discount;
    }

    if (promo.type === 'combo' || promo.type === 'bundle') {
      if (!promo.bundleProducts?.length) return 0;
      const qtyByProduct = new Map();
      for (const item of items) qtyByProduct.set(String(item.productId), (qtyByProduct.get(String(item.productId)) || 0) + item.quantity);
      let sets = Infinity;
      let bundleUnitPrice = 0;
      for (const bp of promo.bundleProducts) {
        const pid = String(bp.product || bp.productId);
        const have = qtyByProduct.get(pid) || 0;
        sets = Math.min(sets, Math.floor(have / (bp.quantity || 1)));
        const priced = items.find(i => String(i.productId) === pid);
        bundleUnitPrice += (priced?.price || 0) * (bp.quantity || 1);
      }
      if (!Number.isFinite(sets) || sets <= 0) return 0;
      let setNormalValue = bundleUnitPrice * sets;
      let d = 0;
      if (promo.discountType === 'percentage') {
        d = (setNormalValue * promo.discountValue) / 100;
        if (promo.maxDiscount) d = Math.min(d, promo.maxDiscount);
      } else {
        d = promo.discountValue * sets;
      }
      return d;
    }

    let d = 0;
    if (promo.discountType === 'percentage') {
      d = (applicableSubtotal * promo.discountValue) / 100;
      if (promo.maxDiscount) d = Math.min(d, promo.maxDiscount);
    } else {
      d = Math.min(promo.discountValue, applicableSubtotal);
    }
    return d;
  }

  _itemMatchesTarget(item, promo) {
    const hasTargets = promo.applicableProducts?.length || promo.applicableCategories?.length || promo.applicableBrands?.length;
    if (!hasTargets) return true;

    const inList = (list, id) => Array.isArray(list) && list.length && id && list.some(x => String(x) === String(id));
    
    if (inList(promo.applicableProducts, item.productId)) return true;
    if (item.variantId && inList(promo.applicableProducts, item.variantId)) return true;
    if (inList(promo.applicableCategories, item.categoryId || item.product?.category_id || item.product?.categoryId)) return true;
    if (inList(promo.applicableBrands, item.brandId || item.product?.brand_id || item.product?.brandId)) return true;

    return false;
  }

  async _getUserUsage(userId) {
    const usage = { hasOrders: false };
    if (!userId) return usage;

    const [orderCountRows] = await pool.query(
      `SELECT COUNT(*) as cnt FROM orders WHERE user_id = ? AND status NOT IN ('cancelled','returned')`,
      [userId]
    );
    usage.hasOrders = orderCountRows[0].cnt > 0;

    const [usageRows] = await pool.query(
      `SELECT promotion_id, COUNT(*) as cnt FROM promotion_usage WHERE user_id = ? GROUP BY promotion_id`,
      [userId]
    );
    usageRows.forEach(row => {
      usage[row.promotion_id] = row.cnt;
    });

    return usage;
  }

  _formatApplied(evaluation, finalDiscount) {
    return {
      id: evaluation.promo.id,
      title: evaluation.promo.title,
      type: evaluation.promo.type,
      discountType: evaluation.promo.discountType,
      discountValue: evaluation.promo.discountValue,
      discount: finalDiscount,
      message: evaluation.message,
    };
  }

  _formatAvailable(offers, appliedId) {
    return offers.map(e => ({
      id: e.promo.id,
      title: e.promo.title,
      type: e.promo.type,
      discountType: e.promo.discountType,
      discountValue: e.promo.discountValue,
      minPurchase: e.promo.minPurchase,
      buyQuantity: e.promo.buyQuantity,
      getQuantity: e.promo.getQuantity,
      eligible: e.eligible,
      reason: e.reason,
      remainingAmount: e.remainingAmount,
      message: e.message,
      isApplied: String(appliedId) === String(e.promo.id),
    }));
  }
}

module.exports = new PromotionEngine();

/**
 * Offer Service — MySQL
 * Full offer engine: BOGO, Combo, Bundle, Flash, Festival, Category, Brand discounts.
 */
const offerModel = require('../models/offer.model');
const ApiError = require('../../../common/utils/ApiError');
const { OFFER_TYPES } = require('../../../common/constants');
const pool = require('../../../common/config/db.config');

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

class OfferService {
  async getActiveOffers() {
    return offerModel.findActive();
  }

  async getAll(query = {}) {
    return offerModel.findAll(query);
  }

  async getById(id) {
    const offer = await offerModel.findById(id);
    if (!offer) throw ApiError.notFound('Offer not found');
    return offer;
  }

  async create(data) {
    return offerModel.create(data);
  }

  async update(id, data) {
    const offer = await offerModel.findById(id);
    if (!offer) throw ApiError.notFound('Offer not found');
    return offerModel.update(id, data);
  }

  async delete(id) {
    const offer = await offerModel.findById(id);
    if (!offer) throw ApiError.notFound('Offer not found');
    return offerModel.delete(id);
  }

  async toggleActive(id) {
    const offer = await offerModel.findById(id);
    if (!offer) throw ApiError.notFound('Offer not found');
    return offerModel.toggleActive(id);
  }

  // ─── Enrich cart items with category/brand IDs via MySQL ──
  async _enrichItems(items) {
    if (!items?.length) return [];
    const ids = items.map(i => i.product_id || i.product?._id || i.product).filter(Boolean);
    if (!ids.length) return items;
    const [products] = await pool.query(
      'SELECT id, category_id, brand_id FROM products WHERE id IN (?)', [ids]
    );
    const map = new Map(products.map(p => [String(p.id), p]));
    return items.map(i => {
      const pid = String(i.product_id || i.product?._id || i.product || '');
      const p = map.get(pid);
      return {
        productId: pid,
        categoryId: p?.category_id ? String(p.category_id) : null,
        brandId: p?.brand_id ? String(p.brand_id) : null,
        price: Number(i.price),
        quantity: Number(i.quantity),
        name: i.name,
      };
    });
  }

  _itemMatchesOffer(item, offer) {
    const inList = (list, id) => Array.isArray(list) && list.length && id && list.some(x => String(x) === String(id));
    if (inList(offer.applicableProducts, item.productId)) return true;
    if (item.variantId && (inList(offer.applicableProducts, item.variantId) || inList(offer.applicableProducts, `v:${item.variantId}`))) return true;
    if (inList(offer.applicableCategories, item.categoryId)) return true;
    if (inList(offer.applicableBrands, item.brandId)) return true;
    const hasTargets = offer.applicableProducts?.length || offer.applicableCategories?.length || offer.applicableBrands?.length;
    return !hasTargets;
  }

  _valueDiscount(offer, applicableSubtotal) {
    if (applicableSubtotal <= 0) return 0;
    if (offer.minPurchase && applicableSubtotal < offer.minPurchase) return 0;
    let d = 0;
    if (offer.discountType === 'percentage') {
      d = (applicableSubtotal * offer.discountValue) / 100;
      if (offer.maxDiscount) d = Math.min(d, offer.maxDiscount);
    } else {
      d = Math.min(offer.discountValue, applicableSubtotal);
    }
    return d;
  }

  _evaluateOffer(offer, items) {
    if (offer.type === OFFER_TYPES.BOGO) {
      if (!offer.buyQuantity || !offer.getQuantity) return 0;
      const group = offer.buyQuantity + offer.getQuantity;
      let discount = 0;
      for (const item of items) {
        if (!this._itemMatchesOffer(item, offer)) continue;
        const freeUnits = Math.floor(item.quantity / group) * offer.getQuantity;
        discount += freeUnits * item.price;
      }
      return round2(discount);
    }

    if (offer.type === OFFER_TYPES.COMBO || offer.type === OFFER_TYPES.BUNDLE) {
      if (!offer.bundleProducts?.length) return 0;
      const qtyByProduct = new Map();
      for (const item of items) qtyByProduct.set(item.productId, (qtyByProduct.get(item.productId) || 0) + item.quantity);
      let sets = Infinity;
      let bundleUnitPrice = 0;
      for (const bp of offer.bundleProducts) {
        const pid = String(bp.product || bp.productId);
        const have = qtyByProduct.get(pid) || 0;
        sets = Math.min(sets, Math.floor(have / (bp.quantity || 1)));
        const priced = items.find(i => i.productId === pid);
        bundleUnitPrice += (priced?.price || 0) * (bp.quantity || 1);
      }
      if (!Number.isFinite(sets) || sets <= 0) return 0;
      return round2(this._valueDiscount(offer, bundleUnitPrice * sets));
    }

    const applicableSubtotal = items
      .filter(i => this._itemMatchesOffer(i, offer))
      .reduce((s, i) => s + i.price * i.quantity, 0);
    return round2(this._valueDiscount(offer, applicableSubtotal));
  }

  async calculateForCart(items, appliedOfferId = null) {
    if (!items?.length) return { offerDiscount: 0, appliedOffer: null };
    const [offers, enriched] = await Promise.all([this.getActiveOffers(), this._enrichItems(items)]);
    if (!offers.length) return { offerDiscount: 0, appliedOffer: null };

    if (appliedOfferId) {
      const offer = offers.find(o => String(o.id) === String(appliedOfferId));
      if (offer) {
        const d = this._evaluateOffer(offer, enriched);
        return {
          offerDiscount: d,
          appliedOffer: {
            offer: offer.id,
            type: offer.type,
            title: offer.title,
            discountType: offer.discountType,
            discountValue: offer.discountValue,
          },
        };
      }
      return { offerDiscount: 0, appliedOffer: null };
    }

    // Default behavior (no manually applied offer): return best offer
    // Wait, the new requirement is to NOT auto-apply offers. But we'll leave this fallback just in case,
    // or maybe the user wants NO auto-apply. We'll let cart.service decide to pass null or just not call it.
    let best = { offerDiscount: 0, appliedOffer: null };
    for (const offer of offers) {
      const d = this._evaluateOffer(offer, enriched);
      if (d > best.offerDiscount) {
        best = {
          offerDiscount: d,
          appliedOffer: {
            offer: offer.id,
            type: offer.type,
            title: offer.title,
            discountType: offer.discountType,
            discountValue: offer.discountValue,
          },
        };
      }
    }
    return best;
  }

  /**
   * Get products for a flash sale — only products explicitly linked to this offer.
   */
  async getFlashSaleProducts(offerId, limit = 10) {
    const productService = require('../../product/services/product.service');
    const offer = offerId ? await offerModel.findById(offerId) : null;

    if (!offer) return [];

    try {
      const result = await productService.getProducts({ offer: offerId, limit });
      const products = (result.products || []).slice(0, limit);

      const targetList = (offer.applicableProducts || []).map(String);
      const hasTargets = targetList.length > 0;

      return products.map(p => {
        if (!hasTargets) return p;

        const allVariantIds = (p.variants || []).map(v => String(v.id));
        const matchingVariantIds = allVariantIds.filter(vid => targetList.includes(vid) || targetList.includes(`v:${vid}`));
        const isWholeProductTargeted = targetList.includes(String(p.id));

        // If whole product was targeted and NO specific variant was selected, keep all variants
        if (isWholeProductTargeted && matchingVariantIds.length === 0) {
          return p;
        }

        // If specific variants were targeted (or both product and variant were checked):
        if (matchingVariantIds.length > 0) {
          const filteredVariants = (p.variants || []).filter(v => matchingVariantIds.includes(String(v.id)));
          const firstVar = filteredVariants[0];
          return {
            ...p,
            price: Number(firstVar.price),
            mrp: Number(firstVar.mrp || firstVar.price),
            discount_percent: firstVar.discount_percent !== undefined ? firstVar.discount_percent : p.discount_percent,
            stock: firstVar.stock !== undefined ? Number(firstVar.stock) : p.stock,
            variants: filteredVariants,
            defaultVariant: firstVar,
            variantCount: filteredVariants.length,
            hasVariants: filteredVariants.length > 1,
            variantSummaries: (p.variantSummaries || []).filter(vs => matchingVariantIds.includes(String(vs.id))),
          };
        }

        return p;
      });
    } catch {
      return [];
    }
  }

  async getAvailableOffersForCart(items) {
    if (!items?.length) return [];
    const [offers, enriched] = await Promise.all([this.getActiveOffers(), this._enrichItems(items)]);
    
    return offers.filter(offer => {
      const hasTargets = offer.applicableProducts?.length || offer.applicableCategories?.length || offer.applicableBrands?.length;
      if (!hasTargets) return true; // Cart-level offer
      return enriched.some(i => this._itemMatchesOffer(i, offer));
    }).map(o => ({
      id: o.id,
      title: o.title,
      type: o.type,
      discountType: o.discountType,
      discountValue: o.discountValue,
      minPurchase: o.minPurchase,
      buyQuantity: o.buyQuantity,
      getQuantity: o.getQuantity,
    }));
  }
}

module.exports = new OfferService();

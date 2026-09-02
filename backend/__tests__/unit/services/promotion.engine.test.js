/**
 * Unit tests for PromotionEngine
 *
 * Covers: percentage discounts, flat discounts, BOGO, free-delivery,
 * minPurchase threshold, coupon stacking rules, per-user limit,
 * global usage limit, first-order-only, and maxDiscount cap.
 *
 * All DB calls are mocked — no real MySQL required.
 */

process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test_access_secret_1234567890';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_1234567890';
process.env.DB_USER = 'test';
process.env.DB_NAME = 'test_db';
process.env.COOKIE_SECURE = 'false';

const mockQuery = jest.fn();
jest.mock('../../../src/common/config/db.config', () => ({
  query: mockQuery,
  getConnection: jest.fn(),
  testConnection: jest.fn(),
}));

const promotionEngine = require('../../../src/modules/promotion/services/promotion.engine');

// ─── Helpers ───────────────────────────────────────────────────────────────

/** Build a minimal promotion row (DB-shaped). */
function makePromo(overrides = {}) {
  return {
    id: 1,
    type: 'percentage',
    title: 'Test Offer',
    description: '',
    requires_code: 0,
    code: null,
    discount_type: 'percentage',
    discount_value: '10',
    max_discount: null,
    min_purchase: '0',
    buy_quantity: null,
    get_quantity: null,
    bundle_products: null,
    applicable_products: null,
    applicable_categories: null,
    applicable_brands: null,
    usage_limit: null,
    used_count: '0',
    per_user_limit: '0',
    is_first_order_only: 0,
    auto_apply: 1,
    stackable: 1,
    priority: '0',
    ...overrides,
  };
}

/** Build a minimal cart item. */
function makeItem(overrides = {}) {
  return {
    productId: 1,
    name: 'Apple',
    price: 100,
    mrp: 120,
    quantity: 2,
    categoryId: 10,
    brandId: 5,
    ...overrides,
  };
}

/** Set up mockQuery to return the given promotions and empty usage. */
function mockPromotionsAndUsage(promos = [], usageRows = [], orderCount = 0) {
  mockQuery
    .mockResolvedValueOnce([promos])            // getActivePromotions
    .mockResolvedValueOnce([[{ cnt: orderCount }]])  // _getUserUsage order count
    .mockResolvedValueOnce([usageRows]);             // _getUserUsage promotion_usage
}

// ───────────────────────────────────────────────────────────────────────────

describe('PromotionEngine', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  // ─── Base calculations ──────────────────────────────────────────────────

  describe('base pricing (no promotions)', () => {
    it('should correctly compute mrpTotal, baseSubtotal, and productDiscount', async () => {
      mockPromotionsAndUsage([]);

      const items = [makeItem({ price: 100, mrp: 120, quantity: 2 })];
      const result = await promotionEngine.evaluateCart(items, 1);

      expect(result.mrpTotal).toBe(240);
      expect(result.baseSubtotal).toBe(200);
      expect(result.productDiscount).toBe(40);
      expect(result.offerDiscount).toBe(0);
      expect(result.couponDiscount).toBe(0);
    });

    it('should return zero discounts when cart is empty', async () => {
      mockPromotionsAndUsage([]);

      const result = await promotionEngine.evaluateCart([], 1);

      expect(result.mrpTotal).toBe(0);
      expect(result.baseSubtotal).toBe(0);
      expect(result.offerDiscount).toBe(0);
    });
  });

  // ─── Percentage discount ────────────────────────────────────────────────

  describe('percentage discount offer', () => {
    it('should apply 10% discount to all items', async () => {
      const promo = makePromo({ discount_type: 'percentage', discount_value: '10' });
      mockPromotionsAndUsage([promo]);

      const items = [makeItem({ price: 200, mrp: 200, quantity: 1 })];
      const result = await promotionEngine.evaluateCart(items, 1, promo.id);

      expect(result.offerDiscount).toBe(20); // 10% of 200
    });

    it('should cap percentage discount at maxDiscount', async () => {
      const promo = makePromo({ discount_type: 'percentage', discount_value: '50', max_discount: '30' });
      mockPromotionsAndUsage([promo]);

      const items = [makeItem({ price: 200, mrp: 200, quantity: 1 })];
      const result = await promotionEngine.evaluateCart(items, 1, promo.id);

      expect(result.offerDiscount).toBe(30); // capped at maxDiscount=30
    });
  });

  // ─── Flat discount ──────────────────────────────────────────────────────

  describe('flat discount offer', () => {
    it('should apply flat ₹50 discount', async () => {
      const promo = makePromo({ discount_type: 'flat', discount_value: '50' });
      mockPromotionsAndUsage([promo]);

      const items = [makeItem({ price: 300, mrp: 300, quantity: 1 })];
      const result = await promotionEngine.evaluateCart(items, 1, promo.id);

      expect(result.offerDiscount).toBe(50);
    });

    it('should not give discount greater than cart subtotal', async () => {
      const promo = makePromo({ discount_type: 'flat', discount_value: '999' });
      mockPromotionsAndUsage([promo]);

      const items = [makeItem({ price: 100, mrp: 100, quantity: 1 })];
      const result = await promotionEngine.evaluateCart(items, 1, promo.id);

      // Discount capped at cart value = 100
      expect(result.offerDiscount).toBeLessThanOrEqual(100);
    });
  });

  // ─── Minimum purchase threshold ─────────────────────────────────────────

  describe('minPurchase threshold', () => {
    it('should NOT apply offer when cart is below minPurchase', async () => {
      const promo = makePromo({ min_purchase: '500' });
      mockPromotionsAndUsage([promo]);

      const items = [makeItem({ price: 200, mrp: 200, quantity: 1 })]; // subtotal = 200 < 500
      const result = await promotionEngine.evaluateCart(items, 1, promo.id);

      expect(result.offerDiscount).toBe(0);
      const available = result.availableOffers[0];
      expect(available.eligible).toBe(false);
      expect(available.reason).toBe('MIN_PURCHASE');
      expect(available.remainingAmount).toBe(300);
    });

    it('should apply offer when cart meets minPurchase exactly', async () => {
      const promo = makePromo({ min_purchase: '200', discount_type: 'flat', discount_value: '20' });
      mockPromotionsAndUsage([promo]);

      const items = [makeItem({ price: 200, mrp: 200, quantity: 1 })]; // exactly 200
      const result = await promotionEngine.evaluateCart(items, 1, promo.id);

      expect(result.offerDiscount).toBe(20);
    });
  });

  // ─── BOGO ───────────────────────────────────────────────────────────────

  describe('BOGO offer', () => {
    it('should apply BOGO (buy 2 get 1 free) correctly', async () => {
      const promo = makePromo({
        type: 'bogo',
        discount_type: 'bogo',
        buy_quantity: 2,
        get_quantity: 1,
        discount_value: '0',
      });
      mockPromotionsAndUsage([promo]);

      // 3 items, price=100 — buy 2 get 1 free = 1 free unit = ₹100 saved
      const items = [makeItem({ price: 100, mrp: 100, quantity: 3 })];
      const result = await promotionEngine.evaluateCart(items, 1, promo.id);

      expect(result.offerDiscount).toBe(100); // 1 free item
    });

    it('should reject BOGO when quantity is insufficient', async () => {
      const promo = makePromo({ type: 'bogo', buy_quantity: 2, get_quantity: 1, discount_value: '0' });
      mockPromotionsAndUsage([promo]);

      const items = [makeItem({ price: 100, mrp: 100, quantity: 1 })]; // only 1, need 3
      const result = await promotionEngine.evaluateCart(items, 1, promo.id);

      expect(result.offerDiscount).toBe(0);
      expect(result.availableOffers[0].eligible).toBe(false);
      expect(result.availableOffers[0].reason).toBe('BOGO_QUANTITY');
    });
  });

  // ─── Free delivery offer ────────────────────────────────────────────────

  describe('free delivery offer', () => {
    it('should set isFreeDelivery=true and give no monetary discount', async () => {
      const promo = makePromo({ discount_type: 'freeDelivery', discount_value: '0' });
      mockPromotionsAndUsage([promo]);

      const items = [makeItem({ price: 200, mrp: 200, quantity: 1 })];
      const result = await promotionEngine.evaluateCart(items, 1, promo.id);

      expect(result.isFreeDelivery).toBe(true);
      expect(result.offerDiscount).toBe(0);
    });
  });

  // ─── Category / Brand targeted offers ──────────────────────────────────

  describe('targeted offers (by category)', () => {
    it('should only discount items in the applicable category', async () => {
      const promo = makePromo({
        discount_type: 'flat',
        discount_value: '50',
        applicable_categories: JSON.stringify([10]), // category 10
      });
      mockPromotionsAndUsage([promo]);

      const items = [
        makeItem({ productId: 1, price: 200, mrp: 200, quantity: 1, categoryId: 10 }), // matches
        makeItem({ productId: 2, price: 200, mrp: 200, quantity: 1, categoryId: 99 }), // doesn't match
      ];
      const result = await promotionEngine.evaluateCart(items, 1, promo.id);

      // Only 200 (1 item) is in applicable category, flat 50 discount → but max is 200
      expect(result.offerDiscount).toBe(50);
    });

    it('should give 0 discount when no items match the category', async () => {
      const promo = makePromo({
        discount_type: 'flat',
        discount_value: '50',
        applicable_categories: JSON.stringify([99]),
      });
      mockPromotionsAndUsage([promo]);

      const items = [makeItem({ price: 200, mrp: 200, quantity: 1, categoryId: 10 })];
      const result = await promotionEngine.evaluateCart(items, 1, promo.id);

      expect(result.offerDiscount).toBe(0);
    });
  });

  // ─── Global usage limit ─────────────────────────────────────────────────

  describe('global usage limit', () => {
    it('should not apply offer when global usage limit is reached', async () => {
      const promo = makePromo({ usage_limit: '5', used_count: '5' });
      mockPromotionsAndUsage([promo]);

      const items = [makeItem({ price: 200, mrp: 200, quantity: 1 })];
      const result = await promotionEngine.evaluateCart(items, 1, promo.id);

      expect(result.offerDiscount).toBe(0);
      expect(result.availableOffers[0].eligible).toBe(false);
      expect(result.availableOffers[0].reason).toBe('Offer usage limit reached');
    });

    it('should apply offer when usage count is under the limit', async () => {
      const promo = makePromo({ usage_limit: '10', used_count: '3', discount_type: 'flat', discount_value: '20' });
      mockPromotionsAndUsage([promo]);

      const items = [makeItem({ price: 200, mrp: 200, quantity: 1 })];
      const result = await promotionEngine.evaluateCart(items, 1, promo.id);

      expect(result.offerDiscount).toBe(20);
    });
  });

  // ─── Per-user limit ─────────────────────────────────────────────────────

  describe('per-user limit', () => {
    it('should block offer when user has exhausted per-user limit', async () => {
      const promo = makePromo({ id: 42, per_user_limit: '1' });
      // User has already used promo 42 once
      mockPromotionsAndUsage([promo], [{ promotion_id: 42, cnt: 1 }]);

      const items = [makeItem({ price: 200, mrp: 200, quantity: 1 })];
      const result = await promotionEngine.evaluateCart(items, 1, promo.id);

      expect(result.offerDiscount).toBe(0);
    });
  });

  // ─── First-order-only ───────────────────────────────────────────────────

  describe('first-order-only promotion', () => {
    it('should block promo if user already has orders', async () => {
      const promo = makePromo({ is_first_order_only: 1, discount_type: 'flat', discount_value: '50' });
      mockPromotionsAndUsage([promo], [], 2); // 2 existing orders

      const items = [makeItem({ price: 200, mrp: 200, quantity: 1 })];
      const result = await promotionEngine.evaluateCart(items, 1, promo.id);

      expect(result.offerDiscount).toBe(0);
    });

    it('should allow promo if user has no prior orders', async () => {
      const promo = makePromo({ is_first_order_only: 1, discount_type: 'flat', discount_value: '50' });
      mockPromotionsAndUsage([promo], [], 0); // no prior orders

      const items = [makeItem({ price: 200, mrp: 200, quantity: 1 })];
      const result = await promotionEngine.evaluateCart(items, 1, promo.id);

      expect(result.offerDiscount).toBe(50);
    });
  });

  // ─── Coupon validation ──────────────────────────────────────────────────

  describe('coupon code validation', () => {
    it('should apply percentage coupon correctly', async () => {
      const coupon = makePromo({
        id: 99, requires_code: 1, code: 'SAVE10',
        discount_type: 'percentage', discount_value: '10',
      });
      mockPromotionsAndUsage([coupon]);

      const items = [makeItem({ price: 500, mrp: 500, quantity: 1 })];
      const result = await promotionEngine.evaluateCart(items, 1, null, 'SAVE10');

      expect(result.couponDiscount).toBe(50); // 10% of 500
      expect(result.appliedCoupon).not.toBeNull();
    });

    it('should return couponError for invalid coupon code', async () => {
      mockPromotionsAndUsage([]); // No promotions at all

      const items = [makeItem({ price: 500, mrp: 500, quantity: 1 })];
      const result = await promotionEngine.evaluateCart(items, 1, null, 'INVALID_CODE');

      expect(result.couponDiscount).toBe(0);
      expect(result.couponError).toBe('Invalid or expired coupon');
    });

    it('should return couponError when coupon is not eligible (minPurchase not met)', async () => {
      const coupon = makePromo({
        id: 99, requires_code: 1, code: 'SAVE50',
        min_purchase: '1000', discount_type: 'flat', discount_value: '50',
      });
      mockPromotionsAndUsage([coupon]);

      const items = [makeItem({ price: 300, mrp: 300, quantity: 1 })]; // 300 < 1000
      const result = await promotionEngine.evaluateCart(items, 1, null, 'SAVE50');

      expect(result.couponDiscount).toBe(0);
      expect(result.couponError).toBeTruthy();
    });

    it('should apply coupon to the post-offer subtotal when both are present', async () => {
      // offer = 10% off, coupon = flat ₹20 off remaining
      const offer = makePromo({ id: 1, requires_code: 0, discount_type: 'flat', discount_value: '50', stackable: 1 });
      const coupon = makePromo({
        id: 99, requires_code: 1, code: 'EXTRA20',
        discount_type: 'flat', discount_value: '20', stackable: 1,
      });
      mockPromotionsAndUsage([offer, coupon]);

      const items = [makeItem({ price: 300, mrp: 300, quantity: 1 })];
      const result = await promotionEngine.evaluateCart(items, 1, 1, 'EXTRA20');

      // offer knocks off 50 → remaining = 250, coupon knocks off 20
      expect(result.offerDiscount).toBe(50);
      expect(result.couponDiscount).toBe(20);
    });
  });

  // ─── availableOffers list ───────────────────────────────────────────────

  describe('availableOffers list', () => {
    it('should list all non-code offers with eligible status', async () => {
      const eligible = makePromo({ id: 1, title: 'Eligible Offer', min_purchase: '0' });
      const ineligible = makePromo({ id: 2, title: 'Big Offer', min_purchase: '9999' });
      mockPromotionsAndUsage([eligible, ineligible]);

      const items = [makeItem({ price: 100, mrp: 100, quantity: 1 })];
      const result = await promotionEngine.evaluateCart(items, 1);

      expect(result.availableOffers).toHaveLength(2);
      const e = result.availableOffers.find(o => o.id === 1);
      const i = result.availableOffers.find(o => o.id === 2);
      expect(e.eligible).toBe(true);
      expect(i.eligible).toBe(false);
    });
  });

  // ─── rounding correctness ───────────────────────────────────────────────

  describe('rounding', () => {
    it('should round all money values to 2 decimal places', async () => {
      const promo = makePromo({ discount_type: 'percentage', discount_value: '33.333' });
      mockPromotionsAndUsage([promo]);

      const items = [makeItem({ price: 100, mrp: 100, quantity: 1 })];
      const result = await promotionEngine.evaluateCart(items, 1, promo.id);

      expect(Number.isInteger(result.offerDiscount * 100)).toBe(true);
    });
  });
});

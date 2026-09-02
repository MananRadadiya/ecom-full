/**
 * Unit tests for CouponService.validate()
 *
 * Covers: invalid code, inactive coupon, not-yet-started, expired,
 * global usage limit, per-user limit, minimum order amount,
 * first-order-only restriction, flat/percentage/freeDelivery discount calc.
 */

process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test_access_secret_1234567890';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_1234567890';
process.env.DB_USER = 'test';
process.env.DB_NAME = 'test_db';
process.env.COOKIE_SECURE = 'false';

const mockPool = { query: jest.fn() };
jest.mock('../../../src/common/config/db.config', () => mockPool);

const mockCouponModel = {
  findAll:          jest.fn(),
  findById:         jest.fn(),
  findByCode:       jest.fn(),
  create:           jest.fn(),
  update:           jest.fn(),
  delete:           jest.fn(),
  toggleActive:     jest.fn(),
  getUserUsageCount: jest.fn(),
};
jest.mock('../../../src/modules/coupon/models/coupon.model', () => mockCouponModel);

const CouponService = require('../../../src/modules/coupon/services/coupon.service');

// ─── Coupon factory ─────────────────────────────────────────────────────────

function makeCoupon(overrides = {}) {
  const now = new Date();
  const past  = new Date(now.getTime() - 1000 * 60 * 60); // 1 hour ago
  const future = new Date(now.getTime() + 1000 * 60 * 60 * 24 * 7); // 7 days from now

  return {
    id: 1,
    code: 'SAVE10',
    type: 'flat',
    value: 50,
    maxDiscount: null,
    minOrderAmount: 0,
    maxUsageCount: null,
    usedCount: 0,
    perUserLimit: 0,
    isActive: true,
    isFirstOrderOnly: false,
    startsAt: past,
    expiresAt: future,
    ...overrides,
  };
}

// ───────────────────────────────────────────────────────────────────────────

describe('CouponService.validate', () => {
  const USER_ID = 1;

  afterEach(() => {
    jest.clearAllMocks();
  });

  // ─── Invalid / not found ───────────────────────────────────────────────

  it('should throw 400 for a non-existent coupon code', async () => {
    mockCouponModel.findByCode.mockResolvedValue(null);

    await expect(
      CouponService.validate('NOTREAL', USER_ID, 500)
    ).rejects.toMatchObject({ statusCode: 400, message: 'Invalid or expired coupon' });
  });

  it('should throw 400 for an inactive coupon', async () => {
    mockCouponModel.findByCode.mockResolvedValue(makeCoupon({ isActive: false }));

    await expect(
      CouponService.validate('SAVE10', USER_ID, 500)
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  // ─── Date validity ─────────────────────────────────────────────────────

  it('should throw 400 when coupon has not started yet', async () => {
    const futureStart = new Date(Date.now() + 1000 * 60 * 60 * 24); // tomorrow
    mockCouponModel.findByCode.mockResolvedValue(makeCoupon({ startsAt: futureStart }));

    await expect(
      CouponService.validate('SAVE10', USER_ID, 500)
    ).rejects.toMatchObject({ statusCode: 400, message: 'This coupon is not yet active' });
  });

  it('should throw 400 for an expired coupon', async () => {
    const pastExpiry = new Date(Date.now() - 1000); // 1 second ago
    mockCouponModel.findByCode.mockResolvedValue(makeCoupon({ expiresAt: pastExpiry }));

    await expect(
      CouponService.validate('SAVE10', USER_ID, 500)
    ).rejects.toMatchObject({ statusCode: 400, message: 'This coupon has expired' });
  });

  // ─── Global usage limit ────────────────────────────────────────────────

  it('should throw 400 when global usage limit is reached', async () => {
    mockCouponModel.findByCode.mockResolvedValue(makeCoupon({ maxUsageCount: 100, usedCount: 100 }));

    await expect(
      CouponService.validate('SAVE10', USER_ID, 500)
    ).rejects.toMatchObject({ statusCode: 400, message: 'Coupon usage limit reached' });
  });

  it('should pass when usedCount is under the limit', async () => {
    mockCouponModel.findByCode.mockResolvedValue(makeCoupon({ maxUsageCount: 100, usedCount: 99 }));
    mockCouponModel.getUserUsageCount.mockResolvedValue(0);
    mockPool.query.mockResolvedValue([[{ cnt: 0 }]]);

    const result = await CouponService.validate('SAVE10', USER_ID, 500);
    expect(result.coupon.code).toBe('SAVE10');
  });

  // ─── Per-user limit ────────────────────────────────────────────────────

  it('should throw 400 when user has hit per-user limit', async () => {
    mockCouponModel.findByCode.mockResolvedValue(makeCoupon({ perUserLimit: 1 }));
    mockCouponModel.getUserUsageCount.mockResolvedValue(1); // already used once

    await expect(
      CouponService.validate('SAVE10', USER_ID, 500)
    ).rejects.toMatchObject({ statusCode: 400, message: 'You have already used this coupon' });
  });

  it('should pass when user usage is under the per-user limit', async () => {
    mockCouponModel.findByCode.mockResolvedValue(makeCoupon({ perUserLimit: 3 }));
    mockCouponModel.getUserUsageCount.mockResolvedValue(2);
    mockPool.query.mockResolvedValue([[{ cnt: 1 }]]); // user has 1 order

    const result = await CouponService.validate('SAVE10', USER_ID, 500);
    expect(result).toBeDefined();
  });

  // ─── Minimum order amount ──────────────────────────────────────────────

  it('should throw 400 when cart subtotal is below minOrderAmount', async () => {
    mockCouponModel.findByCode.mockResolvedValue(makeCoupon({ minOrderAmount: 500 }));

    await expect(
      CouponService.validate('SAVE10', USER_ID, 300) // 300 < 500
    ).rejects.toMatchObject({ statusCode: 400, message: 'Minimum order amount is ₹500' });
  });

  it('should pass when cart subtotal meets minOrderAmount exactly', async () => {
    mockCouponModel.findByCode.mockResolvedValue(makeCoupon({ minOrderAmount: 300 }));
    mockPool.query.mockResolvedValue([[{ cnt: 0 }]]);

    const result = await CouponService.validate('SAVE10', USER_ID, 300);
    expect(result.discount).toBeGreaterThanOrEqual(0);
  });

  // ─── First-order-only ──────────────────────────────────────────────────

  it('should throw 400 for first-order-only coupon when user has prior orders', async () => {
    mockCouponModel.findByCode.mockResolvedValue(makeCoupon({ isFirstOrderOnly: true }));
    mockPool.query.mockResolvedValue([[{ cnt: 3 }]]); // user has 3 orders

    await expect(
      CouponService.validate('SAVE10', USER_ID, 500)
    ).rejects.toMatchObject({ statusCode: 400, message: 'This coupon is valid only on your first order' });
  });

  it('should allow first-order-only coupon for a new user', async () => {
    mockCouponModel.findByCode.mockResolvedValue(makeCoupon({ isFirstOrderOnly: true }));
    mockPool.query.mockResolvedValue([[{ cnt: 0 }]]); // no prior orders

    const result = await CouponService.validate('SAVE10', USER_ID, 500);
    expect(result.coupon).toBeDefined();
  });

  // ─── Discount calculations ─────────────────────────────────────────────

  describe('flat coupon', () => {
    it('should return value as discount', async () => {
      mockCouponModel.findByCode.mockResolvedValue(makeCoupon({ type: 'flat', value: 50 }));
      mockPool.query.mockResolvedValue([[{ cnt: 0 }]]);

      const { discount } = await CouponService.validate('SAVE10', USER_ID, 500);
      expect(discount).toBe(50);
    });

    it('should cap flat discount at cart subtotal', async () => {
      mockCouponModel.findByCode.mockResolvedValue(makeCoupon({ type: 'flat', value: 9999 }));
      mockPool.query.mockResolvedValue([[{ cnt: 0 }]]);

      const { discount } = await CouponService.validate('SAVE10', USER_ID, 200);
      expect(discount).toBe(200); // capped at cart value
    });
  });

  describe('percentage coupon', () => {
    it('should calculate percentage discount correctly', async () => {
      mockCouponModel.findByCode.mockResolvedValue(makeCoupon({ type: 'percentage', value: 10 }));
      mockPool.query.mockResolvedValue([[{ cnt: 0 }]]);

      const { discount } = await CouponService.validate('SAVE10', USER_ID, 500);
      expect(discount).toBe(50); // 10% of 500
    });

    it('should cap percentage discount at maxDiscount', async () => {
      mockCouponModel.findByCode.mockResolvedValue(makeCoupon({ type: 'percentage', value: 50, maxDiscount: 75 }));
      mockPool.query.mockResolvedValue([[{ cnt: 0 }]]);

      const { discount } = await CouponService.validate('SAVE10', USER_ID, 500);
      expect(discount).toBe(75); // 50% of 500 = 250, capped at 75
    });
  });

  describe('freeDelivery coupon', () => {
    it('should return zero monetary discount for freeDelivery type', async () => {
      mockCouponModel.findByCode.mockResolvedValue(makeCoupon({ type: 'freeDelivery', value: 0 }));
      mockPool.query.mockResolvedValue([[{ cnt: 0 }]]);

      const { discount } = await CouponService.validate('FREEDEL', USER_ID, 300);
      expect(discount).toBe(0);
    });
  });

  // ─── Rounding ──────────────────────────────────────────────────────────

  it('should round discount to 2 decimal places', async () => {
    mockCouponModel.findByCode.mockResolvedValue(makeCoupon({ type: 'percentage', value: 33.333 }));
    mockPool.query.mockResolvedValue([[{ cnt: 0 }]]);

    const { discount } = await CouponService.validate('SAVE10', USER_ID, 300);
    expect(Number.isInteger(discount * 100)).toBe(true);
  });
});

/**
 * Unit tests for CartService.
 */

process.env.JWT_ACCESS_SECRET = 'test_access_secret_1234567890';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_1234567890';
process.env.NODE_ENV = 'test';
process.env.DB_USER = 'test';
process.env.DB_NAME = 'test_db';
process.env.COOKIE_SECURE = 'false';

const mockQuery = jest.fn();
jest.mock('../../../src/common/config/db.config', () => ({
  query: mockQuery,
  getConnection: jest.fn(),
  testConnection: jest.fn(),
}));

// Mock cart model
const mockCartModel = {
  getOrCreateCart: jest.fn(),
  getItems: jest.fn(),
  findItem: jest.fn(),
  findItemById: jest.fn(),
  addItem: jest.fn(),
  updateItem: jest.fn(),
  removeItem: jest.fn(),
  clearActiveItems: jest.fn(),
  clearCoupon: jest.fn(),
  setSavedForLater: jest.fn(),
  setAppliedOffer: jest.fn(),
  removeAppliedOffer: jest.fn(),
  getItemCount: jest.fn(),
};
jest.mock('../../../src/modules/cart/models/cart.model', () => mockCartModel);

// Mock product repository
const mockProductRepo = {
  findById: jest.fn(),
};
jest.mock('../../../src/modules/product/models/product.model', () => mockProductRepo);

// Mock promotion engine
jest.mock('../../../src/modules/promotion/services/promotion.engine', () => ({
  evaluateCart: jest.fn().mockResolvedValue({
    mrpTotal: 100,
    baseSubtotal: 90,
    productDiscount: 10,
    offerDiscount: 0,
    couponDiscount: 0,
    isFreeDelivery: false,
    availableOffers: [],
    appliedOffer: null,
    appliedCoupon: null,
  }),
}));

// Mock settings service
jest.mock('../../../src/modules/settings/services/settings.service', () => ({
  getSettings: jest.fn().mockResolvedValue({
    freeDeliveryThreshold: 500,
    deliveryCharge: 40,
    minOrderAmount: 100,
  }),
}));

const CartService = require('../../../src/modules/cart/services/cart.service');
const ApiError = require('../../../src/common/utils/ApiError');

describe('CartService', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  const mockCart = { id: 1, user_id: 1, coupon_code: null, applied_offer_id: null };

  // ─── addItem ──────────────────────────────────────────
  describe('addItem', () => {
    it('should add a new product to cart', async () => {
      const product = {
        id: 10, name: 'Apple', is_active: true, price: 50, mrp: 60,
        thumbnail: 'apple.jpg', stock: 100, track_inventory: true,
        has_variants: false, sku: 'APL-001',
      };
      mockProductRepo.findById.mockResolvedValue(product);
      mockCartModel.getOrCreateCart.mockResolvedValue(mockCart);
      mockCartModel.findItem.mockResolvedValue(null); // not in cart yet
      mockCartModel.addItem.mockResolvedValue(undefined);
      // Mock getCart for return value
      mockCartModel.getItems.mockResolvedValue([]);

      // addItem internally calls getCart which needs these
      mockCartModel.getItems
        .mockResolvedValueOnce([]) // active items for getCart
        .mockResolvedValueOnce([]); // saved items for getCart

      await CartService.addItem(1, { productId: 10, quantity: 2 });

      expect(mockCartModel.addItem).toHaveBeenCalledWith(1, expect.objectContaining({
        productId: 10,
        quantity: 2,
        price: 50,
        mrp: 60,
      }));
    });

    it('should throw 404 for inactive product', async () => {
      mockProductRepo.findById.mockResolvedValue({ id: 10, is_active: false });

      await expect(
        CartService.addItem(1, { productId: 10, quantity: 1 })
      ).rejects.toMatchObject({ statusCode: 404 });
    });

    it('should throw 404 for non-existent product', async () => {
      mockProductRepo.findById.mockResolvedValue(null);

      await expect(
        CartService.addItem(1, { productId: 999, quantity: 1 })
      ).rejects.toMatchObject({ statusCode: 404 });
    });

    it('should throw 400 when quantity exceeds stock', async () => {
      mockProductRepo.findById.mockResolvedValue({
        id: 10, name: 'Apple', is_active: true, price: 50, mrp: 60,
        stock: 2, track_inventory: true, has_variants: false,
      });

      await expect(
        CartService.addItem(1, { productId: 10, quantity: 5 })
      ).rejects.toMatchObject({ statusCode: 400 });
    });

    it('should update quantity when product already in cart', async () => {
      const product = {
        id: 10, name: 'Apple', is_active: true, price: 50, mrp: 60,
        stock: 100, track_inventory: true, has_variants: false,
      };
      mockProductRepo.findById.mockResolvedValue(product);
      mockCartModel.getOrCreateCart.mockResolvedValue(mockCart);
      mockCartModel.findItem.mockResolvedValue({ id: 5, quantity: 2 }); // already in cart
      mockCartModel.updateItem.mockResolvedValue(undefined);
      mockCartModel.getItems.mockResolvedValue([]);

      await CartService.addItem(1, { productId: 10, quantity: 3 });

      expect(mockCartModel.updateItem).toHaveBeenCalledWith(5, 5, 50, 60); // 2+3 = 5
    });

    it('should handle variant product correctly', async () => {
      const product = {
        id: 10, name: 'Milk', is_active: true, has_variants: true,
        track_inventory: true,
        variants: [
          { id: 1, name: '500ml', price: 25, mrp: 30, stock: 50, sku: 'MLK-500' },
          { id: 2, name: '1L', price: 45, mrp: 55, stock: 30, sku: 'MLK-1L' },
        ],
      };
      mockProductRepo.findById.mockResolvedValue(product);
      mockCartModel.getOrCreateCart.mockResolvedValue(mockCart);
      mockCartModel.findItem.mockResolvedValue(null);
      mockCartModel.addItem.mockResolvedValue(undefined);
      mockCartModel.getItems.mockResolvedValue([]);

      await CartService.addItem(1, { productId: 10, quantity: 1, variantId: 2 });

      expect(mockCartModel.addItem).toHaveBeenCalledWith(1, expect.objectContaining({
        productId: 10,
        variantId: 2,
        price: 45,
        mrp: 55,
      }));
    });

    it('should throw 404 for non-existent variant', async () => {
      const product = {
        id: 10, name: 'Milk', is_active: true, has_variants: true,
        variants: [{ id: 1, name: '500ml', price: 25, mrp: 30, stock: 50 }],
      };
      mockProductRepo.findById.mockResolvedValue(product);

      await expect(
        CartService.addItem(1, { productId: 10, quantity: 1, variantId: 999 })
      ).rejects.toMatchObject({ statusCode: 404 });
    });
  });

  // ─── updateItem ───────────────────────────────────────
  describe('updateItem', () => {
    it('should update quantity of an existing cart item', async () => {
      mockCartModel.getOrCreateCart.mockResolvedValue(mockCart);
      mockCartModel.findItemById.mockResolvedValue({ id: 5, cart_id: 1, product_id: 10 });
      mockProductRepo.findById.mockResolvedValue({
        id: 10, stock: 50, track_inventory: true,
      });
      mockCartModel.updateItem.mockResolvedValue(undefined);
      mockCartModel.getItems.mockResolvedValue([]);

      await CartService.updateItem(1, 5, 3);

      expect(mockCartModel.updateItem).toHaveBeenCalledWith(5, 3);
    });

    it('should remove item when quantity is 0', async () => {
      mockCartModel.getOrCreateCart.mockResolvedValue(mockCart);
      mockCartModel.findItemById.mockResolvedValue({ id: 5, cart_id: 1, product_id: 10 });
      mockCartModel.removeItem.mockResolvedValue(undefined);
      mockCartModel.getItems.mockResolvedValue([]);

      await CartService.updateItem(1, 5, 0);

      expect(mockCartModel.removeItem).toHaveBeenCalledWith(5);
    });

    it('should throw 404 for item not in user cart', async () => {
      mockCartModel.getOrCreateCart.mockResolvedValue(mockCart);
      mockCartModel.findItemById.mockResolvedValue({ id: 5, cart_id: 999 }); // different cart

      await expect(
        CartService.updateItem(1, 5, 3)
      ).rejects.toMatchObject({ statusCode: 404 });
    });

    it('should throw 400 when updating exceeds stock', async () => {
      mockCartModel.getOrCreateCart.mockResolvedValue(mockCart);
      mockCartModel.findItemById.mockResolvedValue({ id: 5, cart_id: 1, product_id: 10 });
      mockProductRepo.findById.mockResolvedValue({
        id: 10, stock: 3, track_inventory: true,
      });

      await expect(
        CartService.updateItem(1, 5, 10)
      ).rejects.toMatchObject({ statusCode: 400 });
    });
  });

  // ─── removeItem ───────────────────────────────────────
  describe('removeItem', () => {
    it('should remove an item from cart', async () => {
      mockCartModel.getOrCreateCart.mockResolvedValue(mockCart);
      mockCartModel.findItemById.mockResolvedValue({ id: 5, cart_id: 1 });
      mockCartModel.removeItem.mockResolvedValue(undefined);
      mockCartModel.getItems.mockResolvedValue([]);

      await CartService.removeItem(1, 5);

      expect(mockCartModel.removeItem).toHaveBeenCalledWith(5);
    });

    it('should throw 404 when item not found', async () => {
      mockCartModel.getOrCreateCart.mockResolvedValue(mockCart);
      mockCartModel.findItemById.mockResolvedValue(null);

      await expect(
        CartService.removeItem(1, 999)
      ).rejects.toMatchObject({ statusCode: 404 });
    });
  });

  // ─── clearCart ─────────────────────────────────────────
  describe('clearCart', () => {
    it('should clear all active items and coupon', async () => {
      mockCartModel.getOrCreateCart.mockResolvedValue(mockCart);
      mockCartModel.clearActiveItems.mockResolvedValue(undefined);
      mockCartModel.clearCoupon.mockResolvedValue(undefined);

      const result = await CartService.clearCart(1);

      expect(result.message).toBe('Cart cleared');
      expect(mockCartModel.clearActiveItems).toHaveBeenCalledWith(1);
      expect(mockCartModel.clearCoupon).toHaveBeenCalledWith(1);
    });
  });

  // ─── Save for later ───────────────────────────────────
  describe('saveForLater', () => {
    it('should mark an item as saved for later', async () => {
      mockCartModel.getOrCreateCart.mockResolvedValue(mockCart);
      mockCartModel.findItemById.mockResolvedValue({ id: 5, cart_id: 1 });
      mockCartModel.setSavedForLater.mockResolvedValue(undefined);
      mockCartModel.getItems.mockResolvedValue([]);

      await CartService.saveForLater(1, 5);

      expect(mockCartModel.setSavedForLater).toHaveBeenCalledWith(5, true);
    });
  });

  // ─── getItemCount ─────────────────────────────────────
  describe('getItemCount', () => {
    it('should return item count from model', async () => {
      mockCartModel.getItemCount.mockResolvedValue(5);

      const count = await CartService.getItemCount(1);
      expect(count).toBe(5);
    });
  });
});

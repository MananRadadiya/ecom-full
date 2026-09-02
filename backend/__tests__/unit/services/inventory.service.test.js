/**
 * Unit tests for InventoryService
 *
 * Covers: stockIn, stockOut, damage, adjustment (including the zero-quantity guard),
 * deductForOrder (atomicity across multiple products), restockForOrder,
 * and the FEFO batch-consumption logic.
 *
 * All DB interactions are mocked via the inventoryModel mock.
 */

process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test_access_secret_1234567890';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_1234567890';
process.env.DB_USER = 'test';
process.env.DB_NAME = 'test_db';
process.env.COOKIE_SECURE = 'false';

jest.mock('../../../src/common/config/db.config', () => ({
  query: jest.fn(),
  getConnection: jest.fn(),
  testConnection: jest.fn(),
}));

// ── Mock inventoryModel ──────────────────────────────────────────────────
const mockInventoryModel = {
  getCurrentStock: jest.fn(),
  updateStock:     jest.fn(),
  createBatch:     jest.fn(),
  consumeBatches:  jest.fn(),
  createLog:       jest.fn(),
  getLogs:         jest.fn(),
};
jest.mock('../../../src/modules/inventory/models/inventory.model', () => mockInventoryModel);

const inventoryService = require('../../../src/modules/inventory/services/inventory.service');

// ─── Test helpers ───────────────────────────────────────────────────────────

/** Returns a minimal mock connection for transactional tests. */
function mockConn() {
  return {
    query: jest.fn().mockResolvedValue([[{ stock: 50 }]]),
    beginTransaction: jest.fn().mockResolvedValue(undefined),
    commit: jest.fn().mockResolvedValue(undefined),
    rollback: jest.fn().mockResolvedValue(undefined),
    release: jest.fn(),
  };
}

// ───────────────────────────────────────────────────────────────────────────

describe('InventoryService', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  // ─── stockIn ──────────────────────────────────────────────────────────────

  describe('stockIn', () => {
    it('should add positive delta and log a stockIn movement', async () => {
      mockInventoryModel.getCurrentStock.mockResolvedValue(10);
      mockInventoryModel.updateStock.mockResolvedValue(20);
      mockInventoryModel.consumeBatches.mockResolvedValue(undefined);
      mockInventoryModel.createLog.mockResolvedValue(undefined);

      const result = await inventoryService.stockIn({
        productId: 1, variantId: null, quantity: 10,
        reason: 'Received from supplier', createdBy: 5,
      });

      expect(mockInventoryModel.updateStock).toHaveBeenCalledWith(1, null, 10, null);
      expect(mockInventoryModel.createLog).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'stockIn', quantity: 10, previousStock: 10, newStock: 20 }),
        null
      );
      expect(result).toEqual({ previousStock: 10, newStock: 20 });
    });

    it('should create a batch record when batchNumber/expiryDate provided', async () => {
      mockInventoryModel.getCurrentStock.mockResolvedValue(0);
      mockInventoryModel.updateStock.mockResolvedValue(50);
      mockInventoryModel.createBatch.mockResolvedValue(undefined);
      mockInventoryModel.createLog.mockResolvedValue(undefined);

      await inventoryService.stockIn({
        productId: 1, variantId: null, quantity: 50,
        batchNumber: 'BATCH-001', expiryDate: '2027-01-01',
        reason: 'New batch', createdBy: 1,
      });

      expect(mockInventoryModel.createBatch).toHaveBeenCalledWith(
        expect.objectContaining({ batchNumber: 'BATCH-001', expiryDate: '2027-01-01', receivedQuantity: 50 }),
        null
      );
    });
  });

  // ─── stockOut ─────────────────────────────────────────────────────────────

  describe('stockOut', () => {
    it('should apply negative delta and consume FEFO batches', async () => {
      mockInventoryModel.getCurrentStock.mockResolvedValue(30);
      mockInventoryModel.updateStock.mockResolvedValue(25);
      mockInventoryModel.consumeBatches.mockResolvedValue(undefined);
      mockInventoryModel.createLog.mockResolvedValue(undefined);

      await inventoryService.stockOut({ productId: 1, variantId: null, quantity: 5, reason: 'Damaged', createdBy: 1 });

      expect(mockInventoryModel.updateStock).toHaveBeenCalledWith(1, null, -5, null);
      expect(mockInventoryModel.consumeBatches).toHaveBeenCalledWith(1, null, 5, null);
    });

    it('should throw when stock is insufficient (updateStock returns null)', async () => {
      mockInventoryModel.getCurrentStock.mockResolvedValue(3);
      mockInventoryModel.updateStock.mockResolvedValue(null); // insufficient

      await expect(
        inventoryService.stockOut({ productId: 1, quantity: 10, reason: 'test', createdBy: 1 })
      ).rejects.toMatchObject({ statusCode: 400 });
    });
  });

  // ─── damage ───────────────────────────────────────────────────────────────

  describe('damage', () => {
    it('should record damage as a negative stockOut movement', async () => {
      mockInventoryModel.getCurrentStock.mockResolvedValue(20);
      mockInventoryModel.updateStock.mockResolvedValue(17);
      mockInventoryModel.consumeBatches.mockResolvedValue(undefined);
      mockInventoryModel.createLog.mockResolvedValue(undefined);

      await inventoryService.damage({ productId: 2, quantity: 3, reason: 'Broken', createdBy: 1 });

      expect(mockInventoryModel.createLog).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'damage', quantity: 3 }),
        null
      );
    });
  });

  // ─── adjustment ───────────────────────────────────────────────────────────

  describe('adjustment', () => {
    it('should accept a positive delta', async () => {
      mockInventoryModel.getCurrentStock.mockResolvedValue(10);
      mockInventoryModel.updateStock.mockResolvedValue(15);
      mockInventoryModel.createLog.mockResolvedValue(undefined);

      const result = await inventoryService.adjustment({
        productId: 1, delta: 5, reason: 'Reconciliation', createdBy: 1,
      });

      expect(result.newStock).toBe(15);
    });

    it('should accept a negative delta (stock correction)', async () => {
      mockInventoryModel.getCurrentStock.mockResolvedValue(10);
      mockInventoryModel.updateStock.mockResolvedValue(7);
      mockInventoryModel.consumeBatches.mockResolvedValue(undefined);
      mockInventoryModel.createLog.mockResolvedValue(undefined);

      const result = await inventoryService.adjustment({
        productId: 1, delta: -3, reason: 'Shrinkage', createdBy: 1,
      });

      expect(result.newStock).toBe(7);
    });

    it('should throw 400 if reason is missing', async () => {
      await expect(
        inventoryService.adjustment({ productId: 1, delta: 5, reason: '', createdBy: 1 })
      ).rejects.toMatchObject({ statusCode: 400 });
    });
  });

  // ─── recordMovement guards ─────────────────────────────────────────────

  describe('recordMovement input guards', () => {
    it('should throw 400 for zero delta', async () => {
      await expect(
        inventoryService.stockIn({ productId: 1, quantity: 0, reason: 'test', createdBy: 1 })
      ).rejects.toMatchObject({ statusCode: 400 });
    });

    it('should throw 404 when product not found (getCurrentStock returns null)', async () => {
      mockInventoryModel.getCurrentStock.mockResolvedValue(null);

      await expect(
        inventoryService.stockIn({ productId: 999, quantity: 10, reason: 'test', createdBy: 1 })
      ).rejects.toMatchObject({ statusCode: 404 });
    });
  });

  // ─── deductForOrder ───────────────────────────────────────────────────────

  describe('deductForOrder', () => {
    it('should deduct stock for each order item in sequence', async () => {
      mockInventoryModel.getCurrentStock.mockResolvedValue(50);
      mockInventoryModel.updateStock.mockResolvedValue(48);
      mockInventoryModel.consumeBatches.mockResolvedValue(undefined);
      mockInventoryModel.createLog.mockResolvedValue(undefined);

      const conn = mockConn();
      const order = {
        orderId: 'GH-001',
        items: [
          { product_id: 1, variant_id: null, quantity: 1 },
          { product_id: 2, variant_id: null, quantity: 1 },
        ],
      };

      await inventoryService.deductForOrder(order, null, conn);

      // Should have called updateStock twice (once per item)
      expect(mockInventoryModel.updateStock).toHaveBeenCalledTimes(2);
    });

    it('should throw 400 if any product has insufficient stock', async () => {
      mockInventoryModel.getCurrentStock.mockResolvedValue(0);
      mockInventoryModel.updateStock.mockResolvedValue(null); // insufficient

      const conn = mockConn();
      const order = {
        orderId: 'GH-002',
        items: [{ product_id: 1, variant_id: null, quantity: 5 }],
      };

      await expect(
        inventoryService.deductForOrder(order, null, conn)
      ).rejects.toMatchObject({ statusCode: 400 });
    });
  });

  // ─── restockForOrder ─────────────────────────────────────────────────────

  describe('restockForOrder', () => {
    it('should restock each item when order is cancelled', async () => {
      mockInventoryModel.getCurrentStock.mockResolvedValue(5);
      mockInventoryModel.updateStock.mockResolvedValue(8);
      mockInventoryModel.createLog.mockResolvedValue(undefined);

      const order = {
        orderId: 'GH-001',
        items: [{ product_id: 1, variant_id: null, quantity: 3 }],
      };

      await inventoryService.restockForOrder(order, 'Order cancelled', null);

      expect(mockInventoryModel.updateStock).toHaveBeenCalledWith(1, null, 3, null);
    });
  });
});

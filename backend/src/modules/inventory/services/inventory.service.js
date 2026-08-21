/**
 * Inventory Service (MySQL)
 *
 * Centralized inventory operations. ALL stock mutations should go through here so
 * every change is atomic and audit-logged.
 */
const inventoryModel = require('../models/inventory.model');
const ApiError = require('../../../common/utils/ApiError');
const { resolvePagination, buildPaginationMeta } = require('../../../common/utils/pagination');
const { INVENTORY_TYPES } = require('../../../common/constants');

class InventoryService {
  /**
   * Core mutation. `delta` signed. Writes the atomic stock change + an audit log,
   * and (for additions with batch info) creates a Batch, (for removals) consumes FEFO.
   */
  async recordMovement({
    productId, variantId = null, type, delta, reason = null,
    batchNumber = null, expiryDate = null, reference = null, createdBy = null,
  }, conn = null) {
    if (!delta || !Number.isFinite(delta) || delta === 0) {
      throw ApiError.badRequest('Quantity must be a non-zero number');
    }

    const previousStock = await inventoryModel.getCurrentStock(productId, variantId, conn);
    if (previousStock === null) {
      throw ApiError.notFound('Product or variant not found');
    }

    const newStock = await inventoryModel.updateStock(productId, variantId, delta, conn);
    if (newStock === null) {
      throw ApiError.badRequest('Insufficient stock for this operation');
    }

    // Batch handling
    if (delta > 0 && (batchNumber || expiryDate)) {
      await inventoryModel.createBatch({
        productId,
        variantId: variantId || null,
        batchNumber: batchNumber || `AUTO-${Date.now()}`,
        receivedQuantity: delta,
        availableQuantity: delta,
        expiryDate: expiryDate || null,
        reference,
        createdBy,
      }, conn);
    } else if (delta < 0) {
      await inventoryModel.consumeBatches(productId, variantId, Math.abs(delta), conn);
    }

    await inventoryModel.createLog({
      productId,
      variantId: variantId || null,
      type,
      quantity: Math.abs(delta),
      previousStock,
      newStock,
      reason,
      batchNumber,
      expiryDate,
      reference,
      createdBy,
    }, conn);

    return { previousStock, newStock };
  }

  // ─── Admin operations ────────────────────────────
  async stockIn({ productId, variantId, quantity, reason, batchNumber, expiryDate, reference, createdBy }) {
    return this.recordMovement({
      productId, variantId, type: INVENTORY_TYPES.STOCK_IN, delta: Math.abs(quantity),
      reason: reason || 'Stock in', batchNumber, expiryDate, reference, createdBy,
    });
  }

  async purchase({ productId, variantId, quantity, reason, batchNumber, expiryDate, reference, createdBy }) {
    return this.recordMovement({
      productId, variantId, type: INVENTORY_TYPES.PURCHASE, delta: Math.abs(quantity),
      reason: reason || 'Purchase entry', batchNumber, expiryDate, reference, createdBy,
    });
  }

  async stockOut({ productId, variantId, quantity, reason, reference, createdBy }) {
    return this.recordMovement({
      productId, variantId, type: INVENTORY_TYPES.STOCK_OUT, delta: -Math.abs(quantity),
      reason: reason || 'Stock out', reference, createdBy,
    });
  }

  async damage({ productId, variantId, quantity, reason, reference, createdBy }) {
    return this.recordMovement({
      productId, variantId, type: INVENTORY_TYPES.DAMAGE, delta: -Math.abs(quantity),
      reason: reason || 'Damaged goods', reference, createdBy,
    });
  }

  async adjustment({ productId, variantId, delta, reason, createdBy }) {
    if (!reason) throw ApiError.badRequest('A reason is required for stock adjustments');
    return this.recordMovement({
      productId, variantId, type: INVENTORY_TYPES.ADJUSTMENT, delta,
      reason, createdBy,
    });
  }

  // ─── System flows (called by order service) ──────
  async deductForOrder(order, createdBy = null, conn = null) {
    for (const item of order.items) {
      await this.recordMovement({
        productId: item.product_id || item.product,
        variantId: item.variant_id || item.variantId || null,
        type: INVENTORY_TYPES.STOCK_OUT,
        delta: -Math.abs(item.quantity),
        reason: 'Order placed',
        reference: order.order_id || order.orderId,
        createdBy,
      }, conn);
    }
  }

  async restockForOrder(order, reason = 'Order cancelled', createdBy = null) {
    for (const item of order.items) {
      await this.recordMovement({
        productId: item.product_id || item.product,
        variantId: item.variant_id || item.variantId || null,
        type: INVENTORY_TYPES.STOCK_IN,
        delta: Math.abs(item.quantity),
        reason,
        reference: order.order_id || order.orderId,
        createdBy,
      });
    }
  }

  // ─── Inventory log (filterable, paginated) ───────
  async getLogs(query = {}) {
    const { page, limit } = resolvePagination(query);
    const { rows, total } = await inventoryModel.getLogs({
      page, limit,
      type: query.type,
      product: query.product,
      from: query.from,
      to: query.to,
    });

    // Shape for frontend compatibility
    const shaped = rows.map(r => ({
      _id: r._id,
      product: r.product_name ? { _id: r.product_id, name: r.variant_name ? `${r.product_name} - ${r.variant_name}` : r.product_name, thumbnail: r.product_thumbnail } : null,
      type: r.type,
      quantity: r.quantity,
      previousStock: r.previousStock,
      newStock: r.newStock,
      reason: r.reason,
      batchNumber: r.batchNumber,
      expiryDate: r.expiryDate,
      reference: r.reference,
      createdBy: r.created_by_name ? { name: r.created_by_name } : null,
      createdAt: r.createdAt,
    }));

    return { logs: shaped, meta: buildPaginationMeta(total, page, limit) };
  }

  // ─── Batch tracking ──────────────────────────────
  async getBatches() {
    const rows = await inventoryModel.getAllBatches();
    return rows.map(r => ({
      _id: r._id,
      product: r.product_name ? { _id: r.product_id, name: r.variant_name ? `${r.product_name} - ${r.variant_name}` : r.product_name } : null,
      batchNumber: r.batchNumber,
      warehouse: null,
      initialQuantity: r.initialQuantity,
      availableQuantity: r.availableQuantity,
      expiryDate: r.expiryDate,
      createdAt: r.createdAt,
    }));
  }

  // ─── Expiring inventory ──────────────────────────
  async getExpiring({ days = 30, limit = 100 } = {}) {
    const rows = await inventoryModel.getExpiring(Number(days), Number(limit));
    return rows.map(r => ({
      _id: r._id,
      product: r.product_name ? { _id: r.product_id, name: r.variant_name ? `${r.product_name} - ${r.variant_name}` : r.product_name } : null,
      batchNumber: r.batchNumber,
      availableQuantity: r.availableQuantity,
      expiryDate: r.expiryDate,
    }));
  }
}

module.exports = new InventoryService();

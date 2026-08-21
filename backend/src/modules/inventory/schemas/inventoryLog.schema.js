const mongoose = require('mongoose');
const { INVENTORY_TYPES } = require('../../../common/constants');

/**
 * Immutable audit record of every stock movement.
 * One row per mutation. quantity is always a POSITIVE magnitude;
 * direction is implied by `type` and confirmed by previousStock/newStock.
 */
const inventoryLogSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
    index: true,
  },
  variantId: {
    type: mongoose.Schema.Types.ObjectId,
    default: null,
  },
  type: {
    type: String,
    enum: Object.values(INVENTORY_TYPES),
    required: true,
    index: true,
  },
  quantity: {
    type: Number,
    required: true,
    min: 1,
  },
  previousStock: { type: Number, required: true },
  newStock: { type: Number, required: true },

  reason: { type: String, maxlength: 300 },
  batchNumber: { type: String, default: null },
  expiryDate: { type: Date, default: null },

  // Free-form reference to the source of the movement (e.g. order id "GH...").
  reference: { type: String, default: null },

  // Actor. Null for system/customer-driven flows (order placement/cancellation).
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
}, {
  timestamps: true,
});

inventoryLogSchema.index({ product: 1, createdAt: -1 });
inventoryLogSchema.index({ type: 1, createdAt: -1 });
inventoryLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model('InventoryLog', inventoryLogSchema);



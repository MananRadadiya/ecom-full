const mongoose = require('mongoose');

/**
 * Batch-level stock record. Real per-batch tracking so multiple batches
 * with different expiry dates can coexist for one product/variant.
 * Product.stock remains the aggregate source of truth for availability;
 * batches add traceability + expiry. Consumption is FEFO (first-expiry-first-out).
 */
const batchSchema = new mongoose.Schema({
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
  batchNumber: {
    type: String,
    required: true,
    trim: true,
  },
  receivedQuantity: {
    type: Number,
    required: true,
    min: 0,
  },
  availableQuantity: {
    type: Number,
    required: true,
    min: 0,
  },
  expiryDate: {
    type: Date,
    default: null,
    index: true,
  },
  reference: { type: String, default: null },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
}, {
  timestamps: true,
});

// FEFO consumption order + expiring-soon queries.
batchSchema.index({ product: 1, availableQuantity: 1, expiryDate: 1 });
batchSchema.index({ expiryDate: 1, availableQuantity: 1 });

module.exports = mongoose.model('Batch', batchSchema);



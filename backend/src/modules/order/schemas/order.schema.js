const mongoose = require('mongoose');
const { ORDER_STATUS, PAYMENT_STATUS, PAYMENT_METHODS } = require('../../../common/constants');

const orderItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  variantId: { type: mongoose.Schema.Types.ObjectId, default: null },
  name: { type: String, required: true },
  image: { type: String },
  variantName: { type: String },
  sku: { type: String },
  quantity: { type: Number, required: true, min: 1 },
  price: { type: Number, required: true }, // actual paid price
  mrp: { type: Number, required: true },
}, { _id: true });

const timelineSchema = new mongoose.Schema({
  status: { type: String, required: true },
  message: { type: String },
  timestamp: { type: Date, default: Date.now },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { _id: false });

// Snapshot of the automatic offer applied at order time, so the order stays
// historically understandable even after the offer expires or is edited.
const appliedOfferSchema = new mongoose.Schema({
  offer: { type: mongoose.Schema.Types.ObjectId, ref: 'Offer' },
  type: { type: String },
  title: { type: String },
  discountType: { type: String },
  discountValue: { type: Number },
}, { _id: false });

const orderSchema = new mongoose.Schema({
  orderId: {
    type: String,
    unique: true,
    required: true,
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  items: [orderItemSchema],

  // Pricing
  subtotal: { type: Number, required: true },
  mrpTotal: { type: Number, required: true },
  discount: { type: Number, default: 0 }, // MRP → price savings
  offerDiscount: { type: Number, default: 0 },
  appliedOffer: { type: appliedOfferSchema, default: null },
  deliveryCharge: { type: Number, default: 0 },
  total: { type: Number, required: true },

  // Coupon
  couponCode: { type: String, default: null },
  couponDiscount: { type: Number, default: 0 },

  // Delivery address (snapshot at order time)
  deliveryAddress: {
    name: { type: String, required: true },
    mobile: { type: String, required: true },
    addressLine1: { type: String, required: true },
    addressLine2: { type: String },
    city: { type: String, required: true },
    state: { type: String, required: true },
    pincode: { type: String, required: true },
    landmark: { type: String },
  },

  // Delivery slot (snapshot at order time)
  deliverySlot: {
    label: { type: String },
    startTime: { type: String },
    endTime: { type: String },
  },

  // Status
  status: {
    type: String,
    enum: Object.values(ORDER_STATUS),
    default: ORDER_STATUS.PENDING,
  },

  // Timeline / history
  timeline: [timelineSchema],

  // Payment
  paymentMethod: {
    type: String,
    enum: Object.values(PAYMENT_METHODS),
    required: true,
  },
  paymentStatus: {
    type: String,
    enum: Object.values(PAYMENT_STATUS),
    default: PAYMENT_STATUS.PENDING,
  },
  razorpayOrderId: { type: String, default: null },
  razorpayPaymentId: { type: String, default: null },
  razorpaySignature: { type: String, default: null },
  paidAt: { type: Date, default: null },

  // Delivery
  expectedDeliveryDate: { type: Date },
  deliveredAt: { type: Date, default: null },
  deliveryAgent: { type: String, default: null },
  trackingNumber: { type: String, default: null },

  // Cancellation / Return
  cancellationReason: { type: String },
  cancelledBy: { type: String, enum: ['customer', 'admin'] },
  cancelledAt: { type: Date },
  refundAmount: { type: Number, default: 0 },
  refundReason: { type: String },
  returnRequestedAt: { type: Date },
  returnReason: { type: String },

  // Notes
  customerNote: { type: String, maxlength: 500 },
  adminNote: { type: String, maxlength: 1000 },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Indexes

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ paymentStatus: 1 });
orderSchema.index({ 'deliveryAddress.pincode': 1 });

// Virtual: item count
orderSchema.virtual('itemCount').get(function () {
  return this.items.reduce((sum, item) => sum + item.quantity, 0);
});

module.exports = mongoose.model('Order', orderSchema);



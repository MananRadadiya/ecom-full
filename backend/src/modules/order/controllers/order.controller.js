const asyncHandler = require('../../../common/middleware/asyncHandler');
const orderService = require('../services/order.service');
const ApiResponse = require('../../../common/utils/ApiResponse');
const { generatePackingSlip } = require('../utils/packingSlip.util');

const ApiError = require('../../../common/utils/ApiError');

// Customer: place order
const createOrder = asyncHandler(async (req, res) => {
  if (req.user.status === 'pending') {
    throw ApiError.forbidden('Your account is pending verification. Please verify your email to checkout.');
  }
  const order = await orderService.createOrder(req.user._id, req.body);
  ApiResponse.created(order, 'Order placed successfully').send(res);
});

// Customer: get my orders
const getMyOrders = asyncHandler(async (req, res) => {
  const { orders, meta } = await orderService.getUserOrders(req.user._id, req.query);
  ApiResponse.ok(orders, 'Orders retrieved', meta).send(res);
});

// Customer: get single order
const getMyOrder = asyncHandler(async (req, res) => {
  const order = await orderService.getOrderByOrderId(req.params.orderId, req.user._id);
  ApiResponse.ok(order).send(res);
});

// Customer: cancel order
const cancelOrder = asyncHandler(async (req, res) => {
  const order = await orderService.cancelOrder(req.params.id, req.user._id, req.body.reason);
  ApiResponse.ok(order, 'Order cancelled').send(res);
});

// Payment: create Razorpay order
const createPaymentOrder = asyncHandler(async (req, res) => {
  const result = await orderService.createRazorpayOrder(req.params.id, req.user._id);
  ApiResponse.ok(result, 'Payment order created').send(res);
});

// Payment: verify Razorpay payment
const verifyPayment = asyncHandler(async (req, res) => {
  const order = await orderService.verifyPayment(req.body, req.user._id);
  ApiResponse.ok(order, 'Payment verified').send(res);
});

// Payment: Razorpay Webhook
const crypto = require('crypto');
const env = require('../../../common/config/env.config');
const orderModel = require('../models/order.model');

const razorpayWebhook = asyncHandler(async (req, res) => {
  const secret = env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) {
    return res.status(500).json({ status: 'error', message: 'Webhook secret is not configured' });
  }
  
  // Verify signature
  const signature = req.headers['x-razorpay-signature'];
  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(req.rawBody || JSON.stringify(req.body))
    .digest('hex');

  if (signature !== expectedSignature) {
    return res.status(400).json({ status: 'error', message: 'Invalid signature' });
  }

  const event = req.body;
  if (event.event === 'payment.captured' || event.event === 'payment.authorized') {
    const payment = event.payload.payment.entity;
    const razorpayOrderId = payment.order_id;
    const razorpayPaymentId = payment.id;
    
    // Find order by razorpayOrderId
    // orderModel doesn't have findByRazorpayOrderId out of the box, we may need to query it.
    // Or we can rely on notes.order_id if we pass it, but let's query the DB.
    const order = await orderService.getOrderByRazorpayOrderId(razorpayOrderId);
    if (order && order.paymentStatus !== 'paid') {
      await orderService.updateStatus(order.id, 'processing', null, 'Payment captured via Webhook');
      await orderModel.update(order.id, { 
        payment_status: 'paid',
        razorpay_payment_id: razorpayPaymentId
      });
    }
  }

  res.status(200).json({ status: 'ok' });
});

// Admin: all orders
const getAllOrders = asyncHandler(async (req, res) => {
  const { orders, meta } = await orderService.getAllOrders(req.query);
  ApiResponse.ok(orders, 'Orders retrieved', meta).send(res);
});

// Admin: export orders to CSV
const exportOrders = asyncHandler(async (req, res) => {
  // Get all orders without pagination
  const { orders } = await orderService.getAllOrders({ ...req.query, limit: 10000 });
  
  const headers = ['Order ID', 'Date', 'Customer', 'Email', 'Status', 'Payment', 'Total', 'Tax'];
  const rows = orders.map(o => [
    o.orderId,
    new Date(o.createdAt).toISOString(),
    o.user?.name || 'Guest',
    o.user?.email || 'N/A',
    o.status,
    o.paymentStatus,
    o.totalAmount,
    o.taxAmount
  ]);
  
  const csvContent = [
    headers.join(','),
    ...rows.map(r => r.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
  ].join('\n');
  
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="orders_export.csv"');
  res.send(csvContent);
});

// Admin: get single order by ID
const getOrderById = asyncHandler(async (req, res) => {
  const order = await orderService.getOrderById(req.params.id);
  ApiResponse.ok(order).send(res);
});

// Admin: update order status
const updateOrderStatus = asyncHandler(async (req, res) => {
  const order = await orderService.updateStatus(req.params.id, req.body.status, req.user._id, req.body.message);
  ApiResponse.ok(order, 'Order status updated').send(res);
});

// Admin: revert order status
const revertOrderStatus = asyncHandler(async (req, res) => {
  const order = await orderService.revertStatus(req.params.id, req.body.status, req.user._id, req.body.message);
  ApiResponse.ok(order, 'Order status reverted').send(res);
});

// Admin: cancel order
const adminCancelOrder = asyncHandler(async (req, res) => {
  const order = await orderService.cancelOrder(req.params.id, null, req.body.reason, true);
  ApiResponse.ok(order, 'Order cancelled').send(res);
});

// Admin: assign delivery agent
const assignDeliveryAgent = asyncHandler(async (req, res) => {
  const order = await orderService.assignDeliveryAgent(req.params.id, req.body.deliveryAgent);
  ApiResponse.ok(order, 'Delivery agent assigned').send(res);
});

// Admin: stats
const getOrderStats = asyncHandler(async (req, res) => {
  const { from, to } = req.query;
  const stats = await orderService.getStats({ from, to });
  ApiResponse.ok(stats).send(res);
});

// Admin: pipeline (count by status)
const getOrderPipeline = asyncHandler(async (req, res) => {
  const pipeline = await orderService.getPipeline();
  ApiResponse.ok(pipeline).send(res);
});

// Admin: download packing slip PDF
const getPackingSlip = asyncHandler(async (req, res) => {
  const order = await orderService.getOrderById(req.params.id);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="packing-slip-${order.orderId}.pdf"`);
  generatePackingSlip(order, res);
});

module.exports = {
  createOrder, getMyOrders, getMyOrder, cancelOrder,
  createPaymentOrder, verifyPayment, razorpayWebhook,
  getAllOrders, exportOrders, getOrderById, updateOrderStatus, revertOrderStatus, assignDeliveryAgent, adminCancelOrder, getOrderStats,
  getOrderPipeline,
  getPackingSlip,
};
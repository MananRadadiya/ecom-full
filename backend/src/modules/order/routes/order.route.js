const express = require('express');
const router = express.Router();
const c = require('../controllers/order.controller');
const authenticate = require('../../../common/middleware/authenticate');
const authorize = require('../../../common/middleware/authorize');
const { ROLES } = require('../../../common/constants');
const validate = require('../../../common/middleware/validate');
const { createOrderSchema } = require('../validators/order.validator');

const auth = [authenticate];
const admin = [authenticate, authorize(ROLES.ADMIN)];

// Customer order routes
router.post('/', ...auth, validate(createOrderSchema), c.createOrder);
router.get('/my', ...auth, c.getMyOrders);
router.get('/my/:orderId', ...auth, c.getMyOrder);
router.patch('/:id/cancel', ...auth, c.cancelOrder);

// Payment routes
router.post('/:id/payment', ...auth, c.createPaymentOrder);
router.post('/payment/verify', ...auth, c.verifyPayment);
router.post('/webhook/razorpay', c.razorpayWebhook);

// Admin routes
router.get('/export', ...admin, c.exportOrders);
router.get('/', ...admin, c.getAllOrders);
router.get('/pipeline', ...admin, c.getOrderPipeline);
router.get('/stats', ...admin, c.getOrderStats);
router.get('/:id', ...admin, c.getOrderById);
router.get('/:id/packing-slip', ...admin, c.getPackingSlip);
router.patch('/:id/status', ...admin, c.updateOrderStatus);
router.patch('/:id/revert-status', ...admin, c.revertOrderStatus);
router.patch('/:id/delivery-agent', ...admin, c.assignDeliveryAgent);
router.patch('/:id/admin-cancel', ...admin, c.adminCancelOrder);

module.exports = router;
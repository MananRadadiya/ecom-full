const express = require('express');
const router = express.Router();
const c = require('../controllers/order.controller');
const authenticate = require('../../../common/middleware/authenticate');
const authorizePermission = require('../../../common/middleware/authorizePermission');
const validate = require('../../../common/middleware/validate');
const { createOrderSchema } = require('../validators/order.validator');

const auth = [authenticate];
const canRead = [authenticate, authorizePermission('orders', 'read')];
const canUpdate = [authenticate, authorizePermission('orders', 'update')];

// Customer order routes
router.post('/', ...auth, validate(createOrderSchema), c.createOrder);
router.get('/my', ...auth, c.getMyOrders);
router.get('/my/:orderId', ...auth, c.getMyOrder);
router.patch('/:id/cancel', ...auth, c.cancelOrder);

// Payment routes
router.post('/:id/payment', ...auth, c.createPaymentOrder);
router.post('/payment/verify', ...auth, c.verifyPayment);
router.post('/webhook/razorpay', c.razorpayWebhook);

// Admin routes with granular RBAC permissions
router.get('/export', ...canRead, c.exportOrders);
router.get('/', ...canRead, c.getAllOrders);
router.get('/pipeline', ...canRead, c.getOrderPipeline);
router.get('/stats', ...canRead, c.getOrderStats);
router.post('/ai-summary', ...canRead, c.getAiSummary);
router.get('/:id', ...canRead, c.getOrderById);
router.get('/:id/packing-slip', ...canRead, c.getPackingSlip);

router.patch('/:id/status', ...canUpdate, c.updateOrderStatus);
router.patch('/:id/revert-status', ...canUpdate, c.revertOrderStatus);
router.patch('/:id/delivery-agent', ...canUpdate, c.assignDeliveryAgent);
router.patch('/:id/admin-cancel', ...canUpdate, c.adminCancelOrder);

module.exports = router;
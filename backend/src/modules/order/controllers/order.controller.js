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

// Payment: switch unpaid online order to COD
const switchToCOD = asyncHandler(async (req, res) => {
  const order = await orderService.switchPaymentToCOD(req.params.id, req.user._id);
  ApiResponse.ok(order, 'Payment method switched to Cash on Delivery').send(res);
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

  const sigBuffer = Buffer.from(signature || '', 'hex');
  const expectedSigBuffer = Buffer.from(expectedSignature, 'hex');

  if (sigBuffer.length !== expectedSigBuffer.length || !crypto.timingSafeEqual(sigBuffer, expectedSigBuffer)) {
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
      await orderService.updateStatus(order.id, 'confirmed', null, 'Payment captured via Webhook');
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

// Admin: AI Summary
const { GoogleGenerativeAI } = require('@google/generative-ai');
const getAiSummary = asyncHandler(async (req, res) => {
  const { prompt, history, dashboardData, dateContext, pageName, pageLabel } = req.body;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return ApiResponse.ok({ summary: 'API Key is missing. Please add GEMINI_API_KEY to your .env file.' }).send(res);
  }
  try {
    const dc = dateContext || dashboardData?.dateContext || null;
    const dateInfo = dc
      ? `Dashboard filter: "${dc.label}" (${dc.from} to ${dc.to}).`
      : 'No date filter applied.';

    const pageInfo = pageLabel
      ? `Active Admin View: "${pageLabel}"`
      : 'Admin Dashboard';

    const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

    // Format conversation history for context
    let formattedHistory = '';
    if (Array.isArray(history) && history.length > 0) {
      formattedHistory = '\nPREVIOUS CONVERSATION CONTEXT:\n' + history.map(h => `${h.role === 'user' ? 'Admin' : 'AI Advisor'}: ${h.content}`).join('\n') + '\n';
    }

    const fullPrompt = `You are a world-class AI strategic advisor and general intelligence for "GroceryHub" (an Indian online grocery & supermarket platform).

CONTEXT:
${pageInfo} | ${dateInfo} | Today: ${today}
${formattedHistory}

CORE INSTRUCTIONS:
1. YOU ARE AS CAPABLE AND VERSATILE AS CHATGPT / GEMINI PRO:
   - Answer ANY question or topic the user asks (e-commerce strategy, creative marketing campaigns, copywriting, festival specials, product analysis, customer psychology, tech, world knowledge, or general questions).
   - NEVER repeat the same offers, advice, or suggestions if asked for "another offer", "give me more ideas", or similar requests. Be continuously creative, novel, and diverse.
   - Tailor your responses dynamically to the user's specific query without rigid boilerplate.

2. GROCERY & FESTIVAL EXPERTISE:
   - You have encyclopedic knowledge of Indian festivals (Ganesh Chaturthi, Diwali, Navratri, Durga Puja, Eid, Christmas, Holi, Pongal, Raksha Bandhan, Onam, Makar Sankranti, etc.), seasonal produce (Alphonso mangoes, winter veggies, monsoon teas, summer drinks), fasting items, pooja essentials, and grocery basket economics.

3. ONE-CLICK ACTION BLOCKS (VERY IMPORTANT):
   - Choose the RIGHT action block based on user request and the active page:

   A) FOR PROMO CODES / DISCOUNT COUPONS / VOUCHERS (or when active view is "Coupons"):
   Use \`\`\`action-create-coupon:
\`\`\`action-create-coupon
{
  "code": "COUPONCODE",
  "type": "percentage|flat|freeDelivery",
  "value": 20,
  "minOrderAmount": 399,
  "maxDiscount": 150,
  "maxUsageCount": 500,
  "perUserLimit": 1,
  "startsAt": "YYYY-MM-DDTHH:mm",
  "expiresAt": "YYYY-MM-DDTHH:mm",
  "description": "Short explanation of coupon",
  "isFirstOrderOnly": false
}
\`\`\`

   B) FOR OFFERS / CAMPAIGNS / FLASH SALES / FESTIVALS / BOGO (or when active view is "Offers"):
   Use \`\`\`action-create-offer:
\`\`\`action-create-offer
{
  "type": "flashSale|festival|bogo|combo|bundle|categoryDiscount|brandDiscount",
  "title": "Offer Title",
  "description": "Catchy customer-facing description",
  "image": "https://image.pollinations.ai/prompt/<URL_ENCODED_DETAILED_IMAGE_PROMPT>?width=1200&height=400&nologo=true",
  "discountType": "percentage|flat",
  "discountValue": 20,
  "maxDiscount": 500,
  "minPurchase": 299,
  "startDate": "YYYY-MM-DDTHH:mm",
  "endDate": "YYYY-MM-DDTHH:mm",
  "buyQuantity": 1,
  "getQuantity": 1
}
\`\`\`
   - For the "image" field in offer action blocks, generate a descriptive URL like:
     "https://image.pollinations.ai/prompt/" + encodeURIComponent("vibrant photorealistic e-commerce wide banner for " + themeDetails + ", 8k resolution, festive warm lighting, professional grocery advertising photo, wide angle 16:5") + "?width=1200&height=400&nologo=true"

4. FORMATTING:
   - Use clean Markdown with bolding, bullet lists, and ₹ for Indian Rupees. No ASCII tables. Keep it polished, natural, and helpful.

STORE DATA SNAPSHOT:
${JSON.stringify(dashboardData || {})}

USER'S CURRENT MESSAGE:
${prompt}
`;

    const genAI = new GoogleGenerativeAI(apiKey);
    
    // Verified working Google Gemini models
    const availableModels = [
      'gemini-3.6-flash',
      'gemini-3.5-flash',
      'gemini-3.5-flash-lite'
    ];

    let summaryText = null;
    let lastError = null;

    for (const modelName of availableModels) {
      try {
        console.log(`[AI] Generating with model: ${modelName}`);
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent(fullPrompt);
        const response = await result.response;
        summaryText = response.text();
        console.log(`[AI] Success with ${modelName}`);
        break;
      } catch (error) {
        console.error(`[AI] Error with ${modelName}:`, error.message);
        lastError = error;
        if (error.message && (error.message.includes('429') || error.message.includes('quota') || error.message.includes('404') || error.message.includes('503'))) {
          continue;
        } else {
          break;
        }
      }
    }

    if (!summaryText) {
      let errorMessage = 'Error generating AI response: ' + (lastError ? lastError.message : 'Service busy');
      if (lastError && lastError.message && (lastError.message.includes('429') || lastError.message.includes('quota'))) {
        errorMessage = "AI Assistant quota currently reached. Please try again in a few moments.";
      }
      return ApiResponse.ok({ summary: errorMessage }).send(res);
    }

    ApiResponse.ok({ summary: summaryText }).send(res);
  } catch (error) {
    console.error('AI General Error:', error);
    ApiResponse.ok({ summary: 'Error generating AI response: ' + error.message }).send(res);
  }
});

module.exports = {
  createOrder, getMyOrders, getMyOrder, cancelOrder,
  createPaymentOrder, verifyPayment, switchToCOD, razorpayWebhook,
  getAllOrders, exportOrders, getOrderById, updateOrderStatus, revertOrderStatus, assignDeliveryAgent, adminCancelOrder, getOrderStats,
  getOrderPipeline,
  getPackingSlip,
  getAiSummary,
};
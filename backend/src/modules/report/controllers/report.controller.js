const asyncHandler = require('../../../common/middleware/asyncHandler');
const reportService = require('../services/report.service');
const ApiResponse = require('../../../common/utils/ApiResponse');

// req.query is already parsed/validated by the report.validator (safe dates + enums).

const sales = asyncHandler(async (req, res) => {
  const data = await reportService.salesReport(req.query);
  ApiResponse.ok(data, 'Sales report').send(res);
});

const products = asyncHandler(async (req, res) => {
  const data = await reportService.productReport(req.query);
  ApiResponse.ok(data, 'Product report').send(res);
});

const categories = asyncHandler(async (req, res) => {
  const data = await reportService.categoryReport(req.query);
  ApiResponse.ok(data, 'Category report').send(res);
});

const orders = asyncHandler(async (req, res) => {
  const data = await reportService.orderReport(req.query);
  ApiResponse.ok(data, 'Order report').send(res);
});

const customers = asyncHandler(async (req, res) => {
  const data = await reportService.customerReport(req.query);
  ApiResponse.ok(data, 'Customer report').send(res);
});

const inventory = asyncHandler(async (req, res) => {
  const data = await reportService.inventoryReport(req.query);
  ApiResponse.ok(data, 'Inventory report').send(res);
});

const coupons = asyncHandler(async (req, res) => {
  const data = await reportService.couponReport(req.query);
  ApiResponse.ok(data, 'Coupon report').send(res);
});

const tax = asyncHandler(async (req, res) => {
  const data = await reportService.taxReport(req.query);
  ApiResponse.ok(data, 'Tax / GST report').send(res);
});

const salesTrend = asyncHandler(async (req, res) => {
  const data = await reportService.salesTrend(req.query);
  ApiResponse.ok(data, 'Sales trend').send(res);
});

module.exports = {
  sales, products, categories, orders, customers, inventory, coupons, tax, salesTrend,
};



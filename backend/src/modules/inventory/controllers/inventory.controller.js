const asyncHandler = require('../../../common/middleware/asyncHandler');
const inventoryService = require('../services/inventory.service');
const ApiResponse = require('../../../common/utils/ApiResponse');

// All handlers below are admin-only (enforced in the route).
// req.user._id is recorded as the actor for auditability.

const stockIn = asyncHandler(async (req, res) => {
  const result = await inventoryService.stockIn({ ...req.body, createdBy: req.user._id });
  ApiResponse.created(result, 'Stock added').send(res);
});

const purchase = asyncHandler(async (req, res) => {
  const result = await inventoryService.purchase({ ...req.body, createdBy: req.user._id });
  ApiResponse.created(result, 'Purchase recorded').send(res);
});

const stockOut = asyncHandler(async (req, res) => {
  const result = await inventoryService.stockOut({ ...req.body, createdBy: req.user._id });
  ApiResponse.ok(result, 'Stock removed').send(res);
});

const damage = asyncHandler(async (req, res) => {
  const result = await inventoryService.damage({ ...req.body, createdBy: req.user._id });
  ApiResponse.ok(result, 'Damage recorded').send(res);
});

const adjustment = asyncHandler(async (req, res) => {
  const result = await inventoryService.adjustment({ ...req.body, createdBy: req.user._id });
  ApiResponse.ok(result, 'Stock adjusted').send(res);
});

const logs = asyncHandler(async (req, res) => {
  const { logs: rows, meta } = await inventoryService.getLogs(req.query);
  ApiResponse.ok(rows, 'Inventory log', meta).send(res);
});

const expiring = asyncHandler(async (req, res) => {
  const rows = await inventoryService.getExpiring(req.query);
  ApiResponse.ok(rows, 'Expiring inventory').send(res);
});

const batches = asyncHandler(async (req, res) => {
  const rows = await inventoryService.getBatches();
  ApiResponse.ok(rows, 'Batch tracking').send(res);
});

module.exports = {
  stockIn, purchase, stockOut, damage, adjustment, logs, expiring, batches,
};



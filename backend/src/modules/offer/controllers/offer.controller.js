const asyncHandler = require('../../../common/middleware/asyncHandler');
const offerService = require('../services/offer.service');
const ApiResponse = require('../../../common/utils/ApiResponse');

// ─── Public ──────────────────────────────────────
const getActiveOffers = asyncHandler(async (req, res) => {
  const offers = await offerService.getActiveOffers();
  ApiResponse.ok(offers, 'Active offers').send(res);
});

const getOfferDetails = asyncHandler(async (req, res) => {
  const offer = await offerService.getById(req.params.id);
  ApiResponse.ok(offer).send(res);
});

// ─── Admin ───────────────────────────────────────
const getAll = asyncHandler(async (req, res) => {
  const { offers, meta } = await offerService.getAll(req.query);
  ApiResponse.ok(offers, 'Offers retrieved', meta).send(res);
});

const create = asyncHandler(async (req, res) => {
  const offer = await offerService.create(req.body);
  ApiResponse.created(offer, 'Offer created').send(res);
});

const update = asyncHandler(async (req, res) => {
  const offer = await offerService.update(req.params.id, req.body);
  ApiResponse.ok(offer, 'Offer updated').send(res);
});

const remove = asyncHandler(async (req, res) => {
  await offerService.delete(req.params.id);
  ApiResponse.ok(null, 'Offer deleted').send(res);
});

const toggleActive = asyncHandler(async (req, res) => {
  const offer = await offerService.toggleActive(req.params.id);
  ApiResponse.ok(offer, `Offer ${offer.isActive ? 'activated' : 'deactivated'}`).send(res);
});

const getFlashSaleProducts = asyncHandler(async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 10, 20);
  const products = await offerService.getFlashSaleProducts(req.params.id, limit);
  ApiResponse.ok(products, 'Flash sale products').send(res);
});

module.exports = {
  getActiveOffers, getOfferDetails,
  getAll, create, update, remove, toggleActive,
  getFlashSaleProducts,
};



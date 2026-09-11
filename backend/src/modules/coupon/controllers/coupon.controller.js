const asyncHandler = require('../../../common/middleware/asyncHandler');
const couponService = require('../services/coupon.service');
const ApiResponse = require('../../../common/utils/ApiResponse');

const getAll = asyncHandler(async (req, res) => {
  const { coupons, meta } = await couponService.getAll(req.query);
  ApiResponse.ok(coupons, 'Coupons retrieved', meta).send(res);
});

const getById = asyncHandler(async (req, res) => {
  const coupon = await couponService.getById(req.params.id);
  ApiResponse.ok(coupon).send(res);
});

const create = asyncHandler(async (req, res) => {
  const coupon = await couponService.create(req.body);
  ApiResponse.created(coupon, 'Coupon created').send(res);
});

const update = asyncHandler(async (req, res) => {
  const coupon = await couponService.update(req.params.id, req.body);
  ApiResponse.ok(coupon, 'Coupon updated').send(res);
});

const remove = asyncHandler(async (req, res) => {
  await couponService.delete(req.params.id);
  ApiResponse.ok(null, 'Coupon deleted').send(res);
});

const toggleActive = asyncHandler(async (req, res) => {
  const coupon = await couponService.toggleActive(req.params.id);
  ApiResponse.ok(coupon, `Coupon ${coupon.isActive ? 'activated' : 'deactivated'}`).send(res);
});

const validateCoupon = asyncHandler(async (req, res) => {
  try {
    const { code, subtotal } = req.body;
    const result = await couponService.validate(code, req.user._id, subtotal);
    ApiResponse.ok(result, 'Coupon is valid').send(res);
  } catch (error) {
    if (error.statusCode === 400 || error.statusCode === 404) {
      return res.status(200).json({ success: false, message: error.message || 'Invalid coupon code' });
    }
    throw error;
  }
});

module.exports = { getAll, getById, create, update, remove, toggleActive, validateCoupon };

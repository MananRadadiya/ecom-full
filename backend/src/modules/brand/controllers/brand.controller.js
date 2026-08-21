const asyncHandler = require('../../../common/middleware/asyncHandler');
const brandService = require('../services/brand.service');
const ApiResponse = require('../../../common/utils/ApiResponse');

const getBrands = asyncHandler(async (req, res) => {
  const result = await brandService.getAll(req.query);
  ApiResponse.ok(result.brands, 'Brands retrieved', result.meta).send(res);
});

const getActiveBrands = asyncHandler(async (req, res) => {
  const brands = await brandService.getActive();
  ApiResponse.ok(brands).send(res);
});

const getFeaturedBrands = asyncHandler(async (req, res) => {
  const brands = await brandService.getFeatured();
  ApiResponse.ok(brands).send(res);
});

const getBrandBySlug = asyncHandler(async (req, res) => {
  const brand = await brandService.getBySlug(req.params.slug);
  ApiResponse.ok(brand).send(res);
});

const getBrandById = asyncHandler(async (req, res) => {
  const brand = await brandService.getById(req.params.id);
  ApiResponse.ok(brand).send(res);
});

const createBrand = asyncHandler(async (req, res) => {
  const brand = await brandService.create(req.body);
  ApiResponse.created(brand, 'Brand created').send(res);
});

const updateBrand = asyncHandler(async (req, res) => {
  const brand = await brandService.update(req.params.id, req.body);
  ApiResponse.ok(brand, 'Brand updated').send(res);
});

const deleteBrand = asyncHandler(async (req, res) => {
  await brandService.delete(req.params.id);
  ApiResponse.ok(null, 'Brand deleted').send(res);
});

module.exports = {
  getBrands,
  getActiveBrands,
  getFeaturedBrands,
  getBrandBySlug,
  getBrandById,
  createBrand,
  updateBrand,
  deleteBrand,
};

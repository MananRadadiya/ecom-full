const asyncHandler = require('../../../common/middleware/asyncHandler');
const categoryService = require('../services/category.service');
const ApiResponse = require('../../../common/utils/ApiResponse');

const getCategories = asyncHandler(async (req, res) => {
  const categories = await categoryService.getAll();
  ApiResponse.ok(categories).send(res);
});

const getCategoryTree = asyncHandler(async (req, res) => {
  const tree = await categoryService.getTree();
  ApiResponse.ok(tree).send(res);
});

const getFeaturedCategories = asyncHandler(async (req, res) => {
  const categories = await categoryService.getFeatured();
  ApiResponse.ok(categories).send(res);
});

const getCategoryBySlug = asyncHandler(async (req, res) => {
  const category = await categoryService.getBySlug(req.params.slug);
  ApiResponse.ok(category).send(res);
});

const getCategoryById = asyncHandler(async (req, res) => {
  const category = await categoryService.getById(req.params.id);
  ApiResponse.ok(category).send(res);
});

const createCategory = asyncHandler(async (req, res) => {
  const category = await categoryService.create(req.body);
  ApiResponse.created(category, 'Category created').send(res);
});

const updateCategory = asyncHandler(async (req, res) => {
  const category = await categoryService.update(req.params.id, req.body);
  ApiResponse.ok(category, 'Category updated').send(res);
});

const deleteCategory = asyncHandler(async (req, res) => {
  await categoryService.delete(req.params.id);
  ApiResponse.ok(null, 'Category deleted').send(res);
});

const getCategoriesWithCount = asyncHandler(async (req, res) => {
  const categories = await categoryService.getWithProductCount();
  ApiResponse.ok(categories).send(res);
});

module.exports = {
  getCategories,
  getCategoryTree,
  getFeaturedCategories,
  getCategoryBySlug,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
  getCategoriesWithCount,
};

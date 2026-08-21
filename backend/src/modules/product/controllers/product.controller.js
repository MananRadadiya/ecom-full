const asyncHandler = require('../../../common/middleware/asyncHandler');
const productService = require('../services/product.service');
const ApiResponse = require('../../../common/utils/ApiResponse');
const ApiError = require('../../../common/utils/ApiError');
const fs = require('fs');
const csv = require('csv-parser');

const parseCsv = (filePath) => {
  return new Promise((resolve, reject) => {
    const results = [];
    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (data) => results.push(data))
      .on('end', () => resolve(results))
      .on('error', (err) => reject(err));
  });
};

const getProducts = asyncHandler(async (req, res) => {
  const { products, meta } = await productService.getProducts(req.query);
  ApiResponse.ok(products, 'Products retrieved', meta).send(res);
});

const getAdminProducts = asyncHandler(async (req, res) => {
  const { products, meta } = await productService.getAdminProducts(req.query);
  ApiResponse.ok(products, 'Products retrieved', meta).send(res);
});

const getProductBySlug = asyncHandler(async (req, res) => {
  const product = await productService.getBySlug(req.params.slug);
  ApiResponse.ok(product).send(res);
});

const getProductById = asyncHandler(async (req, res) => {
  const product = await productService.getById(req.params.id);
  ApiResponse.ok(product).send(res);
});

const getFeaturedProducts = asyncHandler(async (req, res) => {
  const products = await productService.getFeatured();
  ApiResponse.ok(products).send(res);
});

const getBestSellers = asyncHandler(async (req, res) => {
  const products = await productService.getBestSellers();
  ApiResponse.ok(products).send(res);
});

const getNewArrivals = asyncHandler(async (req, res) => {
  const products = await productService.getNewArrivals();
  ApiResponse.ok(products).send(res);
});

const getSeasonal = asyncHandler(async (req, res) => {
  // TODO: implement getSeasonal in service
  ApiResponse.ok([], 'Coming soon').send(res);
});

const getRelatedProducts = asyncHandler(async (req, res) => {
  const products = await productService.getRelated(req.params.slug);
  ApiResponse.ok(products).send(res);
});

const getFrequentlyBoughtTogether = asyncHandler(async (req, res) => {
  // TODO: implement when order module is ready
  ApiResponse.ok([], 'Coming soon').send(res);
});

const createProduct = asyncHandler(async (req, res) => {
  const product = await productService.create(req.body, req.user.id);
  ApiResponse.created(product, 'Product created').send(res);
});

const updateProduct = asyncHandler(async (req, res) => {
  const product = await productService.update(req.params.id, req.body, req.user.id);
  ApiResponse.ok(product, 'Product updated').send(res);
});

const deleteProduct = asyncHandler(async (req, res) => {
  await productService.delete(req.params.id);
  ApiResponse.ok(null, 'Product deleted completely').send(res);
});

const bulkUpdateProducts = asyncHandler(async (req, res) => {
  const { ids, status } = req.body;
  await productService.bulkUpdateStatus(ids, status);
  ApiResponse.ok(null, 'Products updated').send(res);
});

const bulkImportProducts = asyncHandler(async (req, res) => {
  if (!req.file) throw ApiError.badRequest('No CSV file uploaded');
  const products = await parseCsv(req.file.path);
  fs.unlinkSync(req.file.path);
  const result = await productService.bulkImport(products, req.user.id);
  ApiResponse.ok(result, 'Bulk import completed').send(res);
});

const bulkStockUpdate = asyncHandler(async (req, res) => {
  if (!req.file) throw ApiError.badRequest('No CSV file uploaded');
  const updates = await parseCsv(req.file.path);
  fs.unlinkSync(req.file.path);
  const result = await productService.bulkStockUpdate(updates, req.user.id);
  ApiResponse.ok(result, 'Bulk stock update completed').send(res);
});

const getProductStats = asyncHandler(async (req, res) => {
  const stats = await productService.getStats();
  ApiResponse.ok(stats).send(res);
});

const getLowStockProducts = asyncHandler(async (req, res) => {
  const products = await productService.getLowStock();
  ApiResponse.ok(products).send(res);
});

const getOutOfStockProducts = asyncHandler(async (req, res) => {
  const products = await productService.getOutOfStock();
  ApiResponse.ok(products).send(res);
});

const notifyRestock = asyncHandler(async (req, res) => {
  const { variantId } = req.body;
  await productService.createRestockAlert(req.params.id, variantId, req.user.id);
  ApiResponse.ok(null, 'We will notify you when this is back in stock').send(res);
});

module.exports = {
  getProducts, getAdminProducts, getProductBySlug, getProductById,
  getFeaturedProducts, getBestSellers, getNewArrivals, getSeasonal,
  getRelatedProducts, getFrequentlyBoughtTogether,
  createProduct, updateProduct, deleteProduct, bulkUpdateProducts,
  bulkImportProducts, bulkStockUpdate,
  getProductStats, getLowStockProducts, getOutOfStockProducts,
  notifyRestock,
};

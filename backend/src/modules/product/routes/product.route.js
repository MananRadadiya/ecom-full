const express = require('express');
const router = express.Router();
const c = require('../controllers/product.controller');
const authenticate = require('../../../common/middleware/authenticate');
const authorize = require('../../../common/middleware/authorize');
const validate = require('../../../common/middleware/validate');
const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage() });
const { createProductSchema, updateProductSchema } = require('../validators/product.validator');
const { ROLES } = require('../../../common/constants');
const audit = require('../../../common/middleware/auditLogger');
const admin = [authenticate, authorize(ROLES.ADMIN)];

// Public product endpoints
router.get('/', c.getProducts);
router.get('/featured', c.getFeaturedProducts);
router.get('/best-sellers', c.getBestSellers);
router.get('/new-arrivals', c.getNewArrivals);
router.get('/seasonal', c.getSeasonal);
router.get('/slug/:slug', c.getProductBySlug);
router.get('/slug/:slug/related', c.getRelatedProducts);
router.get('/slug/:slug/frequently-bought-together', c.getFrequentlyBoughtTogether);

// Admin: inventory
router.get('/admin/all', ...admin, c.getAdminProducts);
router.get('/admin/stats', ...admin, c.getProductStats);
router.get('/admin/low-stock', ...admin, c.getLowStockProducts);
router.get('/admin/out-of-stock', ...admin, c.getOutOfStockProducts);
router.patch('/admin/bulk-status', ...admin, audit('products', 'update'), c.bulkUpdateProducts);
router.post('/admin/bulk-import', ...admin, upload.single('file'), audit('products', 'create'), c.bulkImportProducts);
router.post('/admin/bulk-stock', ...admin, upload.single('file'), audit('products', 'update'), c.bulkStockUpdate);

// Single product (ID-based, keep at bottom to avoid slug conflicts)
router.get('/:id', c.getProductById);

router.post('/:id/notify', authenticate, c.notifyRestock);

// Admin: CRUD
router.post('/', ...admin, validate(createProductSchema), audit('products', 'create'), c.createProduct);
router.put('/:id', ...admin, validate(updateProductSchema), audit('products', 'update'), c.updateProduct);
router.delete('/:id', ...admin, audit('products', 'delete'), c.deleteProduct);

module.exports = router;

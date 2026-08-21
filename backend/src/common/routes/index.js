const express = require('express');
const router = express.Router();

// ─── Core modules ─────────────────────────────────────
router.use('/auth',       require('../../modules/auth/routes/auth.route'));
router.use('/users',      require('../../modules/user/routes/user.route'));
router.use('/categories', require('../../modules/category/routes/category.route'));
router.use('/products',   require('../../modules/product/routes/product.route'));
router.use('/brands',     require('../../modules/brand/routes/brand.route'));
router.use('/upload',     require('../../modules/upload/routes/upload.route'));

// ─── Commerce modules ─────────────────────────────────
router.use('/cart',       require('../../modules/cart/routes/cart.route'));
router.use('/wishlist',   require('../../modules/wishlist/routes/wishlist.route'));
router.use('/orders',     require('../../modules/order/routes/order.route'));
router.use('/inventory',  require('../../modules/inventory/routes/inventory.route'));
router.use('/reports',    require('../../modules/report/routes/report.route'));

// ─── Now-active modules (MySQL-backed) ────────────────
router.use('/settings',   require('../../modules/settings/routes/settings.route'));
router.use('/offers',     require('../../modules/offer/routes/offer.route'));
router.use('/coupons',    require('../../modules/coupon/routes/coupon.route'));
router.use('/reviews',    require('../../modules/review/routes/review.route'));
router.use('/banners',    require('../../modules/banner/routes/banner.route'));
router.use('/roles',      require('../../modules/role/routes/role.route'));
router.use('/audit',      require('../../modules/audit/routes/audit.route'));
router.use('/cms',        require('../../modules/cms/routes/cms.route'));
router.use('/questions',  require('../../modules/question/routes/question.route'));

// API info
router.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Grocery E-Commerce API v1',
    version: '1.0.0',
  });
});

module.exports = router;

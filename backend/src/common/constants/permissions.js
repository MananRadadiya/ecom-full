
const PERMISSION_MODULES = Object.freeze({
  DASHBOARD: 'dashboard',
  PRODUCTS: 'products',
  ORDERS: 'orders',
  CUSTOMERS: 'customers',
  CATEGORIES: 'categories',
  BRANDS: 'brands',
  COUPONS: 'coupons',
  OFFERS: 'offers',
  BANNERS: 'banners',
  REVIEWS: 'reviews',
  CMS: 'cms',
  REPORTS: 'reports',
  INVENTORY: 'inventory',
  LOGISTICS: 'logistics',
  SETTINGS: 'settings',
  ROLES: 'roles',
  AUDIT: 'audit',
});

const PERMISSION_ACTIONS = Object.freeze({
  CREATE: 'create',
  READ: 'read',
  UPDATE: 'update',
  DELETE: 'delete',
});

// Convenience list for building a full permission matrix in the UI / seeds.
const ALL_MODULES = Object.values(PERMISSION_MODULES);
const ALL_ACTIONS = Object.values(PERMISSION_ACTIONS);

module.exports = {
  PERMISSION_MODULES,
  PERMISSION_ACTIONS,
  ALL_MODULES,
  ALL_ACTIONS,
};

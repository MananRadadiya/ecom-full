export const API_ENDPOINTS = {
  // Auth
  LOGIN: '/auth/login',
  REGISTER: '/auth/register',
  LOGOUT: '/auth/logout',
  REFRESH: '/auth/refresh',
  FORGOT_PASSWORD: '/auth/forgot-password',
  RESET_PASSWORD: '/auth/reset-password',
  VERIFY_OTP: '/auth/verify-otp',

  // User
  PROFILE: '/users/profile',
  UPDATE_PROFILE: '/users/profile',
  NOTIFICATION_PREFS: '/users/notification-prefs',
  SAVED_PAYMENTS: '/users/payments',
  SAVED_PAYMENT_BY_ID: (id) => `/users/payments/${id}`,

  // Products
  PRODUCTS: '/products',
  PRODUCT_BY_SLUG: (slug) => `/products/slug/${slug}`,
  PRODUCT_RELATED: (slug) => `/products/slug/${slug}/related`,
  PRODUCT_FBT: (slug) => `/products/slug/${slug}/frequently-bought-together`,
  FEATURED_PRODUCTS: '/products/featured',
  BEST_SELLERS: '/products/best-sellers',
  NEW_ARRIVALS: '/products/new-arrivals',
  SEASONAL: '/products/seasonal',

  // Categories
  CATEGORIES: '/categories',

  // Brands
  BRANDS: '/brands',

  // Cart (corrected to backend routes)
  CART: '/cart',
  ADD_TO_CART: '/cart/items',
  UPDATE_CART_ITEM: (itemId) => `/cart/items/${itemId}`,
  REMOVE_CART_ITEM: (itemId) => `/cart/items/${itemId}`,
  CLEAR_CART: '/cart',
  APPLY_COUPON: '/cart/coupon',
  REMOVE_COUPON: '/cart/coupon',
  APPLY_OFFER: '/cart/offer',
  REMOVE_OFFER: '/cart/offer',
  SAVE_FOR_LATER: (itemId) => `/cart/items/${itemId}/save-for-later`,
  MOVE_TO_CART: (savedId) => `/cart/saved/${savedId}/move`,
  REMOVE_SAVED: (savedId) => `/cart/saved/${savedId}`,

  // Wishlist
  WISHLIST: '/wishlist',
  ADD_TO_WISHLIST: '/wishlist',
  REMOVE_FROM_WISHLIST: (productId) => `/wishlist/${productId}`,

  // Orders
  ORDERS: '/orders/my',
  ORDER_BY_ID: (orderId) => `/orders/my/${orderId}`,
  CREATE_ORDER: '/orders',
  CANCEL_ORDER: (id) => `/orders/${id}/cancel`,
  RETURN_ORDER: (id) => `/orders/${id}/return`,
  DELIVERY_SLOTS: '/orders/delivery-slots',
  ORDER_INVOICE: (orderId) => `/orders/${orderId}/invoice`,
  ORDER_PAYMENT: (id) => `/orders/${id}/payment`,
  VERIFY_PAYMENT: '/orders/payment/verify',

  // Reviews
  REVIEWS: '/reviews',
  PRODUCT_REVIEWS: (productId) => `/reviews/product/${productId}`,

  // Questions (Q&A)
  PRODUCT_QUESTIONS: (productId) => `/questions/product/${productId}`,
  ASK_QUESTION: '/questions',
  ANSWER_QUESTION: (id) => `/questions/${id}/answers`,

  // Coupons
  VALIDATE_COUPON: '/coupons/validate',

  // Banners
  BANNERS: '/banners',

  // CMS
  CMS_PAGES: '/cms/public',
  CMS_PAGE_BY_SLUG: (slug) => `/cms/public/${slug}`,

  // Settings
  PUBLIC_SETTINGS: '/settings/public',
};

export const ORDER_STATUS = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  PACKED: 'packed',
  OUT_FOR_DELIVERY: 'outForDelivery',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
  RETURNED: 'returned',
  REFUNDED: 'refunded',
};

export const ORDER_STATUS_LABELS = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  packed: 'Packed',
  outForDelivery: 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  returned: 'Returned',
  refunded: 'Refunded',
};

export const PAYMENT_METHODS = {
  COD: 'cod',
  UPI: 'upi',
  CARD: 'card',
  NET_BANKING: 'netbanking',
};

export const SORT_OPTIONS = [
  { value: '-createdAt', label: 'Newest' },
  { value: 'price', label: 'Price: Low-High' },
  { value: '-price', label: 'Price: High-Low' },
  { value: '-averageRating', label: 'Top rated' },
  { value: '-totalReviews', label: 'Most popular' },
  { value: '-discountPercent', label: 'Highest discount' },
];

export const ITEMS_PER_PAGE = 20;
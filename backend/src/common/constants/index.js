const ROLES = Object.freeze({
  SUPER_ADMIN: 'super_admin',
  CUSTOMER: 'customer',
  ADMIN: 'admin',
  DELIVERY_PARTNER: 'deliveryPartner',
});

const USER_STATUS = Object.freeze({
  ACTIVE: 'active',
  PENDING: 'pending',
  INACTIVE: 'inactive',
});

const ORDER_STATUS = Object.freeze({
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  PACKED: 'packed',
  READY_FOR_DISPATCH: 'readyForDispatch',
  OUT_FOR_DELIVERY: 'outForDelivery',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
  RETURNED: 'returned',
  REFUNDED: 'refunded',
});

const PAYMENT_STATUS = Object.freeze({
  PENDING: 'pending',
  PAID: 'paid',
  FAILED: 'failed',
  REFUNDED: 'refunded',
});

const PAYMENT_METHODS = Object.freeze({
  UPI: 'upi',
  CREDIT_CARD: 'creditCard',
  DEBIT_CARD: 'debitCard',
  NET_BANKING: 'netBanking',
  COD: 'cod',
});

const PRODUCT_STATUS = Object.freeze({
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  FEATURED: 'featured',
  BESTSELLER: 'bestseller',
  NEW_ARRIVAL: 'newArrival',
});

const NOTIFICATION_TYPES = Object.freeze({
  REGISTRATION: 'registration',
  ORDER_CONFIRMATION: 'orderConfirmation',
  PAYMENT_SUCCESS: 'paymentSuccess',
  ORDER_PACKED: 'orderPacked',
  OUT_FOR_DELIVERY: 'outForDelivery',
  DELIVERED: 'delivered',
  REFUND: 'refund',
  PROMOTIONAL: 'promotional',
});

const REVIEW_STATUS = Object.freeze({
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
});

const INVENTORY_TYPES = Object.freeze({
  STOCK_IN: 'stockIn',
  STOCK_OUT: 'stockOut',
  ADJUSTMENT: 'adjustment',
  TRANSFER: 'transfer',
  DAMAGE: 'damage',
  PURCHASE: 'purchase',
});

const COUPON_TYPES = Object.freeze({
  FLAT: 'flat',
  PERCENTAGE: 'percentage',
  FREE_DELIVERY: 'freeDelivery',
});

const OFFER_TYPES = Object.freeze({
  FLASH_SALE: 'flashSale',
  BOGO: 'bogo',
  COMBO: 'combo',
  BUNDLE: 'bundle',
  FESTIVAL: 'festival',
  CATEGORY_DISCOUNT: 'categoryDiscount',
  BRAND_DISCOUNT: 'brandDiscount',
});

const BANNER_TYPES = Object.freeze({
  HOMEPAGE: 'homepage',
  CATEGORY: 'category',
  OFFER: 'offer',
  POPUP: 'popup',
});

const ADDRESS_TYPES = Object.freeze({
  HOME: 'home',
  WORK: 'work',
  OTHER: 'other',
});

module.exports = {
  ROLES,
  USER_STATUS,
  ORDER_STATUS,
  PAYMENT_STATUS,
  PAYMENT_METHODS,
  PRODUCT_STATUS,
  NOTIFICATION_TYPES,
  REVIEW_STATUS,
  INVENTORY_TYPES,
  COUPON_TYPES,
  OFFER_TYPES,
  BANNER_TYPES,
  ADDRESS_TYPES,
};

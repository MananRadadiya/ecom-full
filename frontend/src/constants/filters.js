/** Centralized filter configuration for the shop page */
export const FILTER_GROUPS = {
  CATEGORY: { key: 'categoryId', label: 'Category', type: 'select' },
  SUB_CATEGORY: { key: 'subCategoryId', label: 'Sub Category', type: 'select' },
  BRAND: { key: 'brandId', label: 'Brand', type: 'multiselect' },
  PRICE_RANGE: { key: 'priceRange', label: 'Price Range', type: 'range' },
  RATING: { key: 'minRating', label: 'Customer Rating', type: 'rating' },
  DIET: { key: 'diet', label: 'Dietary', type: 'checkbox', options: ['Vegetarian', 'Organic', 'Imported', 'Gluten Free', 'Vegan'] },
  DISCOUNT: { key: 'minDiscount', label: 'Discount', type: 'checkbox', options: ['10% or more', '20% or more', '30% or more', '50% or more'] },
  AVAILABILITY: { key: 'availability', label: 'Availability', type: 'checkbox', options: ['In Stock', 'Include Out of Stock'] },
  OFFERS: { key: 'hasOffer', label: 'Offers', type: 'toggle' },
};

/** Price range presets in ₹ */
export const PRICE_RANGES = [
  { label: 'Under ₹50', min: 0, max: 50 },
  { label: '₹50 - ₹100', min: 50, max: 100 },
  { label: '₹100 - ₹200', min: 100, max: 200 },
  { label: '₹200 - ₹500', min: 200, max: 500 },
  { label: '₹500 - ₹1000', min: 500, max: 1000 },
  { label: 'Above ₹1000', min: 1000, max: Infinity },
];

/** Discount tier values (maps to label index in FILTER_GROUPS.DISCOUNT.options) */
export const DISCOUNT_TIERS = [10, 20, 30, 50];

/** Rating filter options */
export const RATING_OPTIONS = [4, 3, 2, 1];

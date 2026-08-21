

/** Format price in INR: formatPrice(35) → "₹35" */
export function formatPrice(amount) {
  if (amount == null || isNaN(amount)) return '₹0';
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

/** Format weight with unit: formatWeight(500, 'g') → "500 g" */
export function formatWeight(quantity, unit) {
  if (quantity == null) return '';
  if (unit === 'kg' && quantity < 1) return `${quantity * 1000} g`;
  if (unit === 'g' && quantity >= 1000) return `${quantity / 1000} kg`;
  if (unit === 'ml' && quantity >= 1000) return `${quantity / 1000} L`;
  if (unit === 'L' && quantity < 1) return `${quantity * 1000} ml`;
  return `${quantity} ${unit}`;
}

/** Format discount: formatDiscount(100, 80) → "20% off" */
export function formatDiscount(mrp, price) {
  if (!mrp || !price || mrp <= price) return '';
  const pct = Math.round(((mrp - price) / mrp) * 100);
  return pct > 0 ? `${pct}% off` : '';
}

/** Calculate discount percentage */
export function calcDiscountPercent(mrp, price) {
  if (!mrp || !price || mrp <= price) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
}

/** Format rating: formatRating(4.5) → "4.5" */
export function formatRating(rating) {
  if (!rating) return '0.0';
  return Number(rating).toFixed(1);
}

/** Format review count: formatReviewCount(1234) → "1.2K reviews" */
export function formatReviewCount(count) {
  if (!count) return '0 reviews';
  if (count >= 1000) return `${(count / 1000).toFixed(1)}K reviews`;
  return `${count} ${count === 1 ? 'review' : 'reviews'}`;
}

/** Format delivery ETA for display */
export function formatDeliveryEta(eta) {
  if (!eta) return 'Standard Delivery';
  return eta;
}

/** Format shelf life */
export function formatShelfLife(shelfLife) {
  if (!shelfLife) return '';
  return shelfLife;
}

/** Format stock status for display */
export function formatStockStatus(status) {
  const map = {
    in_stock: 'In Stock',
    low_stock: 'Only Few Left',
    out_of_stock: 'Out of Stock',
    backorder: 'Available on Backorder',
    pre_order: 'Pre-Order',
  };
  return map[status] || 'Unavailable';
}

/** Pluralize a word */
export function pluralize(count, singular, plural) {
  return count === 1 ? singular : (plural || `${singular}s`);
}

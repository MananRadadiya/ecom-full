/**
 * Utility tests for frontend formatter functions.
 * These are pure functions with no component dependencies — no mocks needed.
 */

import {
  formatPrice,
  formatWeight,
  formatDiscount,
  calcDiscountPercent,
  formatRating,
  formatReviewCount,
  formatStockStatus,
  pluralize,
} from '@/lib/formatters';

describe('formatPrice', () => {
  it('formats a whole number price with ₹ symbol', () => {
    expect(formatPrice(100)).toBe('₹100');
  });

  it('rounds decimal prices', () => {
    expect(formatPrice(99.9)).toBe('₹100');
  });

  it('returns ₹0 for null/undefined', () => {
    expect(formatPrice(null)).toBe('₹0');
    expect(formatPrice(undefined)).toBe('₹0');
  });

  it('formats large amounts with Indian locale separators', () => {
    expect(formatPrice(1000)).toBe('₹1,000');
    expect(formatPrice(100000)).toBe('₹1,00,000');
  });

  it('returns ₹0 for NaN', () => {
    expect(formatPrice(NaN)).toBe('₹0');
  });
});

describe('calcDiscountPercent', () => {
  it('calculates percentage discount correctly', () => {
    expect(calcDiscountPercent(100, 75)).toBe(25);
  });

  it('returns 0 when price equals mrp', () => {
    expect(calcDiscountPercent(100, 100)).toBe(0);
  });

  it('returns 0 when price is greater than mrp', () => {
    expect(calcDiscountPercent(50, 80)).toBe(0);
  });

  it('returns 0 when mrp or price is missing', () => {
    expect(calcDiscountPercent(0, 80)).toBe(0);
    expect(calcDiscountPercent(100, 0)).toBe(0);
    expect(calcDiscountPercent(null, 80)).toBe(0);
  });

  it('rounds to nearest integer', () => {
    expect(calcDiscountPercent(120, 80)).toBe(33); // 33.33...%
  });
});

describe('formatDiscount', () => {
  it('returns "X% off" string when discount exists', () => {
    expect(formatDiscount(100, 75)).toBe('25% off');
  });

  it('returns empty string when no discount', () => {
    expect(formatDiscount(100, 100)).toBe('');
  });

  it('returns empty string when mrp is less than price', () => {
    expect(formatDiscount(50, 100)).toBe('');
  });

  it('returns empty string for null/zero values', () => {
    expect(formatDiscount(0, 0)).toBe('');
    expect(formatDiscount(null, 50)).toBe('');
  });
});

describe('formatWeight', () => {
  it('formats grams', () => {
    expect(formatWeight(500, 'g')).toBe('500 g');
  });

  it('converts g to kg when >= 1000g', () => {
    expect(formatWeight(1500, 'g')).toBe('1.5 kg');
  });

  it('converts kg to g when < 1kg', () => {
    expect(formatWeight(0.5, 'kg')).toBe('500 g');
  });

  it('converts ml to L when >= 1000ml', () => {
    expect(formatWeight(1000, 'ml')).toBe('1 L');
  });

  it('converts L to ml when < 1L', () => {
    expect(formatWeight(0.5, 'L')).toBe('500 ml');
  });

  it('returns empty string for null quantity', () => {
    expect(formatWeight(null, 'g')).toBe('');
  });
});

describe('formatRating', () => {
  it('formats rating to 1 decimal place', () => {
    expect(formatRating(4.5)).toBe('4.5');
  });

  it('returns "0.0" for falsy values', () => {
    expect(formatRating(0)).toBe('0.0');
    expect(formatRating(null)).toBe('0.0');
    expect(formatRating(undefined)).toBe('0.0');
  });

  it('rounds to 1 decimal', () => {
    // IEEE 754: 4.55 is stored as 4.5499... so toFixed(1) → '4.5'
    expect(formatRating(4.55)).toBe('4.5');
    expect(formatRating(4.56)).toBe('4.6');
  });
});

describe('formatReviewCount', () => {
  it('formats zero as "0 reviews"', () => {
    expect(formatReviewCount(0)).toBe('0 reviews');
  });

  it('uses singular "review" for count of 1', () => {
    expect(formatReviewCount(1)).toBe('1 review');
  });

  it('uses plural "reviews" for count > 1', () => {
    expect(formatReviewCount(42)).toBe('42 reviews');
  });

  it('abbreviates thousands with K suffix', () => {
    expect(formatReviewCount(1200)).toBe('1.2K reviews');
  });

  it('returns "0 reviews" for null/undefined', () => {
    expect(formatReviewCount(null)).toBe('0 reviews');
  });
});

describe('formatStockStatus', () => {
  it('maps in_stock correctly', () => {
    expect(formatStockStatus('in_stock')).toBe('In Stock');
  });

  it('maps out_of_stock correctly', () => {
    expect(formatStockStatus('out_of_stock')).toBe('Out of Stock');
  });

  it('maps low_stock correctly', () => {
    expect(formatStockStatus('low_stock')).toBe('Only Few Left');
  });

  it('maps backorder correctly', () => {
    expect(formatStockStatus('backorder')).toBe('Available on Backorder');
  });

  it('returns Unavailable for unknown status', () => {
    expect(formatStockStatus('unknown_status')).toBe('Unavailable');
    expect(formatStockStatus(null)).toBe('Unavailable');
  });
});

describe('pluralize', () => {
  it('returns singular form when count is 1', () => {
    expect(pluralize(1, 'item')).toBe('item');
  });

  it('returns plural form when count is 0', () => {
    expect(pluralize(0, 'item')).toBe('items');
  });

  it('returns plural form when count > 1', () => {
    expect(pluralize(5, 'item')).toBe('items');
  });

  it('uses custom plural when provided', () => {
    expect(pluralize(2, 'ox', 'oxen')).toBe('oxen');
  });
});

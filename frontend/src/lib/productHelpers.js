
/** Get the default variant from a list */
export function getDefaultVariantFromList(variants = []) {
  if (!variants.length) return null;
  return variants.find(v => v.isDefault) || variants[0];
}

/** Get price range across all variants */
export function getVariantPriceRange(variants = []) {
  if (!variants.length) return { min: 0, max: 0 };
  const prices = variants.map(v => v.price);
  return { min: Math.min(...prices), max: Math.max(...prices) };
}

/** Check if a variant is in stock */
export function isVariantInStock(variant, inventory) {
  if (!variant || variant.status !== 'active') return false;
  if (!inventory) return false;
  return inventory.status !== 'out_of_stock' && inventory.quantity > 0;
}

/** Get stock status label with context */
export function getStockInfo(inventory) {
  if (!inventory) return { status: 'out_of_stock', label: 'Out of Stock', canBuy: false };
  
  switch (inventory.status) {
    case 'in_stock':
      return { status: 'in_stock', label: 'In Stock', canBuy: true };
    case 'low_stock':
      return { 
        status: 'low_stock', 
        label: `Only ${inventory.quantity} left`, 
        canBuy: true,
        urgent: true 
      };
    case 'out_of_stock':
      return { status: 'out_of_stock', label: 'Out of Stock', canBuy: false };
    case 'backorder':
      return { status: 'backorder', label: 'Available on Backorder', canBuy: true };
    case 'pre_order':
      return { status: 'pre_order', label: 'Pre-Order Now', canBuy: true };
    default:
      return { status: 'out_of_stock', label: 'Unavailable', canBuy: false };
  }
}

/** Build breadcrumb array from product data */
export function buildBreadcrumb(product, category, subCategory) {
  const crumbs = [{ label: 'Home', href: '/' }];
  if (category) {
    crumbs.push({ label: category.name, href: `/category/${category.slug}` });
  }
  if (subCategory) {
    crumbs.push({ label: subCategory.name, href: `/category/${category?.slug}/${subCategory.slug}` });
  }
  if (product) {
    crumbs.push({ label: product.name, href: `/product/${product.slug}` });
  }
  return crumbs;
}

/** Generate JSON-LD schema for SEO */
export function generateProductSchema(product, variant, brand) {
  if (!product || !variant) return null;

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.shortDescription || product.description,
    image: product.thumbnail,
    brand: {
      '@type': 'Brand',
      name: brand?.name || product.manufacturer,
    },
    sku: variant.sku,
    gtin13: variant.barcode,
    offers: {
      '@type': 'Offer',
      price: variant.price,
      priceCurrency: 'INR',
      availability: variant.status === 'active'
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      seller: {
        '@type': 'Organization',
        name: 'GroceryHub',
      },
    },
    aggregateRating: product.totalReviews > 0 ? {
      '@type': 'AggregateRating',
      ratingValue: product.averageRating,
      reviewCount: product.totalReviews,
    } : undefined,
  };
}

/** Calculate effective price after applicable offers */
export function calculateEffectivePrice(variant, applicableOffers = []) {
  if (!variant) return { price: 0, mrp: 0, savings: 0, bestOffer: null };

  let bestPrice = variant.price;
  let bestOffer = null;

  for (const offer of applicableOffers) {
    let offerPrice = variant.price;

    if (offer.discountType === 'percentage') {
      const discount = Math.min(
        (variant.price * offer.discountValue) / 100,
        offer.maxDiscount || Infinity
      );
      offerPrice = variant.price - discount;
    } else if (offer.discountType === 'flat') {
      offerPrice = Math.max(0, variant.price - offer.discountValue);
    }

    if (offerPrice < bestPrice) {
      bestPrice = offerPrice;
      bestOffer = offer;
    }
  }

  return {
    price: Math.round(bestPrice),
    mrp: variant.mrp,
    savings: Math.round(variant.mrp - bestPrice),
    bestOffer,
  };
}

/** Generate unique cart item key from productId + variantId */
export function cartItemKey(productId, variantId) {
  return `${productId}::${variantId}`;
}

/** Parse cart item key back to parts */
export function parseCartItemKey(key) {
  const [productId, variantId] = key.split('::');
  return { productId, variantId };
}

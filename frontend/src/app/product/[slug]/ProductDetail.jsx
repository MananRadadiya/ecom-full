'use client';

// src/app/product/[slug]/ProductDetail.jsx
import { useState, useRef } from 'react';
import Link from 'next/link';
import FallbackImage from '@/components/ui/FallbackImage';
import { CheckCircle2, ChevronRight, Share2, Heart, Plus, Minus, Info, AlertTriangle, Truck, Zap, PackageOpen, Award, ShieldCheck, HelpCircle, RotateCcw, Star, Bell } from 'lucide-react';

import ProductCard from '@/components/ui/ProductCard';
import Breadcrumbs from '@/components/ui/Breadcrumbs';
import { useCart } from '@/hooks/useCart';
import { useWishlist } from '@/hooks/useWishlist';
import { useSettings } from '@/context/SettingsContext';
import { formatPrice, calcDiscountPercent } from '@/lib/formatters';

const TRUST = [
  { icon: Truck, label: 'Fast Delivery', sub: 'in 2-4 hours' },
  { icon: ShieldCheck, label: 'Quality Assured', sub: 'Freshness guaranteed' },
  { icon: RotateCcw, label: 'Easy Returns', sub: 'No questions asked' },
];

export default function ProductDetail({ product, related = [], reviews: initialReviews = [], ratingBreakdown = [] }) {
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState(
    product.defaultVariant || product.variants?.find((v) => v.isDefault) || product.variants?.[0] || null
  );
  const [tab, setTab] = useState('description');
  const [zoom, setZoom] = useState({ active: false, x: 50, y: 50 });
  const [reviews] = useState(initialReviews);
  const imgRef = useRef(null);

  const { addItem, getItemQuantity, updateItemByVariant } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { settings } = useSettings();
  const freeDeliveryThreshold = settings?.freeDeliveryThreshold ?? 499;

  const saved = isInWishlist(product.id);
  const cartQty = getItemQuantity(selectedVariant?.id);

  const images = product.images?.length
    ? product.images.map(img => img.url || img)
    : (product.thumbnail ? [product.thumbnail] : [null]);

  const price = selectedVariant?.price || product.price || 0;
  const mrp = selectedVariant?.mrp || product.mrp || price;
  const discount = calcDiscountPercent(mrp, price);
  const inv = selectedVariant?.inventory;
  const inStock = inv ? inv.status !== 'out_of_stock' && inv.quantity > 0 : false;
  const isLowStock = inv?.status === 'low_stock';

  const onMove = (e) => {
    const rect = imgRef.current?.getBoundingClientRect();
    if (!rect) return;
    setZoom({ active: true, x: Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100)), y: Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100)) });
  };

  const Stars = ({ rating, size = 14 }) => {
    const f = Math.round(rating || 0);
    return <span className="inline-flex gap-0.5">{[1, 2, 3, 4, 5].map((n) => <Star key={n} size={size} className={n <= f ? 'text-accent' : 'text-line-strong'} fill={n <= f ? 'currentColor' : 'none'} strokeWidth={1.5} />)}</span>;
  };

  const TABS = [
    ['description', 'Description'],
    ['nutrition', 'Details & Specs'],
    ['reviews', `Reviews (${product.totalReviews || 0})`]
  ];

  const highlights = [
    { icon: Truck, label: 'Free delivery', sub: `Over ₹${freeDeliveryThreshold}` },
    { icon: Zap, label: 'Same-day slots', sub: '2-4 hours' },
    { icon: RotateCcw, label: 'Easy returns', sub: '7-day policy' },
  ];

  // Build breadcrumb from relational data
  const category = product.category;
  const subCategory = product.subCategory;
  const brand = product.brand;

  return (
    <div className="container py-8 sm:py-10 lg:py-12">
      {/* Breadcrumb */}
      <Breadcrumbs items={[
        { label: 'Home', href: '/' },
        { label: 'Shop', href: '/shop' },
        ...(category ? [{ label: category.name, href: `/shop?categoryId=${category.id}` }] : []),
        ...(subCategory ? [{ label: subCategory.name, href: `/shop?subCategoryId=${subCategory.id}` }] : []),
        { label: product.name }
      ]} />

      <div className="grid lg:grid-cols-2 gap-8 lg:gap-16">
        {/* Gallery with zoom */}
        <div>
          <div
            ref={imgRef}
            className="relative bg-surface-2 rounded-md overflow-hidden cursor-crosshair aspect-square"
            onMouseEnter={() => setZoom((z) => ({ ...z, active: true }))}
            onMouseLeave={() => setZoom((z) => ({ ...z, active: false }))}
            onMouseMove={onMove}
          >
            {images[selectedImage] ? (
              <FallbackImage
                src={images[selectedImage]}
                alt={product.name}
                fallbackText="No Image"
                className="w-full h-full object-cover transition-transform duration-300"
                style={zoom.active ? { transform: 'scale(1.8)', transformOrigin: `${zoom.x}% ${zoom.y}%`, transitionTimingFunction: 'var(--ease)' } : undefined}
              />
            ) : (
              <div className="w-full h-full grid place-items-center text-muted text-sm bg-surface-2">No image</div>
            )}
            {discount > 0 && <span className="flag flag-sale">{discount}% off</span>}
            {product.isOrganic && !discount && <span className="flag">Organic</span>}
          </div>

          {/* Thumbnails */}
          {images.length > 1 && (
            <div className="flex gap-3 mt-4 overflow-x-auto no-scrollbar p-1 -m-1">
              {images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedImage(i)}
                  aria-label={`View image ${i + 1}`}
                  className={`shrink-0 relative w-20 h-20 rounded-sm overflow-hidden transition-all duration-200 touch-target ${selectedImage === i
                    ? 'ring-2 ring-ink ring-offset-2 ring-offset-paper'
                    : 'ring-1 ring-line hover:ring-line-strong'
                    }`}
                >
                  {img ? <FallbackImage src={img} alt="" className="w-full h-full object-cover" /> : null}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex flex-col">
          {/* Brand + Name + Reviews */}
          <div>
            {brand?.name && (
              <span className="eyebrow-muted mb-2 block">{brand.name}</span>
            )}
            <h1 className="text-[clamp(1.6rem,3vw,2.4rem)]">{product.name}</h1>

            {product.totalReviews > 0 && (
              <div className="flex items-center gap-2.5 mt-3">
                <Stars rating={product.averageRating} />
                <span className="text-meta text-muted tnum">{product.averageRating} · {product.totalReviews} reviews</span>
              </div>
            )}
          </div>

          {/* Short description */}
          <p className="text-ink-2 mt-4 max-w-[56ch] leading-relaxed text-[0.9375rem]">
            {product.shortDescription || 'No short description provided.'}
          </p>

          {/* SKU + Barcode from variant */}
          {selectedVariant && (selectedVariant.sku || selectedVariant.barcode) && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-3 text-meta text-muted">
              {selectedVariant.sku && <span>SKU: <span className="text-ink-2">{selectedVariant.sku}</span></span>}
              {selectedVariant.barcode && <span>Barcode: <span className="text-ink-2">{selectedVariant.barcode}</span></span>}
            </div>
          )}

          {/* Divider */}
          <div className="border-t border-line my-6" />

          {/* Price */}
          <div className="flex items-baseline gap-3 tabular-nums">
            <span className="text-[2.25rem] font-semibold tracking-tight">{formatPrice(price)}</span>
            {mrp > price && <span className="text-base text-muted line-through">MRP {formatPrice(mrp)}</span>}
            {discount > 0 && <span className="badge badge-accent">Save {discount}%</span>}
          </div>
          <p className="text-meta text-muted mt-1.5">Inclusive of all taxes</p>

          {/* Stock */}
          <div className="flex items-center gap-2 mt-5">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ background: inStock ? 'oklch(0.55 0.15 145)' : 'var(--accent)' }}
            />
            <span className={`text-sm font-medium ${inStock ? 'text-ink-2' : 'text-accent'}`}>
              {inStock
                ? (isLowStock ? `In stock · only ${inv?.quantity} left` : 'In stock')
                : 'Out of stock'
              }
            </span>
          </div>

          {/* Delivery ETA */}
          {selectedVariant?.deliveryEta && inStock && (
            <p className="text-meta text-muted mt-2">
              <Truck size={12} className="inline mr-1" />
              {selectedVariant.deliveryEta}
            </p>
          )}

          {/* Variants */}
          {product.variants?.length > 1 && (
            <div className="mt-5">
              <h4 className="text-sm font-semibold text-ink mb-2">Pack Size</h4>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => setSelectedVariant(v)}
                    className={`px-4 h-10 rounded-sm text-sm font-medium transition-all touch-target ${selectedVariant?.id === v.id
                      ? 'bg-ink text-paper'
                      : 'border border-line text-ink-2 hover:border-ink hover:text-ink'
                      }`}
                  >
                    {v.packLabel}
                    <span className="ml-1 text-xs opacity-70">{formatPrice(v.price)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* CTA zone */}
          <div className="flex items-center gap-3 mt-6">
            {inStock && selectedVariant ? (
              cartQty > 0 ? (
                <div className="flex-1 flex items-center justify-between bg-surface-2 rounded-sm overflow-hidden border border-line h-12">
                  <button
                    className="w-12 h-full flex items-center justify-center text-ink-2 hover:bg-surface-3 transition-colors touch-target"
                    onClick={() => updateItemByVariant(product.id, selectedVariant.id, cartQty - 1)}
                    aria-label="Decrease quantity"
                  >
                    <Minus size={16} />
                  </button>
                  <span className="text-base font-semibold tnum">{cartQty} in cart</span>
                  <button
                    className="w-12 h-full flex items-center justify-center text-ink hover:bg-surface-3 transition-colors touch-target"
                    onClick={() => updateItemByVariant(product.id, selectedVariant.id, cartQty + 1)}
                    aria-label="Increase quantity"
                  >
                    <Plus size={16} />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => addItem(product.id, 1, selectedVariant.id)}
                  className="btn btn-primary flex-1 h-12"
                >
                  Add to cart
                </button>
              )
            ) : (
              <button className="btn btn-ghost flex-1 h-12 cursor-not-allowed" disabled>
                <Bell size={16} className="mr-2" />
                {!selectedVariant ? 'Select a variant' : 'Out of Stock'}
              </button>
            )}

            <button
              onClick={() => toggleWishlist(product.id)}
              aria-label={saved ? 'Remove from saved' : 'Save'}
              aria-pressed={saved}
              className={`w-12 h-12 shrink-0 grid place-items-center rounded-sm border transition-all duration-200 touch-target ${saved
                ? 'border-accent text-accent'
                : 'border-line-strong text-ink-2 hover:border-ink hover:text-ink'
                }`}
            >
              <Heart size={20} fill={saved ? 'currentColor' : 'none'} strokeWidth={1.5} className={saved ? 'animate-heart-pop' : ''} />
            </button>
          </div>

          {/* Trust strip */}
          <div className="grid grid-cols-3 gap-4 mt-8 pt-6 border-t border-line">
            {TRUST.map(({ icon: Icon, label, sub }) => (
              <div key={label} className="flex flex-col items-center text-center gap-1.5">
                <Icon size={18} className="text-ink-2" strokeWidth={1.5} />
                <span className="text-[11px] font-semibold text-ink leading-tight">{label}</span>
                <span className="text-[10px] text-muted leading-tight">{sub}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-16 lg:mt-20">
        <div className="flex gap-8 border-b border-line overflow-x-auto no-scrollbar" role="tablist">
          {TABS.map(([id, label]) => (
            <button
              key={id}
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`py-4 text-sm font-semibold whitespace-nowrap border-b-2 -mb-px transition-colors touch-target ${tab === id
                ? 'border-ink text-ink'
                : 'border-transparent text-muted hover:text-ink'
                }`}
            >
              {label}

            </button>
          ))}
        </div>

        <div className="py-8 sm:py-10 text-ink-2 leading-relaxed" role="tabpanel">
          {tab === 'description' && (
            <div className="max-w-[65ch] prose-sm" dangerouslySetInnerHTML={{ __html: product.description || 'No description available for this product.' }} />
          )}

          {tab === 'nutrition' && (
            <div className="flex flex-col gap-8 max-w-[65ch]">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-6">
                {selectedVariant?.packLabel && <div><h4 className="text-[11px] uppercase tracking-wider text-muted mb-1.5">Pack Size</h4><p className="text-sm text-ink font-medium">{selectedVariant.packLabel}</p></div>}
                {selectedVariant?.weight && <div><h4 className="text-[11px] uppercase tracking-wider text-muted mb-1.5">Weight</h4><p className="text-sm text-ink font-medium">{selectedVariant.weight} kg</p></div>}
                {selectedVariant?.shelfLife && <div><h4 className="text-[11px] uppercase tracking-wider text-muted mb-1.5">Shelf Life</h4><p className="text-sm text-ink font-medium">{selectedVariant.shelfLife}</p></div>}
                {product.countryOfOrigin && <div><h4 className="text-[11px] uppercase tracking-wider text-muted mb-1.5">Country of origin</h4><p className="text-sm text-ink font-medium">{product.countryOfOrigin}</p></div>}
              </div>

              {product.ingredients && (
                <div className="pt-6 border-t border-line">
                  <h4 className="text-[11px] uppercase tracking-wider text-muted mb-2">Ingredients</h4>
                  <p className="text-sm leading-relaxed">{product.ingredients}</p>
                </div>
              )}
              {product.nutritionFacts && (
                <div className="pt-6 border-t border-line">
                  <h4 className="text-[11px] uppercase tracking-wider text-muted mb-2">Nutrition Facts</h4>
                  <p className="text-sm leading-relaxed">{product.nutritionFacts}</p>
                </div>
              )}
              {product.storageInstructions && (
                <div className="pt-6 border-t border-line">
                  <h4 className="text-[11px] uppercase tracking-wider text-muted mb-2">Storage</h4>
                  <p className="text-sm leading-relaxed">{product.storageInstructions}</p>
                </div>
              )}
              {product.manufacturer && (
                <div className="pt-6 border-t border-line">
                  <h4 className="text-[11px] uppercase tracking-wider text-muted mb-2">Manufacturer</h4>
                  <p className="text-sm leading-relaxed">{product.manufacturer}</p>
                </div>
              )}

              {product.allergens?.length > 0 && (
                <div className="pt-6 border-t border-line">
                  <h4 className="text-[11px] uppercase tracking-wider text-muted mb-2.5">Allergens</h4>
                  <div className="flex flex-wrap gap-2">{product.allergens.map((a) => <span key={a} className="badge badge-neutral">{a}</span>)}</div>
                </div>
              )}
            </div>
          )}

          {tab === 'reviews' && (
            <div className="flex flex-col gap-10">
              {/* Rating summary */}
              <div className="flex flex-col sm:flex-row gap-8 items-start">
                <div className="text-center shrink-0 min-w-[80px]">
                  <div className="text-5xl font-semibold tabular-nums tracking-tight">{product.averageRating || '—'}</div>
                  {product.averageRating > 0 && <div className="mt-2.5"><Stars rating={product.averageRating} /></div>}
                  <div className="text-meta text-muted mt-1.5">{product.totalReviews} reviews</div>
                </div>
                <div className="flex-1 w-full flex flex-col gap-2">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = ratingBreakdown.find?.((r) => ((r.id || r._id) || r.rating) === star)?.count || 0;
                    const pct = product.totalReviews > 0 ? (count / product.totalReviews) * 100 : 0;
                    return (
                      <div key={star} className="flex items-center gap-3 text-meta">
                        <span className="w-3 tnum text-muted">{star}</span>
                        <Star size={11} className="text-accent shrink-0" fill="currentColor" />
                        <div className="flex-1 h-2 bg-surface-3 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{ width: `${pct}%`, background: 'var(--ink)' }}
                          />
                        </div>
                        <span className="w-8 text-right text-muted tnum">{count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Reviews list */}
              {reviews.length === 0 ? (
                <div className="empty"><h3>No reviews yet</h3><p>You can review this product from your Orders page after purchasing it.</p></div>
              ) : (
                <div className="flex flex-col divide-y divide-line">
                  {reviews.map((r) => (
                    <div key={r.id || r._id} className="py-8 first:pt-0">
                      <div className="flex items-center gap-3 mb-3">
                        <span className="w-9 h-9 rounded-full bg-ink text-paper grid place-items-center text-xs font-bold shrink-0">
                          {(r.userName || r.user?.name)?.[0]?.toUpperCase() || 'U'}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-semibold text-ink">{r.userName || r.user?.name || 'Anonymous'}</div>
                          <div className="text-meta text-muted">{new Date(r.createdAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })}</div>
                        </div>
                        {(r.isVerified || r.isVerifiedPurchase) && <span className="badge badge-neutral shrink-0">Verified</span>}
                      </div>
                      <Stars rating={r.rating} size={13} />
                      {r.title && <div className="text-sm font-semibold text-ink mt-2">{r.title}</div>}
                      <p className="mt-1.5 text-sm leading-relaxed max-w-[60ch]">{r.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        </div>
      </div>

      {/* Related products */}
      {related.length > 0 && (
        <div className="mt-16 lg:mt-20 pt-16 border-t border-line">
          <div className="mb-8">
            <span className="eyebrow-muted">You may also like</span>
            <h2 className="sec-title mt-2">Related products</h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {related.map((p) => (
              <ProductCard key={p.id || p._id} product={p} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
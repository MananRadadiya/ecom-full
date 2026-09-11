'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Heart,
  Minus,
  Plus,
  Star,
  ShoppingBag,
  ShoppingCart,
  PackageOpen,
} from 'lucide-react';

import {
  calcDiscountPercent,
  formatPrice,
} from '@/lib/formatters';

import { useCart } from '@/hooks/useCart';
import VariantSelectModal from './VariantSelectModal';

const reviewFormatter = new Intl.NumberFormat('en-IN', {
  notation: 'compact',
  maximumFractionDigits: 1,
});


function getBrandName(brand) {
  if (!brand) return '';
  if (typeof brand === 'string') return brand;
  return brand.name || brand.title || '';
}

function getVariantLabel(variant, product) {
  return (
    variant?.packLabel ||
    variant?.label ||
    variant?.name ||
    product?.packLabel ||
    product?.unit ||
    ''
  );
}

function getOfferLabel(offer) {
  if (!offer) return '';
  if (typeof offer === 'string') return offer;
  return offer.label || offer.title || offer.name || '';
}

function getTagLabel(product) {
  if (product?.isOrganic) return 'Organic';
  if (product?.isFeatured) return 'Featured';
  return '';
}

import ProductImageFallback from './ProductImageFallback';
export { ProductImageFallback };

function QuantityControl({ product, variant, quantity, onSetQty, updateItemByVariant }) {
  const canUpdate = typeof onSetQty === 'function' || typeof updateItemByVariant === 'function';

  const updateQuantity = async (nextQuantity) => {
    if (!canUpdate) return;
    const qty = Math.max(0, nextQuantity);
    try {
      if (updateItemByVariant && variant) {
        await updateItemByVariant(product.id, variant.id, qty);
      } else if (onSetQty) {
        await onSetQty(product, qty, variant);
      }
    } catch (err) {
      // The error is already toasted by useCart or caller; catch it here to prevent Uncaught Promise Error
      console.warn('Failed to update quantity:', err.message);
    }
  };

  return (
    <div
      className="grid h-11 w-full grid-cols-[44px_1fr_44px] overflow-hidden rounded-xl border"
      style={{ borderColor: 'var(--ink)' }}
    >
      <button
        suppressHydrationWarning
        type="button"
        onClick={(e) => {
          e.preventDefault();
          updateQuantity(quantity - 1);
        }}
        disabled={!canUpdate}
        className="grid place-items-center transition-colors hover:bg-surface-2"
        style={{ color: 'var(--ink)' }}
        aria-label="Decrease quantity"
      >
        <Minus size={15} strokeWidth={1.5} />
      </button>

      <div className="grid place-items-center bg-transparent text-ink text-[13px] font-bold tabular-nums">
        {quantity}
      </div>

      <button
        suppressHydrationWarning
        type="button"
        onClick={(e) => {
          e.preventDefault();
          updateQuantity(quantity + 1);
        }}
        disabled={!canUpdate}
        className="grid place-items-center transition-colors hover:bg-surface-2"
        style={{ color: 'var(--ink)' }}
        aria-label="Increase quantity"
      >
        <Plus size={15} strokeWidth={1.5} />
      </button>
    </div>
  );
}

export default function ProductCard({
  product,
  offer = null,
  onAdd,
  onSetQty,
  cartQty = 0,
  onToggleWishlist,
  saved = false,
  priority = false,
}) {
  const titleId = useId();
  const successTimerRef = useRef(null);
  const { getItemQuantity, updateItemByVariant } = useCart();

  const [addingToCart, setAddingToCart] = useState(false);
  const router = useRouter();

  const productHref = product?.slug ? `/product/${encodeURIComponent(product.slug)}` : '#';

  const handleNav = (e) => {
    if (productHref && productHref !== '#') {
      e.preventDefault();
      router.push(productHref);
    }
  };
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  // ── Variant summaries for inline chips ──
  const variantSummaries = product?.variantSummaries || [];
  const variantCount = Number(product?.variantCount || 0);
  const hasMultipleVariants = Boolean(product?.hasVariants && variantCount > 1);

  // For 2 variants → show inline, no popup needed
  // For 3+ variants → show first 2 inline + "+N more" that opens popup
  const showInlineVariants = hasMultipleVariants && variantSummaries.length > 0;
  const needsPopup = variantCount >= 3;

  // Track which variant is selected on the card via inline chips
  const defaultVariantId = product?.defaultVariant?.id || variantSummaries[0]?.id || null;
  const [selectedVariantId, setSelectedVariantId] = useState(defaultVariantId);

  // Reset selected variant if product changes
  useEffect(() => {
    setSelectedVariantId(product?.defaultVariant?.id || variantSummaries[0]?.id || null);
  }, [product?.id]);

  // Get currently active variant data
  const selectedSummary = useMemo(() => {
    if (showInlineVariants && selectedVariantId) {
      return variantSummaries.find(v => v.id === selectedVariantId) || null;
    }
    return null;
  }, [showInlineVariants, selectedVariantId, variantSummaries]);

  const variant = product?.defaultVariant || null;

  // Use selected variant's pricing when inline chips are active
  const price = selectedSummary
    ? Number(selectedSummary.price)
    : Number(variant?.price ?? product?.price ?? 0);
  const mrp = selectedSummary
    ? Number(selectedSummary.mrp)
    : Number(variant?.mrp ?? product?.mrp ?? price);
  const discount = Math.max(0, Number(calcDiscountPercent(mrp, price)) || 0);

  const productStock = Number(product?.stock ?? 0);
  const variantStock = variant?.stock !== undefined && variant?.stock !== null ? Number(variant.stock) : productStock;
  const isExplicitlyOutOfStock = product?.stockStatus === 'out_of_stock';
  const isInStock = selectedSummary
    ? Boolean(selectedSummary.inStock) && Number(selectedSummary.stock ?? 1) > 0
    : !isExplicitlyOutOfStock && productStock > 0 && variantStock > 0;

  const brandName = getBrandName(product?.brand);

  // Show the selected variant's label, or fall back to default
  const variantLabel = selectedSummary
    ? selectedSummary.packLabel
    : getVariantLabel(variant, product);

  const offerLabel = getOfferLabel(offer);
  const tagLabel = getTagLabel(product);



  const averageRating = Number(product?.averageRating || 0);
  const totalReviews = Number(product?.totalReviews || 0);
  const savingsAmount = mrp > price ? mrp - price : 0;

  const activeVariantId = selectedSummary ? selectedSummary.id : variant?.id;
  const activeCartQty = getItemQuantity(activeVariantId);

  // Inline visible chips: show max 2
  const visibleChips = useMemo(() => {
    if (!showInlineVariants) return [];
    return variantSummaries.slice(0, 2);
  }, [showInlineVariants, variantSummaries]);

  const extraCount = variantCount - 2;

  useEffect(() => {
    setImageFailed(false);
  }, [product?.thumbnail]);

  useEffect(() => {
    return () => {
      if (successTimerRef.current) clearTimeout(successTimerRef.current);
    };
  }, []);

  // If item is removed from cart while the "Added" timer is still running, clear it.
  useEffect(() => {
    if (activeCartQty === 0 && added) {
      setAdded(false);
      if (successTimerRef.current) clearTimeout(successTimerRef.current);
    }
  }, [activeCartQty, added]);

  const showAddedState = () => {
    setAdded(true);
    if (successTimerRef.current) clearTimeout(successTimerRef.current);
    successTimerRef.current = setTimeout(() => setAdded(false), 1800);
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (adding || !isInStock) return;

    // Always add the selected (or default) variant directly
    // Popup is only accessible via "+N more" chip

    // For 2 variants or single variant, use the selected variant
    const addVariant = selectedSummary
      ? { id: selectedSummary.id, price: selectedSummary.price, mrp: selectedSummary.mrp }
      : variant;

    if (!addVariant) return;

    setAdding(true);
    try {
      const result = typeof onAdd === 'function' ? await onAdd(product, addVariant) : true;
      if (result && result.success !== false) showAddedState();
    } catch {
      // Toast already shown by useCart
    } finally {
      setAdding(false);
    }
  };

  const handleWishlist = (e) => {
    e.preventDefault();
    if (typeof onToggleWishlist === 'function') {
      onToggleWishlist(product);
    }
  };

  const handleChipSelect = (chipVariantId, e) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedVariantId(chipVariantId);
  };

  const handleMoreChipClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setModalOpen(true);
  };

  return (
    <>
      <article
        aria-labelledby={titleId}
        className="group relative flex h-full flex-col overflow-hidden bg-[oklch(0.976_0.003_82)] border border-[var(--line)] rounded-[18px] transition-all duration-200 hover:-translate-y-1 hover:border-[var(--line-strong)] hover:shadow-[0_16px_40px_oklch(0.2_0.02_55/0.09)]"
      >
        {/* ── Media zone ── */}
        <a
          href={productHref}
          onClick={handleNav}
          className="relative block aspect-[5/4] sm:aspect-[4/3] w-full shrink-0 overflow-hidden bg-[var(--bg-section-a)]"
          aria-label={`View ${product?.name || 'product'}`}
          tabIndex={-1}
        >
          {product?.thumbnail && !imageFailed ? (
            <Image
              src={product.thumbnail}
              alt={product?.name || 'Product'}
              fill
              unoptimized
              priority={priority}
              loading={priority ? 'eager' : 'lazy'}
              sizes="(max-width: 480px) 50vw, (max-width: 768px) 33vw, 25vw"
              className={`object-cover transition-transform duration-300 group-hover:scale-[1.035] ${!isInStock ? 'opacity-50 grayscale' : ''}`}
              onError={() => setImageFailed(true)}
            />
          ) : (
            <ProductImageFallback />
          )}

          {/* Out of Stock Overlay */}
          {!isInStock && (
            <div className="absolute inset-0 z-10 flex items-center justify-center" style={{ background: 'oklch(0.986 0.006 60 / 0.45)' }}>
              <span
                className="rounded-lg px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest"
                style={{ background: 'var(--bg-surface)', color: 'var(--muted)' }}
              >
                Sold Out
              </span>
            </div>
          )}

          {/* Badges — top left */}
          {discount > 0 && (
            <div className="absolute left-3 top-3 z-20 flex flex-col gap-1 items-start">
              <span className="inline-flex h-6 items-center rounded-lg px-2.5 text-[10px] font-bold tracking-wider uppercase bg-[#D94C3D] text-paper">
                {discount}% off
              </span>
            </div>
          )}
        </a>

        {/* Floating Wishlist Button — top right */}
        <button
          suppressHydrationWarning
          type="button"
          onClick={handleWishlist}
          aria-label={saved ? `Remove ${product?.name} from wishlist` : `Save ${product?.name} to wishlist`}
          className={`absolute right-3 top-3 z-30 flex h-9 w-9 items-center justify-center rounded-full transition-all duration-200 hover:scale-110 active:scale-95 focus-visible:outline-none ${saved
            ? ''
            : 'opacity-100 sm:opacity-0 group-hover:opacity-100 focus-visible:opacity-100'
            }`}
          style={{
            background: saved ? 'var(--bg-surface)' : 'oklch(1 0 0 / 0.9)',
            border: `1px solid ${saved ? 'transparent' : 'oklch(0.88 0.008 60 / 0.8)'}`,
            backdropFilter: 'blur(8px)',
          }}
        >
          <Heart
            size={16}
            strokeWidth={1.5}
            className={`transition-colors duration-300 ${saved ? 'fill-rose-500 text-rose-500' : ''}`}
            style={!saved ? { color: 'var(--ink-2)' } : undefined}
          />
        </button>

        {/* ── Info zone ── */}
        <div className="flex flex-1 flex-col p-2.5 sm:p-4">

          {/* Brand + Rating row */}
          <div className="flex items-center justify-between gap-1 sm:gap-2 mb-0.5 sm:mb-1.5">
            {brandName ? (
              <p className="text-[9.5px] sm:text-[10.5px] font-bold uppercase tracking-[0.14em]" style={{ color: 'var(--muted)' }}>
                {brandName}
              </p>
            ) : (
              <span />
            )}
            {totalReviews > 0 && (
              <div className="flex items-center gap-1">
                <Star size={12} className="fill-[#D35400] text-[#D35400]" />
                <span className="text-[10.5px] sm:text-[11.5px] font-bold" style={{ color: 'var(--ink)' }}>
                  {averageRating.toFixed(1)}
                </span>
                <span className="text-[10.5px] sm:text-[11.5px]" style={{ color: 'var(--muted)' }}>
                  ({reviewFormatter.format(totalReviews)})
                </span>
              </div>
            )}
          </div>

          <a href={productHref} onClick={handleNav} className="group/title block focus-visible:outline-none mb-0.5 sm:mb-1">
            {/* Title — serif, larger */}
            <h3
              id={titleId}
              className="font-display text-[13px] sm:text-[16px] leading-snug tracking-tight line-clamp-2 min-h-[36px] sm:min-h-[44px] transition-colors group-hover/title:text-ink-2"
              style={{ color: 'var(--ink)' }}
            >
              {product?.name || 'Unnamed product'}
            </h3>
          </a>

          {/* ── Variant Chips — always shown ── */}
          <div className="mt-0.5 sm:mt-1 mb-0.5 sm:mb-1 flex flex-wrap items-center gap-1 sm:gap-1.5">
            {showInlineVariants ? (
              <>
                {visibleChips.map((chip) => {
                  const isSelected = chip.id === selectedVariantId;
                  return (
                    <button
                      suppressHydrationWarning
                      key={chip.id}
                      type="button"
                      onClick={(e) => handleChipSelect(chip.id, e)}
                      disabled={!chip.inStock}
                      className={`inline-flex items-center h-[26px] sm:h-[28px] px-2 sm:px-2.5 rounded-lg text-[10px] sm:text-[11px] font-semibold border transition-all duration-150 leading-none whitespace-nowrap ${isSelected
                          ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)] shadow-sm'
                          : chip.inStock
                            ? 'border-[var(--line-strong)] bg-transparent text-[var(--ink-2)] hover:border-[var(--ink)] hover:text-[var(--ink)]'
                            : 'border-[var(--line)] bg-[var(--bg-section-a)] text-[var(--muted)]'
                        } ${!chip.inStock ? 'opacity-50 cursor-not-allowed line-through' : ''}`}
                      aria-label={`Select ${chip.packLabel}`}
                      aria-pressed={isSelected}
                    >
                      {chip.packLabel}
                    </button>
                  );
                })}
                {/* "+N more" badge for 3+ variants */}
                {extraCount > 0 && (
                  <button
                    suppressHydrationWarning
                    type="button"
                    onClick={handleMoreChipClick}
                    className="inline-flex items-center h-[26px] sm:h-[28px] px-2 sm:px-2.5 rounded-lg text-[10px] sm:text-[11px] font-semibold border border-dashed transition-all duration-150 leading-none whitespace-nowrap"
                    style={{
                      borderColor: 'var(--muted)',
                      color: 'var(--muted)',
                      background: 'transparent',
                    }}
                    aria-label={`View ${extraCount} more variant${extraCount > 1 ? 's' : ''}`}
                  >
                    +{extraCount} more
                  </button>
                )}
              </>
            ) : (
              /* Single variant — show as a static chip */
              <span
                className={`inline-flex items-center h-[26px] sm:h-[28px] px-2 sm:px-2.5 rounded-lg text-[10px] sm:text-[11px] font-semibold border leading-none whitespace-nowrap ${!isInStock ? 'opacity-50 line-through' : ''
                  }`}
                style={{
                  borderColor: 'var(--line-strong)',
                  color: 'var(--ink-2)',
                  background: 'transparent',
                }}
              >
                {variantLabel || '500 g'}
              </span>
            )}
          </div>

          {/* Stock label — no variant text, just stock status */}
          <div className="hidden sm:block text-[9.5px] font-semibold uppercase tracking-wider">
            <span className={isInStock ? 'text-[#2E7D32]' : 'text-[#D32F2F]'}>
              {isInStock ? 'IN STOCK' : 'OUT OF STOCK'}
            </span>
          </div>

          {/* ── Price + Action zone ── */}
          <div className="mt-auto pt-1.5 sm:pt-3 flex flex-col gap-1.5 sm:gap-3">
            {/* Price row */}
            <div className="flex flex-wrap items-end justify-between gap-x-1 gap-y-0.5 sm:gap-2">
              <div className="flex items-baseline gap-1.5 sm:gap-2">
                <span className="text-[18px] sm:text-[20px] font-bold leading-none tracking-tight tabular-nums" style={{ color: 'var(--ink)' }}>
                  {formatPrice(price)}
                </span>
                {mrp > price && (
                  <span className="text-[11px] sm:text-[12px] leading-none line-through" style={{ color: 'var(--line-strong)' }}>
                    {formatPrice(mrp)}
                  </span>
                )}
              </div>
              {savingsAmount > 0 && (
                <span className="text-[10px] sm:text-[11px] font-medium text-accent">
                  Save {formatPrice(savingsAmount)}
                </span>
              )}
            </div>

            {/* Action button */}
            {isInStock ? (
              activeCartQty > 0 ? (
                <QuantityControl
                  product={product}
                  variant={selectedSummary || variant}
                  quantity={activeCartQty}
                  onSetQty={onSetQty}
                  updateItemByVariant={updateItemByVariant}
                />
              ) : (
                <button
                  suppressHydrationWarning
                  type="button"
                  onClick={handleAdd}
                  disabled={adding || (!variant && !selectedSummary)}
                  className={`flex w-full h-10 sm:h-11 items-center justify-center gap-1.5 sm:gap-2 rounded-xl text-[12px] sm:text-[13px] font-semibold transition-all duration-200 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink ${added
                    ? 'bg-surface-2 text-ink'
                    : 'bg-ink text-paper hover:bg-ink/90'
                    }`}
                  aria-label={`Add ${product?.name} to cart`}
                >
                  {adding ? (
                    <span className="h-3.5 w-3.5 sm:h-4 sm:w-4 animate-spin rounded-full border-[1.5px] border-current border-r-transparent" />
                  ) : added ? (
                    'Added ✓'
                  ) : (
                    <>
                      <ShoppingCart size={16} className="sm:w-[18px] sm:h-[18px]" strokeWidth={2} />
                      Add to cart
                    </>
                  )}
                </button>
              )
            ) : (
              <div className="flex h-10 sm:h-11 w-full items-center justify-center rounded-xl" style={{ background: 'var(--bg-section-a)' }}>
                <span className="text-[11px] sm:text-[12px] font-medium" style={{ color: 'var(--muted)' }}>Sold Out</span>
              </div>
            )}
          </div>
        </div>
      </article>

      {modalOpen && (
        <VariantSelectModal
          productSlug={product?.slug}
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
        />
      )}
    </>
  );
}
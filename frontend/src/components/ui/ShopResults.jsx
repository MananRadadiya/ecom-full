'use client';

// src/components/ui/ShopResults.jsx
import { useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { LayoutGrid, Rows3, Plus, Search, Minus, Heart, Star, ShoppingBag, ShoppingCart } from 'lucide-react';
import ProductCard, { ProductImageFallback } from '@/components/ui/ProductCard';
import VariantSelectModal from '@/components/ui/VariantSelectModal';
import { useCart } from '@/hooks/useCart';
import { useWishlist } from '@/hooks/useWishlist';
import { formatPrice, calcDiscountPercent } from '@/lib/formatters';

const reviewFormatter = new Intl.NumberFormat('en-IN', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

function ListCardImage({ p, offer }) {
  const [imageFailed, setImageFailed] = useState(false);
  const productStock = Number(p.stock ?? 0);
  const isInStock = p.stockStatus !== 'out_of_stock' && productStock > 0;
  const mrp = Number(p.mrp || p.price);
  const price = Number(p.price);
  const discount = Math.max(0, Number(calcDiscountPercent(mrp, price)) || 0);
  
  if (!p.thumbnail || imageFailed) {
    return <ProductImageFallback />;
  }

  return (
    <Image 
      src={p.thumbnail} 
      alt={p.name} 
      fill 
      className="object-cover sm:object-cover sm:p-0 p-2" 
      sizes="(max-width: 640px) 110px, 220px" 
      onError={() => setImageFailed(true)}
    />
  );
}

/* ── List Card — stateful variant selection ── */
function ListCard({ p, offer, onAdd, onSave, onSetQty, getItemQuantity, wished, setModalProduct }) {
  const variantSummaries = p.variantSummaries || [];
  const variantCount = Number(p.variantCount || 0);
  const hasMultipleVariants = Boolean(p.hasVariants && variantCount > 1);
  const showInlineVariants = hasMultipleVariants && variantSummaries.length > 0;
  const needsPopup = variantCount >= 3;

  const defaultVariantId = p.defaultVariant?.id || variantSummaries[0]?.id || null;
  const [selectedVariantId, setSelectedVariantId] = useState(defaultVariantId);
  


  const selectedSummary = useMemo(() => {
    if (showInlineVariants && selectedVariantId) {
      return variantSummaries.find(v => v.id === selectedVariantId) || null;
    }
    return null;
  }, [showInlineVariants, selectedVariantId, variantSummaries]);

  const variant = p.defaultVariant;
  const visibleChips = useMemo(() => {
    if (!showInlineVariants) return [];
    return variantSummaries.slice(0, 2);
  }, [showInlineVariants, variantSummaries]);
  const extraCount = variantCount - 2;

  const price = selectedSummary
    ? Number(selectedSummary.price)
    : Number(p.defaultVariant?.price ?? p.price);
  const mrp = selectedSummary
    ? Number(selectedSummary.mrp)
    : Number(p.defaultVariant?.mrp ?? p.mrp ?? price);
  const productStock = Number(p.stock ?? 0);
  const variantStock = variant?.stock !== undefined && variant?.stock !== null ? Number(variant.stock) : productStock;
  const inStock = selectedSummary
    ? (Boolean(selectedSummary.inStock) && Number(selectedSummary.stock ?? 1) > 0)
    : (p.stockStatus !== 'out_of_stock' && productStock > 0 && variantStock > 0);
  const discount = calcDiscountPercent(mrp, price);
  const savingsAmount = mrp > price ? mrp - price : 0;

  const activeVariantId = selectedSummary ? selectedSummary.id : variant?.id;
  const cartQty = getItemQuantity(activeVariantId);

  const variantLabel = selectedSummary
    ? selectedSummary.packLabel
    : (variant?.packLabel || p.unit || '');

  const averageRating = Number(p.averageRating || 0);
  const totalReviews = Number(p.totalReviews || 0);
  const brandName = typeof p.brand === 'object' ? p.brand?.name : p.brand;
  const tagLabel = p.isOrganic ? 'Organic' : p.isFeatured ? 'Featured' : '';

  const handleAddClick = async (e) => {
    e.preventDefault();
    if (!inStock) return;
    // Always add the selected (or default) variant directly
    // Popup is only accessible via "+N more" chip
    const addVariant = selectedSummary
      ? { id: selectedSummary.id, price: selectedSummary.price, mrp: selectedSummary.mrp }
      : variant;
    if (addVariant && typeof onAdd === 'function') {
      try {
        await onAdd(p, addVariant);
      } catch {
        // toast handled
      }
    }
  };

  return (
    <article className="group relative flex flex-row gap-4 py-4 border-0 border-b border-[var(--line-strong)] rounded-none bg-transparent min-h-0 shadow-none sm:grid sm:grid-cols-[160px_minmax(0,1fr)_180px] lg:grid-cols-[220px_minmax(0,1fr)_200px] sm:min-h-[180px] lg:min-h-[220px] sm:bg-[oklch(0.976_0.003_82)] sm:border sm:border-[var(--line)] sm:rounded-[18px] sm:overflow-hidden sm:p-0 sm:transition-all sm:duration-200 sm:hover:-translate-y-0.5 sm:hover:border-[var(--line-strong)] sm:hover:shadow-[0_12px_32px_oklch(0.2_0.02_55/0.08)]">
      {/* Media */}
      <Link
        href={`/product/${p.slug}`}
        className="w-[110px] h-[110px] shrink-0 rounded-lg border border-[var(--line-light,oklch(0.92_0.01_60))] bg-transparent flex items-center justify-center relative overflow-visible sm:w-auto sm:h-auto sm:rounded-none sm:border-0 sm:overflow-hidden sm:bg-[var(--bg-section-a)] sm:block [&_img]:transition-transform [&_img]:duration-300 sm:group-hover:[&_img]:scale-[1.035]"
      >
        <ListCardImage p={p} offer={offer} />
        {/* Out of stock overlay */}
        {!inStock && (
          <div className="absolute inset-0 z-[5] flex items-center justify-center" style={{ background: 'oklch(0.986 0.006 60 / 0.45)' }}>
            <span className="rounded-lg px-2.5 py-1 text-[9px] font-bold uppercase tracking-widest" style={{ background: 'var(--bg-surface)', color: 'var(--muted)' }}>
              Sold Out
            </span>
          </div>
        )}
        {/* Badges */}
        {discount > 0 && (
          <div className="hidden sm:flex absolute left-3 top-3 z-10 flex-col gap-1 items-start">
            <span className="rounded-lg px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-paper bg-[#D94C3D]">
              {discount}% off
            </span>
          </div>
        )}
        {/* Mobile Rating Badge */}
        <div className="sm:hidden absolute -bottom-2.5 left-2 z-10 rounded-[6px] px-1.5 py-0.5 text-[10px] font-bold flex items-center gap-1 shadow-sm border border-line bg-paper text-ink">
          <Star size={10} className="fill-accent text-accent" />
          <span>{averageRating > 0 ? averageRating.toFixed(1) : '0'}</span>
          <span className="w-[1px] h-2 bg-line mx-0.5" />
          <span className="text-muted">{totalReviews}</span>
        </div>
      </Link>

      {/* Info */}
      <div className="flex-1 p-0 flex flex-col justify-start relative sm:p-4 lg:p-6 sm:justify-center">
        {/* MOBILE Wishlist */}
        <button
          suppressHydrationWarning
          type="button"
          onClick={(e) => { e.preventDefault(); onSave(p); }}
          className="sm:hidden absolute top-0 right-0 p-1"
        >
          <Heart size={20} strokeWidth={2} className={wished ? 'fill-rose-500 text-rose-500' : 'text-ink'} />
        </button>

        {/* Desktop Tag + Rating */}
        <div className="hidden sm:flex items-center gap-3 mb-2.5">
          {tagLabel && (
            <span className="rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider" style={{ background: 'oklch(0.94 0.03 140)', color: 'oklch(0.38 0.06 145)' }}>
              {tagLabel}
            </span>
          )}
          {totalReviews > 0 && (
            <div className="flex items-center gap-1 text-[12px]">
              <Star size={13} className="fill-accent text-accent" />
              <span className="font-medium" style={{ color: 'var(--ink)' }}>{averageRating.toFixed(1)}</span>
              <span style={{ color: 'var(--muted)' }}>({reviewFormatter.format(totalReviews)})</span>
            </div>
          )}
        </div>

        {/* Brand */}
        {brandName && (
          <p className="text-[11px] sm:text-[10px] sm:font-bold sm:uppercase tracking-normal sm:tracking-[0.14em] mb-0.5 sm:mb-1 pr-8" style={{ color: 'var(--muted)' }}>
            {brandName}
          </p>
        )}

        {/* Title */}
        <Link href={`/product/${p.slug}`} className="font-display text-[14px] sm:text-lg leading-snug tracking-tight hover:text-accent transition-colors line-clamp-2 pr-8" style={{ color: 'var(--ink)' }}>
          {p.name}
        </Link>

        {/* ── Variant Chips ── */}
        <div className="mt-1 sm:mt-2 flex flex-wrap items-center gap-1 sm:gap-1.5">
          {showInlineVariants ? (
            <>
              {visibleChips.map((chip) => {
                const isSelected = chip.id === selectedVariantId;
                return (
                  <button
                    suppressHydrationWarning
                    key={chip.id}
                    type="button"
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); setSelectedVariantId(chip.id); }}
                    disabled={!chip.inStock}
                    className={`inline-flex items-center h-[24px] sm:h-[28px] px-2 sm:px-2.5 rounded-lg text-[10px] sm:text-[11px] font-semibold border transition-all duration-150 leading-none whitespace-nowrap ${
                      isSelected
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
              {extraCount > 0 && (
                <button
                  suppressHydrationWarning
                  type="button"
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); setModalProduct(p); }}
                  className="inline-flex items-center h-[24px] sm:h-[28px] px-2 sm:px-2.5 rounded-lg text-[10px] sm:text-[11px] font-semibold border border-dashed transition-all duration-150 leading-none whitespace-nowrap"
                  style={{ borderColor: 'var(--muted)', color: 'var(--muted)', background: 'transparent' }}
                  aria-label={`View ${extraCount} more variant${extraCount > 1 ? 's' : ''}`}
                >
                  +{extraCount} more
                </button>
              )}
            </>
          ) : (
            <span
              className={`inline-flex items-center h-[24px] sm:h-[28px] px-2 sm:px-2.5 rounded-lg text-[10px] sm:text-[11px] font-semibold border leading-none whitespace-nowrap ${!inStock ? 'opacity-50 line-through' : ''}`}
              style={{ borderColor: 'var(--line-strong)', color: 'var(--ink-2)', background: 'transparent' }}
            >
              {variantLabel || '500 g'}
            </span>
          )}
          {/* Stock status — desktop only */}
          <span className={`hidden sm:inline-block text-[9.5px] font-semibold tracking-wide uppercase ml-1 ${inStock ? 'text-[#2E7D32]' : 'text-[#D32F2F]'}`}>
            {inStock
              ? (p.stockStatus === 'low_stock' ? `Only ${p.stock} left` : 'IN STOCK')
              : 'OUT OF STOCK'
            }
          </span>
        </div>

        {/* Price */}
        <div className="mt-1 sm:mt-3 flex flex-wrap items-end gap-3 pr-[90px] sm:pr-0 min-h-[32px]">
          <div className="flex flex-wrap items-baseline gap-1.5 sm:gap-2">
            <span className="text-[15px] sm:text-xl font-bold tabular-nums" style={{ color: 'var(--ink)' }}>{formatPrice(price)}</span>
            {mrp > price && <span className="text-[11px] sm:text-[12px] line-through" style={{ color: 'var(--muted)' }}>{formatPrice(mrp)}</span>}
            <span className="sm:hidden text-[10px] text-accent font-medium">
              {discount > 0 && `${discount}% OFF`}
            </span>
          </div>
          {savingsAmount > 0 && (
            <span className="hidden sm:inline-block text-[11px] font-medium text-accent mb-0.5">Save {formatPrice(savingsAmount)}</span>
          )}
        </div>

        {/* MOBILE ADD Button (Bottom Right) */}
        <div className="sm:hidden absolute bottom-0 right-0 w-[85px]">
          {inStock && activeVariantId ? (
            cartQty > 0 ? (
              <div className="flex h-8 w-full items-center justify-between overflow-hidden rounded-xl border border-ink bg-paper">
                <button
                  suppressHydrationWarning
                  className="flex h-full w-7 items-center justify-center transition-colors hover:bg-surface-2 text-ink shrink-0"
                  onClick={(e) => { e.preventDefault(); onSetQty(p.id, activeVariantId, cartQty - 1); }}
                >
                  <Minus size={14} strokeWidth={2} />
                </button>
                <div className="flex-1 bg-ink text-paper h-full flex items-center justify-center text-[13px] font-bold tabular-nums">{cartQty}</div>
                <button
                  suppressHydrationWarning
                  className="flex h-full w-7 items-center justify-center transition-colors hover:bg-surface-2 text-ink shrink-0"
                  onClick={(e) => { e.preventDefault(); onSetQty(p.id, activeVariantId, cartQty + 1); }}
                >
                  <Plus size={14} strokeWidth={2} />
                </button>
              </div>
            ) : (
              <button
                suppressHydrationWarning
                onClick={handleAddClick}
                className="flex w-full h-8 items-center justify-center rounded-xl text-[12px] font-bold bg-ink text-paper transition-all active:scale-[0.97] hover:bg-accent"
              >
                {needsPopup ? 'Select' : 'Add'}
              </button>
            )
          ) : (
            <div className="flex w-full h-8 items-center justify-center rounded-xl bg-section-a">
              <span className="text-[11px] font-bold text-muted">SOLD OUT</span>
            </div>
          )}
        </div>
      </div>

      {/* Desktop Actions */}
      <div className="hidden sm:flex flex-col justify-center gap-3 p-4 lg:p-6 border-l border-[var(--line)]">
        {/* Wishlist */}
        <button
          suppressHydrationWarning
          type="button"
          onClick={(e) => { e.preventDefault(); onSave(p); }}
          aria-label={wished ? `Remove ${p.name} from wishlist` : `Save ${p.name} to wishlist`}
          className="flex h-9 w-9 items-center justify-center rounded-full transition-all duration-200 hover:scale-110 active:scale-95 self-end"
          style={{
            background: wished ? 'var(--accent-wash)' : 'var(--bg-section-a)',
            border: `1px solid ${wished ? 'transparent' : 'var(--line)'}`,
          }}
        >
          <Heart
            size={15}
            strokeWidth={1.5}
            className={`transition-colors ${wished ? 'fill-rose-500 text-rose-500' : ''}`}
            style={!wished ? { color: 'var(--muted)' } : undefined}
          />
        </button>

        {/* Add to Cart */}
        <div className="w-full mt-auto">
          {inStock && activeVariantId ? (
            cartQty > 0 ? (
              <div className="grid h-11 grid-cols-[44px_1fr_44px] overflow-hidden rounded-xl border" style={{ borderColor: 'var(--ink)' }}>
                <button
                  suppressHydrationWarning
                  className="grid place-items-center transition-colors hover:bg-surface-2"
                  style={{ color: 'var(--ink)' }}
                  onClick={(e) => { e.preventDefault(); onSetQty(p.id, activeVariantId, cartQty - 1); }}
                  aria-label="Decrease quantity"
                >
                  <Minus size={15} strokeWidth={1.5} />
                </button>
                <div className="grid place-items-center bg-ink text-paper text-[13px] font-bold tabular-nums">{cartQty}</div>
                <button
                  suppressHydrationWarning
                  className="grid place-items-center transition-colors hover:bg-surface-2"
                  style={{ color: 'var(--ink)' }}
                  onClick={(e) => { e.preventDefault(); onSetQty(p.id, activeVariantId, cartQty + 1); }}
                  aria-label="Increase quantity"
                >
                  <Plus size={15} strokeWidth={1.5} />
                </button>
              </div>
            ) : (
              <button
                suppressHydrationWarning
                onClick={handleAddClick}
                className="flex w-full h-11 items-center justify-center gap-2 rounded-xl text-[13px] font-semibold bg-ink text-paper transition-all active:scale-[0.97] hover:bg-accent"
              >
                <ShoppingCart size={16} strokeWidth={1.5} />
                Add to cart
              </button>
            )
          ) : (
            <div className="flex w-full h-11 items-center justify-center rounded-xl" style={{ background: 'var(--bg-section-a)' }}>
              <span className="text-[12px] font-medium" style={{ color: 'var(--muted)' }}>Sold Out</span>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

export default function ShopResults({
  products = [],
  totalCount = 0,
  offer = null,
  mobileFilters,
  sortControls,
}) {
  const [view, setView] = useState(() => {
    if (typeof window === 'undefined') return 'grid';
    return localStorage.getItem('gh_shop_view') || 'grid';
  });
  const [modalProduct, setModalProduct] = useState(null);
  const { addItem, getItemQuantity, updateItemByVariant } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();

  const setAndStore = (v) => {
    setView(v);
    try { localStorage.setItem('gh_shop_view', v); } catch { /* ignore */ }
  };

  const handleAdd = (product, variant) => {
    if (!variant) return;
    return addItem(product.id, 1, variant.id);
  };
  const handleSave = (p) => toggleWishlist(p.id);

  if (!products || products.length === 0) {
    return (
      <>
        {/* Toolbar even on empty state */}
        <div className="bg-[oklch(0.976_0.003_82)] border border-[var(--line)] rounded-2xl p-2.5 sm:px-3.5 shadow-[0_10px_28px_oklch(0.2_0.01_55/0.07)] flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-3">
          <div className="flex items-center gap-1.5 h-10 px-3.5 rounded-[10px] bg-[var(--bg-section-a)] text-[13px] text-muted">
            <span>Showing</span>
            <strong className="text-ink font-semibold">0 products</strong>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed py-20 px-6 text-center" style={{ borderColor: 'var(--line)', background: 'var(--bg-surface)' }}>
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full mb-5" style={{ background: 'var(--bg-section-a)' }}>
            <Search size={24} className="text-muted" strokeWidth={1.5} />
          </div>
          <h3 className="font-display text-2xl tracking-tight">No products match these filters.</h3>
          <p className="mt-2 text-sm leading-relaxed max-w-md" style={{ color: 'var(--muted)' }}>Try removing one or more filters to discover more fresh picks.</p>
          <Link href="/shop" className="btn btn-primary mt-6 rounded-xl h-11 px-6 text-sm">Clear filters</Link>
        </div>
      </>
    );
  }

  return (
    <div>
      {/* ── Floating Toolbar — Full width above grid ── */}
      <div className="bg-[oklch(0.976_0.003_82)] border border-[var(--line)] rounded-2xl p-3 sm:px-4 sm:py-3.5 shadow-[0_10px_28px_oklch(0.2_0.01_55/0.07)] flex flex-col sm:flex-row items-stretch sm:items-center justify-between mb-6 gap-3.5 sm:gap-4">
        {/* Mobile Row 1 / Desktop Left */}
        <div className="flex items-center justify-between w-full sm:w-auto gap-3">
          <div className="flex items-center gap-1.5 h-10 px-3.5 rounded-xl bg-surface-2 border border-line/50">
            <span className="text-[13px] text-muted">Showing</span>
            <strong className="text-[13px] text-ink font-semibold">{totalCount || products.length} products</strong>
          </div>
          <div className="block lg:hidden">
            {mobileFilters}
          </div>
        </div>

        {/* Mobile Row 2 / Desktop Right */}
        <div className="flex items-center justify-between w-full sm:w-auto sm:gap-3 flex-1 gap-2.5">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            {sortControls}
          </div>

          <div className="flex h-10 overflow-hidden rounded-[10px] border border-[var(--line)] bg-[var(--bg-surface)] shrink-0">
            <button
              suppressHydrationWarning
              onClick={() => setAndStore('grid')}
              aria-label="Grid view"
              aria-pressed={view === 'grid'}
              className={`w-10 grid place-items-center transition-all duration-150 cursor-pointer border-0 ${
                view === 'grid'
                  ? 'bg-ink text-paper'
                  : 'bg-transparent text-muted hover:bg-[var(--bg-section-a)] hover:text-ink'
              }`}
            >
              <LayoutGrid size={16} strokeWidth={1.5} />
            </button>
            <button
              suppressHydrationWarning
              onClick={() => setAndStore('list')}
              aria-label="List view"
              aria-pressed={view === 'list'}
              className={`w-10 grid place-items-center transition-all duration-150 cursor-pointer border-0 ${
                view === 'list'
                  ? 'bg-ink text-paper'
                  : 'bg-transparent text-muted hover:bg-[var(--bg-section-a)] hover:text-ink'
              }`}
            >
              <Rows3 size={16} strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </div>

      {/* ── Product Grid ── */}
      {view === 'grid' ? (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
          {products.map((p, i) => (
            <ProductCard
              key={p.id}
              product={p}
              offer={offer}
              onAdd={handleAdd}
              onSetQty={(product, qty, variant) => {
                if (!variant) return;
                updateItemByVariant(product.id, variant.id, qty);
              }}
              cartQty={getItemQuantity(p.defaultVariant?.id)}
              onToggleWishlist={handleSave}
              saved={isInWishlist(p.id)}
              priority={i < 4}
            />
          ))}
        </div>
      ) : (
        /* ── Premium List View ── */
        <div className="flex flex-col gap-4">
          {products.map((p) => (
            <ListCard
              key={p.id}
              p={p}
              offer={offer}
              onAdd={handleAdd}
              onSave={handleSave}
              onSetQty={(productId, variantId, qty) => updateItemByVariant(productId, variantId, qty)}
              getItemQuantity={getItemQuantity}
              wished={isInWishlist(p.id)}
              setModalProduct={setModalProduct}
            />
          ))}
        </div>
      )}

      <VariantSelectModal
        productSlug={modalProduct?.slug}
        isOpen={!!modalProduct}
        onClose={() => setModalProduct(null)}
      />
    </div>
  );
}
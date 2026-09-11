'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Zap, ShoppingCart, ChevronLeft, ChevronRight, Flame, Tag, ShieldCheck, Truck, RotateCcw } from 'lucide-react';
import { useOffers } from '@/hooks/useOffers';
import offerService from '@/services/offerService';
import { useCart } from '@/hooks/useCart';
import { calcDiscountPercent, formatPrice } from '@/lib/formatters';
import ConfirmModal from './ConfirmModal';
import useDragScroll from '@/hooks/useDragScroll';

/* ── Isolated Countdown Component ── */
function CountdownTimer({ endDate, onExpire }) {
  const [ms, setMs] = useState(() => (endDate ? new Date(endDate) - new Date() : 0));

  useEffect(() => {
    if (!endDate) return undefined;

    // Check initially
    if (new Date(endDate) - new Date() <= 0) {
      if (onExpire) onExpire();
      return undefined;
    }

    const id = setInterval(() => {
      const remaining = new Date(endDate) - new Date();
      if (remaining <= 0) {
        clearInterval(id);
        setMs(0);
        if (onExpire) onExpire();
      } else {
        setMs(remaining);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [endDate, onExpire]);

  if (ms <= 0) return null;

  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);

  return (
    <div className="flex gap-2.5 mb-4">
      {[
        [pad(h), 'HRS'],
        [pad(m), 'MIN'],
        [pad(s), 'SEC'],
      ].map(([v, label]) => (
        <div key={label} className="bg-[oklch(0.26_0.014_50)] border border-[oklch(0.34_0.012_50_/_0.5)] rounded-[10px] py-2.5 px-3.5 text-center min-w-[56px]">
          <div className="text-[22px] font-extrabold text-[oklch(0.96_0.005_80)] tracking-[-0.03em] tabular-nums leading-none">{v}</div>
          <div className="text-[9px] font-semibold tracking-[0.12em] uppercase text-[oklch(0.50_0.008_55)] mt-1">{label}</div>
        </div>
      ))}
    </div>
  );
}

const pad = (n) => String(n).padStart(2, '0');


/* ── Mini Product Card for Flash Sale ── */
function FlashProductCard({ product, onAdd, adding, addedId }) {
  const variants = product?.variants || [];
  const defaultVar = product?.defaultVariant || variants[0] || null;
  const [selectedVariant, setSelectedVariant] = useState(defaultVar);

  useEffect(() => {
    setSelectedVariant(product?.defaultVariant || product?.variants?.[0] || null);
  }, [product]);

  const activeVariant = selectedVariant || defaultVar;
  const price = Number(activeVariant?.price ?? product?.price ?? 0);
  const mrp = Number(activeVariant?.mrp ?? product?.mrp ?? price);
  const discount = Math.max(0, Number(calcDiscountPercent(mrp, price)) || 0);
  const productStock = Number(product?.stock ?? 0);
  const variantStock = activeVariant?.stock !== undefined && activeVariant?.stock !== null ? Number(activeVariant.stock) : productStock;
  const isInStock = product?.stockStatus !== 'out_of_stock' && productStock > 0 && (activeVariant ? variantStock > 0 : true);
  const isAdded = addedId === product?.id;
  const [imgError, setImgError] = useState(false);
  const router = useRouter();
  
  const productUrl = product?.slug ? `/product/${encodeURIComponent(product.slug)}` : '#';

  const handleNav = (e) => {
    if (productUrl !== '#') {
      e.preventDefault();
      router.push(productUrl);
    }
  };

  const variantLabel =
    activeVariant?.pack_label ||
    activeVariant?.packLabel ||
    activeVariant?.name ||
    product?.packLabel ||
    product?.unit ||
    '';

  return (
    <div className="group shrink-0 w-[160px] sm:w-[176px] rounded-[14px] bg-[oklch(0.25_0.014_48)] border border-[oklch(0.32_0.012_50_/_0.6)] overflow-hidden relative transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] [scroll-snap-align:start] hover:-translate-y-1 hover:border-[oklch(0.42_0.014_50_/_0.8)] hover:shadow-[0_12px_32px_oklch(0_0_0_/_0.4)]">
      {/* Discount badge */}
      {discount > 0 && (
        <div className="absolute top-2.5 left-2.5 z-[5] py-0.5 px-2 rounded-lg text-[10px] font-bold tracking-[0.02em] bg-[oklch(0.55_0.2_30)] text-white">
          -{discount}%
        </div>
      )}

      {/* Image */}
      <a
        href={productUrl}
        onClick={handleNav}
        className="block relative aspect-square overflow-hidden bg-[oklch(0.30_0.012_55)]"
      >
        {product?.thumbnail && !imgError ? (
          <Image
            src={product.thumbnail}
            alt={product?.name || 'Product'}
            fill
            unoptimized
            sizes="180px"
            className="object-cover transition-transform duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-106"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="flex items-center justify-center w-full h-full text-[oklch(0.45_0.008_55)]">
            <ShoppingCart size={24} strokeWidth={1.5} />
          </div>
        )}
      </a>

      {/* Info */}
      <div className="p-3 flex flex-col gap-1">
        <a
          href={productUrl}
          onClick={handleNav}
          className="text-[12.5px] font-semibold text-[oklch(0.90_0.005_80)] hover:text-[oklch(0.96_0.005_80)] leading-[1.35] line-clamp-2 min-h-[34px] transition-colors duration-200"
          title={product?.name}
        >
          {product?.name || 'Product'}
        </a>

        {/* Variant chips if multiple, else label */}
        {variants.length > 1 ? (
          <div className="flex items-center gap-1 overflow-x-auto py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {variants.map(v => {
              const isSelected = activeVariant?.id === v.id;
              const vLabel = v.pack_label || v.packLabel || v.name;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setSelectedVariant(v);
                  }}
                  className={`shrink-0 text-[10px] font-semibold py-0.5 px-1.5 rounded-md leading-tight transition-all duration-150 cursor-pointer ${
                    isSelected
                      ? 'bg-[#ea580c] border border-[#f97316] text-white shadow-[0_1px_4px_rgba(234,88,12,0.4)]'
                      : 'bg-[oklch(0.30_0.012_50)] border border-[oklch(0.38_0.012_50_/_0.7)] text-[oklch(0.80_0.005_80)] hover:bg-[oklch(0.36_0.015_50)] hover:text-white hover:border-[oklch(0.50_0.015_50)]'
                  }`}
                  title={`${vLabel} — ₹${v.price}`}
                >
                  {vLabel}
                </button>
              );
            })}
          </div>
        ) : (
          variantLabel && (
            <span className="text-[10.5px] text-[oklch(0.55_0.008_55)]">{variantLabel}</span>
          )
        )}

        {/* Price row */}
        <div className="flex items-baseline gap-1.5 mt-1">
          <span className="text-base font-bold text-[oklch(0.78_0.14_55)] tabular-nums tracking-[-0.02em]">{formatPrice(price)}</span>
          {mrp > price && (
            <span className="text-[11px] text-[oklch(0.50_0.008_55)] line-through tabular-nums">{formatPrice(mrp)}</span>
          )}
        </div>

        {/* Add button */}
        {isInStock ? (
          <button
            type="button"
            onClick={() => onAdd(product, activeVariant)}
            disabled={adding || !activeVariant}
            className={`flex items-center justify-center gap-1.25 w-full h-[34px] mt-2 rounded-[9px] text-xs font-semibold cursor-pointer transition-all duration-200 active:scale-96 ${
              isAdded
                ? 'bg-[oklch(0.35_0.08_145_/_0.3)] border border-[oklch(0.55_0.12_145_/_0.4)] text-[oklch(0.75_0.12_145)]'
                : 'bg-[oklch(0.32_0.012_50)] border border-[oklch(0.40_0.010_50_/_0.5)] text-[oklch(0.88_0.005_80)] hover:bg-[oklch(0.38_0.015_50)] hover:border-[oklch(0.50_0.012_50_/_0.6)] hover:text-[oklch(0.96_0.005_80)]'
            }`}
          >
            {adding ? (
              <span className="inline-block w-3.5 h-3.5 border-2 border-[oklch(0.50_0.008_55)] border-t-[oklch(0.88_0.005_80)] rounded-full animate-spin" />
            ) : isAdded ? (
              'Added ✓'
            ) : (
              <>
                <ShoppingCart size={14} strokeWidth={2} />
                Add
              </>
            )}
          </button>
        ) : (
          <div className="flex items-center justify-center h-[34px] mt-2 rounded-[9px] text-[11px] font-semibold text-[oklch(0.50_0.008_55)] bg-[oklch(0.24_0.010_50)]">Sold Out</div>
        )}
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════
   FlashSaleSection — Premium dark-themed section
   ════════════════════════════════════════════════════ */
export default function FlashSaleSection() {
  const { flashSales, loading: offersLoading, refresh } = useOffers();
  const { addItem } = useCart();

  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [addingId, setAddingId] = useState(null);
  const [addedId, setAddedId] = useState(null);
  const [isHovered, setIsHovered] = useState(false);
  const [showExpireModal, setShowExpireModal] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const addedTimer = useRef(null);
  const sectionRef = useRef(null);

  // Pause scroll when off-screen
  useEffect(() => {
    if (!sectionRef.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { threshold: 0 }
    );
    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  // Soonest-ending active flash sale
  const sale = [...flashSales].sort(
    (a, b) => new Date(a.endDate) - new Date(b.endDate)
  )[0] || null;

  // Fetch products when we have a sale
  useEffect(() => {
    if (!sale?.id) return;
    let cancelled = false;
    setProductsLoading(true);
    offerService
      .getFlashSaleProducts(sale.id, 10)
      .then((res) => {
        if (!cancelled) setProducts(res.data || []);
      })
      .catch(() => {
        if (!cancelled) setProducts([]);
      })
      .finally(() => {
        if (!cancelled) setProductsLoading(false);
      });
    return () => { cancelled = true; };
  }, [sale?.id]);

  // Cleanup timer
  useEffect(() => {
    return () => {
      if (addedTimer.current) clearTimeout(addedTimer.current);
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    };
  }, []);

  const handleAdd = useCallback(async (product, variant) => {
    if (!variant || addingId) return;
    setAddingId(product.id);
    try {
      const res = await addItem(product.id, 1, variant.id);
      if (res && res.success !== false) {
        setAddedId(product.id);
        if (addedTimer.current) clearTimeout(addedTimer.current);
        addedTimer.current = setTimeout(() => setAddedId(null), 1800);
      }
    } catch {
      // Toast already shown by useCart
    } finally {
      setAddingId(null);
    }
  }, [addItem, addingId]);

  const resumeTimerRef = useRef(null);
  const pauseAutoScroll = useCallback(() => {
    setIsHovered(true);
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
  }, []);

  const resumeAutoScroll = useCallback(() => {
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = setTimeout(() => setIsHovered(false), 3500);
  }, []);

  // Hand drag-to-scroll hook for touch and mouse
  const { scrollRef } = useDragScroll({
    onDragStart: pauseAutoScroll,
    onDragEnd: resumeAutoScroll,
  });

  // Scroll handlers
  const scroll = (dir) => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: dir === 'left' ? -180 : 180, behavior: 'smooth' });
    }
  };

  const infiniteProducts = products.length > 3
    ? [...products, ...products, ...products, ...products]
    : products;

  // Auto-scroll infinite loop
  useEffect(() => {
    if (products.length <= 3 || isHovered || !isVisible) return;

    const timer = setInterval(() => {
      if (scrollRef.current) {
        const { scrollLeft, scrollWidth } = scrollRef.current;
        const setWidth = scrollWidth / 4;

        if (scrollLeft >= setWidth) {
          scrollRef.current.style.scrollBehavior = 'auto';
          scrollRef.current.scrollLeft = scrollLeft - setWidth;
          // force layout to apply instant jump before smooth scrolling again
          void scrollRef.current.offsetHeight;
          scrollRef.current.style.scrollBehavior = 'smooth';
        }
        scrollRef.current.scrollBy({ left: 174, behavior: 'smooth' });
      }
    }, 2500); // Scroll every 2.5 seconds

    return () => clearInterval(timer);
  }, [products.length, isHovered, isVisible]);

  if (offersLoading || !sale || (!productsLoading && products.length === 0)) return null;

  const headline =
    sale.discountType === 'flat' && sale.discountValue
      ? `Flat ₹${sale.discountValue} off`
      : sale.discountValue
        ? `Save up to ${sale.discountValue}%`
        : 'Limited-time deals';

  return (
    <section className="relative z-10 bg-transparent pt-[clamp(20px,4vw,48px)] pb-[clamp(24px,4vw,56px)]" ref={sectionRef}>
      <div className="container">
        <div className="flex flex-col md:flex-row rounded-t-[20px] overflow-clip bg-[oklch(0.23_0.018_44)] shadow-[0_24px_80px_oklch(0.1_0.02_45_/_0.30),inset_0_1px_0_oklch(0.35_0.015_50_/_0.3)]">
          {/* ── Left: Sale info + Countdown ── */}
          <div className="shrink-0 p-8 px-7 md:w-[300px] md:p-10 md:px-9 lg:w-[340px] lg:p-12 lg:px-11 flex flex-col justify-center relative z-[2]">
            {/* Label */}
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.12em] uppercase text-[oklch(0.78_0.14_55)] mb-4">
              <Zap size={14} fill="currentColor" />
              FLASH SALE
            </span>

            {/* Title */}
            <h2 className="font-display text-[clamp(1.5rem,2.5vw,2rem)] font-bold text-[oklch(0.96_0.005_80)] tracking-[-0.025em] leading-[1.15] mb-2">{sale.title}</h2>

            {/* Description */}
            <p className="text-[13px] leading-[1.5] text-[oklch(0.62_0.008_55)] mb-5 max-w-[28ch]">
              {sale.description || headline}
            </p>

            {/* Countdown */}
            <CountdownTimer
              endDate={sale.endDate}
              onExpire={() => {
                setShowExpireModal(true);
              }}
            />

            {/* Urgency */}
            <p className="flex items-center gap-1.5 text-xs font-medium text-[oklch(0.72_0.12_55)] mb-5">
              <Flame size={14} className="text-[oklch(0.70_0.18_40)] animate-flash-pulse" />
              Hurry up! Limited time offer.
            </p>

            {/* CTA */}
            <Link href="/offers" className="inline-flex items-center gap-2 h-11 px-6 rounded-xl text-sm font-semibold bg-[oklch(0.96_0.005_80)] text-[oklch(0.195_0.018_45)] transition-all duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] w-fit tracking-[-0.01em] hover:bg-[oklch(0.92_0.008_75)] hover:-translate-y-px hover:shadow-[0_6px_20px_oklch(0_0_0_/_0.3)] active:scale-97">
              Shop the sale →
            </Link>
          </div>

          {/* ── Right: Product cards rail ── */}
          <div
            className="flex-1 relative min-w-0 overflow-visible pt-1 px-4 pb-6 md:pt-7 md:px-5 md:pb-5"
            onMouseEnter={pauseAutoScroll}
            onMouseLeave={resumeAutoScroll}
            onTouchStart={pauseAutoScroll}
            onTouchEnd={resumeAutoScroll}
          >
            {/* View all link */}
            <div className="flex items-center justify-end mb-2 sm:mb-0">
              <Link href="/offers" className="inline-flex items-center text-[13px] font-semibold text-[oklch(0.78_0.14_55)] hover:text-[oklch(0.88_0.10_55)] transition-colors duration-200 z-[5] mb-0 pr-1">
                View all →
              </Link>
            </div>

            {/* Floating scroll arrows */}
            {products.length > 2 && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    pauseAutoScroll();
                    scroll('left');
                    resumeAutoScroll();
                  }}
                  className="hidden md:flex absolute top-[55%] -translate-y-1/2 left-1 md:left-2 z-[25] w-[38px] h-[38px] rounded-full bg-[oklch(0.26_0.014_48_/_0.95)] border border-[oklch(0.42_0.012_50_/_0.7)] text-[oklch(0.92_0.005_80)] items-center justify-center cursor-pointer transition-all duration-200 pointer-events-auto isolate shadow-[0_4px_14px_rgba(0,0,0,0.45)] hover:bg-[oklch(0.38_0.014_50)] hover:-translate-y-1/2 hover:scale-110 hover:shadow-[0_6px_20px_oklch(0_0_0_/_0.5)] active:-translate-y-1/2 active:scale-95"
                  aria-label="Scroll left"
                >
                  <ChevronLeft size={18} strokeWidth={2} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    pauseAutoScroll();
                    scroll('right');
                    resumeAutoScroll();
                  }}
                  className="hidden md:flex absolute top-[55%] -translate-y-1/2 right-1 md:right-2 z-[25] w-[38px] h-[38px] rounded-full bg-[oklch(0.26_0.014_48_/_0.95)] border border-[oklch(0.42_0.012_50_/_0.7)] text-[oklch(0.92_0.005_80)] items-center justify-center cursor-pointer transition-all duration-200 pointer-events-auto isolate shadow-[0_4px_14px_rgba(0,0,0,0.45)] hover:bg-[oklch(0.38_0.014_50)] hover:-translate-y-1/2 hover:scale-110 hover:shadow-[0_6px_20px_oklch(0_0_0_/_0.5)] active:-translate-y-1/2 active:scale-95"
                  aria-label="Scroll right"
                >
                  <ChevronRight size={18} strokeWidth={2} />
                </button>
              </>
            )}

            {/* Products rail */}
            <div
              className="flex gap-3.5 overflow-x-auto overflow-y-hidden pt-1 px-1 pb-3.5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden [scroll-snap-type:x_proximity] relative z-[1] [-webkit-overflow-scrolling:touch] touch-auto cursor-grab select-none [&_img]:select-none [&_a]:select-none"
              ref={scrollRef}
              onTouchStart={pauseAutoScroll}
              onTouchEnd={resumeAutoScroll}
            >
              {productsLoading
                ? Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="shrink-0 w-[160px] sm:w-[176px] rounded-[14px] bg-[oklch(0.25_0.014_48)] border border-[oklch(0.32_0.012_50_/_0.6)] overflow-hidden pointer-events-none">
                    <div className="block aspect-square bg-[linear-gradient(110deg,oklch(0.28_0.012_50)_30%,oklch(0.34_0.010_50)_50%,oklch(0.28_0.012_50)_70%)] [background-size:200%_100%] animate-shimmer" />
                    <div className="p-3 flex flex-col gap-1">
                      <div className="h-3 rounded bg-[linear-gradient(110deg,oklch(0.28_0.012_50)_30%,oklch(0.34_0.010_50)_50%,oklch(0.28_0.012_50)_70%)] [background-size:200%_100%] animate-shimmer mb-2 w-3/4" />
                      <div className="h-3 rounded bg-[linear-gradient(110deg,oklch(0.28_0.012_50)_30%,oklch(0.34_0.010_50)_50%,oklch(0.28_0.012_50)_70%)] [background-size:200%_100%] animate-shimmer mb-2 w-1/2" />
                      <div className="h-3 rounded bg-[linear-gradient(110deg,oklch(0.28_0.012_50)_30%,oklch(0.34_0.010_50)_50%,oklch(0.28_0.012_50)_70%)] [background-size:200%_100%] animate-shimmer mb-2 w-2/3" />
                    </div>
                  </div>
                ))
                : infiniteProducts.map((p, i) => (
                  <FlashProductCard
                    key={`${p.id}-${i}`}
                    product={p}
                    onAdd={handleAdd}
                    adding={addingId === p.id}
                    addedId={addedId}
                  />
                ))}
            </div>
          </div>
        </div>

        {/* ── Bottom: Trust strip ── */}
        <div className="grid grid-cols-2 md:grid-cols-4 bg-[oklch(0.20_0.016_44)] rounded-b-[20px] overflow-hidden border-t border-[oklch(0.38_0.016_48_/_0.5)] shadow-[0_24px_80px_oklch(0.1_0.02_45_/_0.30)]">
          {[
            { Icon: Tag, title: 'Best Prices', sub: 'Unbeatable deals every day' },
            { Icon: ShieldCheck, title: 'Fresh Quality', sub: 'Handpicked with care' },
            { Icon: Truck, title: 'Fast Delivery', sub: 'At your doorstep' },
            { Icon: RotateCcw, title: 'Easy Returns', sub: 'Hassle-free returns' },
          ].map((item) => (
            <div key={item.title} className="flex items-center gap-3.5 p-4 px-5 border-r border-[oklch(0.30_0.012_48_/_0.6)] last:border-r-0 max-md:[&:nth-child(2n)]:border-r-0 max-md:[&:nth-child(1)]:border-b max-md:[&:nth-child(2)]:border-b max-md:[&:nth-child(1)]:border-b-[oklch(0.30_0.012_48_/_0.6)] max-md:[&:nth-child(2)]:border-b-[oklch(0.30_0.012_48_/_0.6)] hover:bg-[oklch(0.24_0.016_46)] transition-colors duration-200">
              <span className="shrink-0 w-[34px] h-[34px] flex items-center justify-center rounded-[9px] bg-[oklch(0.68_0.18_46_/_0.14)] text-[oklch(0.75_0.18_50)]">
                <item.Icon size={18} strokeWidth={1.5} />
              </span>
              <div>
                <div className="text-[12.5px] font-bold text-[oklch(0.88_0.005_80)] tracking-[-0.01em]">{item.title}</div>
                <div className="text-[11px] text-[oklch(0.52_0.010_54)] mt-0.5 leading-[1.4]">{item.sub}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <ConfirmModal
        isOpen={showExpireModal}
        title="Sale Ended!"
        message="This flash sale has ended. Check out our new deals!"
        onConfirm={() => {
          setShowExpireModal(false);
          refresh();
        }}
        onCancel={() => {
          setShowExpireModal(false);
          refresh();
        }}
        confirmText="View New Deals"
        confirmStyle="btn-primary"
      />
    </section>
  );
}

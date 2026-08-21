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
    <div className="flash-countdown">
      {[
        [pad(h), 'HRS'],
        [pad(m), 'MIN'],
        [pad(s), 'SEC'],
      ].map(([v, label]) => (
        <div key={label} className="flash-count-box">
          <div className="flash-count-value">{v}</div>
          <div className="flash-count-label">{label}</div>
        </div>
      ))}
    </div>
  );
}

const pad = (n) => String(n).padStart(2, '0');

function passthroughImageLoader({ src }) {
  return src;
}

/* ── Mini Product Card for Flash Sale ── */
function FlashProductCard({ product, onAdd, adding, addedId }) {
  const variant = product?.defaultVariant || null;
  const price = Number(variant?.price ?? product?.price ?? 0);
  const mrp = Number(variant?.mrp ?? product?.mrp ?? price);
  const discount = Math.max(0, Number(calcDiscountPercent(mrp, price)) || 0);
  const isInStock = product?.stockStatus !== 'out_of_stock' && product?.stock !== 0;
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
    variant?.packLabel ||
    variant?.name ||
    product?.packLabel ||
    product?.unit ||
    '';

  return (
    <div className="flash-product-card group">
      {/* Discount badge */}
      {discount > 0 && (
        <div className="flash-discount-badge">
          -{discount}%
        </div>
      )}

      {/* Image */}
      <a
        href={productUrl}
        onClick={handleNav}
        className="flash-product-img-wrap"
      >
        {product?.thumbnail && !imgError ? (
          <Image
            loader={passthroughImageLoader}
            src={product.thumbnail}
            alt={product?.name || 'Product'}
            fill
            sizes="180px"
            className="flash-product-img"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="flash-product-img-fallback">
            <ShoppingCart size={24} strokeWidth={1.5} />
          </div>
        )}
      </a>

      {/* Info */}
      <div className="flash-product-info">
        <a
          href={productUrl}
          onClick={handleNav}
          className="flash-product-name"
          title={product?.name}
        >
          {product?.name || 'Product'}
        </a>

        {variantLabel && (
          <span className="flash-product-variant">{variantLabel}</span>
        )}

        {/* Price row */}
        <div className="flash-price-row">
          <span className="flash-price-now">{formatPrice(price)}</span>
          {mrp > price && (
            <span className="flash-price-was">{formatPrice(mrp)}</span>
          )}
        </div>

        {/* Add button */}
        {isInStock ? (
          <button
            type="button"
            onClick={() => onAdd(product, variant)}
            disabled={adding || !variant}
            className={`flash-add-btn ${isAdded ? 'flash-add-btn--added' : ''}`}
          >
            {adding ? (
              <span className="flash-spinner" />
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
          <div className="flash-sold-out">Sold Out</div>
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
  const scrollRef = useRef(null);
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
    return () => { if (addedTimer.current) clearTimeout(addedTimer.current); };
  }, []);

  const handleAdd = useCallback(async (product, variant) => {
    if (!variant || addingId) return;
    setAddingId(product.id);
    try {
      await addItem(product.id, 1, variant.id);
      setAddedId(product.id);
      if (addedTimer.current) clearTimeout(addedTimer.current);
      addedTimer.current = setTimeout(() => setAddedId(null), 1800);
    } catch (err) {
      console.error('Flash add failed:', err);
    } finally {
      setAddingId(null);
    }
  }, [addItem, addingId]);

  // Scroll handlers
  const scroll = (dir) => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: dir === 'left' ? -174 : 174, behavior: 'smooth' });
    }
  };

  const infiniteProducts = products.length > 0
    ? [...products, ...products, ...products, ...products]
    : [];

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

  if (offersLoading || !sale) return null;

  const headline =
    sale.discountType === 'flat' && sale.discountValue
      ? `Flat ₹${sale.discountValue} off`
      : sale.discountValue
        ? `Save up to ${sale.discountValue}%`
        : 'Limited-time deals';

  return (
    <section className="flash-section" ref={sectionRef}>
      <div className="container">
        <div className="flash-container">
          {/* ── Left: Sale info + Countdown ── */}
          <div className="flash-info-col">
            {/* Label */}
            <span className="flash-label">
              <Zap size={14} fill="currentColor" />
              FLASH SALE
            </span>

            {/* Title */}
            <h2 className="flash-title">{sale.title}</h2>

            {/* Description */}
            <p className="flash-desc">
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
            <p className="flash-urgency">
              <Flame size={14} className="flash-urgency-icon" />
              Hurry up! Limited time offer.
            </p>

            {/* CTA */}
            <Link href="/offers" className="flash-cta">
              Shop the sale →
            </Link>
          </div>

          {/* ── Right: Product cards rail ── */}
          <div
            className="flash-products-col"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
          >
            {/* View all link — top right */}
            <Link href="/offers" className="flash-view-all">
              View all →
            </Link>

            {/* Scroll arrows */}
            {products.length > 3 && (
              <>
                <button
                  onClick={() => scroll('left')}
                  className="flash-scroll-btn flash-scroll-btn--left"
                  aria-label="Scroll left"
                >
                  <ChevronLeft size={18} strokeWidth={2} />
                </button>
                <button
                  onClick={() => scroll('right')}
                  className="flash-scroll-btn flash-scroll-btn--right"
                  aria-label="Scroll right"
                >
                  <ChevronRight size={18} strokeWidth={2} />
                </button>
              </>
            )}

            {/* Products rail */}
            <div className="flash-products-rail" ref={scrollRef}>
              {productsLoading
                ? Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flash-product-card flash-product-skeleton">
                    <div className="flash-product-img-wrap flash-skeleton-pulse" />
                    <div className="flash-product-info">
                      <div className="flash-skeleton-line w-3/4" />
                      <div className="flash-skeleton-line w-1/2" />
                      <div className="flash-skeleton-line w-2/3" />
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
        <div className="flash-trust-strip">
          {[
            { Icon: Tag, title: 'Best Prices', sub: 'Unbeatable deals every day' },
            { Icon: ShieldCheck, title: 'Fresh Quality', sub: 'Handpicked with care' },
            { Icon: Truck, title: 'Fast Delivery', sub: 'At your doorstep' },
            { Icon: RotateCcw, title: 'Easy Returns', sub: 'Hassle-free returns' },
          ].map((item) => (
            <div key={item.title} className="flash-trust-item">
              <span className="flash-trust-icon">
                <item.Icon size={18} strokeWidth={1.5} />
              </span>
              <div>
                <div className="flash-trust-title">{item.title}</div>
                <div className="flash-trust-sub">{item.sub}</div>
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

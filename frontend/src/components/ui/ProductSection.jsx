'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import ProductCard from '@/components/ui/ProductCard';
import productService from '@/services/productService';
import { useCart } from '@/hooks/useCart';
import { useWishlist } from '@/hooks/useWishlist';
import useDragScroll from '@/hooks/useDragScroll';


export default function ProductSection({
  eyebrow,
  title,
  sub,
  href = '/shop',
  source = 'all',
  params = {},
  layout = 'grid',
  limit = 8,
  bg,
  sectionClass = '',
}) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const { addItem, getItemQuantity, updateItemByVariant } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();

  const isRail = layout === 'rail';
  const { scrollRef } = useDragScroll({ disabled: !isRail });
  const [showLeftScroll, setShowLeftScroll] = useState(false);
  const [showRightScroll, setShowRightScroll] = useState(true);

  const scroll = (direction) => {
    if (scrollRef.current) {
      const scrollAmount = direction === 'left' ? -320 : 320;
      scrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };


  /** Add to cart — uses default variant */
  const handleAdd = (product, variant) => {
    if (!variant) return;
    return addItem(product.id, 1, variant.id);
  };

  /** Toggle wishlist by productId */
  const handleSave = (p) => toggleWishlist(p.id);

  const [loopProducts, setLoopProducts] = useState([]);
  const initialized = useRef(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        let res;
        switch (source) {
          case 'featured': res = await productService.getFeatured({ limit, ...params }); break;
          case 'bestsellers': res = await productService.getBestSellers({ limit, ...params }); break;
          case 'newarrivals': res = await productService.getNewArrivals({ limit, ...params }); break;
          case 'seasonal': res = await productService.getSeasonal({ limit, ...params }); break;
          default: res = await productService.getAll({ limit, ...params });
        }
        if (!cancelled) {
          const fetched = (res.data || []).slice(0, limit);
          setProducts(fetched);
          if (layout === 'rail' && fetched.length > 0) {
            // Create 30 copies for bidirectional fake infinity
            setLoopProducts(Array(30).fill(fetched).flat());
            initialized.current = false; // Reset initialization on new data
          } else {
            setLoopProducts(fetched);
          }
        }
      } catch {
        if (!cancelled) {
          setProducts([]);
          setLoopProducts([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, limit, layout]);

  useEffect(() => {
    if (loopProducts.length > 0 && layout === 'rail' && scrollRef.current && !initialized.current) {
      initialized.current = true;
      const children = scrollRef.current.children;
      // Scroll to the middle (15th copy) to allow infinite scrolling in both directions
      const middleIndex = products.length * 15;
      if (children.length > middleIndex && children[0] && children[middleIndex]) {
        const offset = children[middleIndex].offsetLeft - children[0].offsetLeft;
        scrollRef.current.scrollTo({ left: offset, behavior: 'instant' });
      }
      handleScroll();
    }
  }, [loopProducts, layout, products.length]);

  const handleScroll = () => {
    if (scrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;

      if (layout === 'rail' && products.length > 0) {
        // True infinity loop: arrows and gradients are always visible
        setShowLeftScroll(true);
        setShowRightScroll(true);

        // Silent reset if they somehow reach the very edges (150+ cards away)
        const children = scrollRef.current.children;
        const middleIndex = products.length * 15;
        if (children.length > middleIndex && children[0] && children[middleIndex]) {
          const setWidth = children[products.length].offsetLeft - children[0].offsetLeft;
          const middleOffset = children[middleIndex].offsetLeft - children[0].offsetLeft;

          if (scrollLeft < setWidth * 2) {
            scrollRef.current.scrollBy({ left: middleOffset, behavior: 'instant' });
          } else if (scrollWidth - (scrollLeft + clientWidth) < setWidth * 2) {
            scrollRef.current.scrollBy({ left: -middleOffset, behavior: 'instant' });
          }
        }
      } else {
        setShowLeftScroll(scrollLeft > 20);
        setShowRightScroll(scrollLeft < scrollWidth - clientWidth - 20);
      }
    }
  };

  const containerCls = isRail
    ? 'flex gap-3 sm:gap-6 overflow-x-auto no-scrollbar pb-6 pt-2 snap-x snap-proximity px-4 sm:px-6 cursor-grab active:cursor-grabbing select-none'
    : 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-6';

  const railStyle = isRail
    ? {
      paddingLeft: 'max(0px, calc(50vw - 640px))',
      paddingRight: 'max(0px, calc(50vw - 640px))'
    }
    : {};

  return (
    <section
      className={`py-14 sm:py-18 lg:py-22 ${isRail ? 'overflow-hidden' : ''} ${sectionClass}`}
      style={bg ? { background: bg } : undefined}
    >
      {/* Section header */}
      <div className="container flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 mb-8 sm:mb-10">
        <div>
          {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
          <h2 className="sec-title">{title}</h2>
          {sub && <p className="sec-sub">{sub}</p>}
        </div>

        <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto">
          <Link href={href} prefetch={false} className="text-sm font-semibold text-ink-2 flex items-center gap-1.5 hover:text-accent hover:gap-2.5 transition-all shrink-0 group">
            View all <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" strokeWidth={1.5} />
          </Link>
        </div>
      </div>

      <div className={isRail ? 'relative group/rail w-full' : 'container relative'}>
        {isRail && !loading && loopProducts.length > 0 && (
          <>
            <button
              onClick={() => scroll('left')}
              className="absolute left-2 sm:left-4 md:left-[calc(max(0px,50vw-640px)+1rem)] top-1/2 -translate-y-1/2 z-10 w-11 h-11 sm:w-14 sm:h-14 rounded-full bg-white shadow-[0_4px_24px_rgba(0,0,0,0.12)] border border-stone-200/60 hidden md:flex items-center justify-center text-stone-700 hover:text-stone-900 hover:scale-110 hover:shadow-[0_8px_30px_rgba(0,0,0,0.15)] transition-all duration-300 opacity-100"
              aria-label="Scroll left"
            >
              <ChevronLeft size={24} strokeWidth={1.5} />
            </button>
            <button
              onClick={() => scroll('right')}
              className="absolute right-2 sm:right-4 md:right-[calc(max(0px,50vw-640px)+1rem)] top-1/2 -translate-y-1/2 z-10 w-11 h-11 sm:w-14 sm:h-14 rounded-full bg-white shadow-[0_4px_24px_rgba(0,0,0,0.12)] border border-stone-200/60 hidden md:flex items-center justify-center text-stone-700 hover:text-stone-900 hover:scale-110 hover:shadow-[0_8px_30px_rgba(0,0,0,0.15)] transition-all duration-300 opacity-100"
              aria-label="Scroll right"
            >
              <ChevronRight size={24} strokeWidth={1.5} />
            </button>

            {/* Edge fade gradients for premium feel */}
            <div
              className="absolute left-0 top-0 bottom-6 z-[5] pointer-events-none hidden sm:block transition-opacity duration-500 opacity-100"
              style={{
                width: 'max(4rem, calc(50vw - 640px + 3rem))',
                background: `linear-gradient(to right, ${bg || 'var(--paper)'}, transparent)`
              }}
            />
            <div
              className="absolute right-0 top-0 bottom-6 z-[5] pointer-events-none hidden sm:block transition-opacity duration-500 opacity-100"
              style={{
                width: 'max(4rem, calc(50vw - 640px + 3rem))',
                background: `linear-gradient(to left, ${bg || 'var(--paper)'}, transparent)`
              }}
            />
          </>
        )}

        {loading ? (
          <div className={containerCls} style={railStyle}>
            {Array.from({ length: isRail ? 5 : limit }).map((_, i) => (
              <div key={i} className={isRail ? 'snap-start snap-always shrink-0 w-[170px] sm:w-[230px]' : ''}>
                <div className="rounded-[16px] overflow-hidden border border-stone-200/50 bg-white">
                  <div className="aspect-[4/3] bg-stone-100 animate-pulse" />
                  <div className="p-4">
                    <div className="h-2 bg-stone-100 rounded w-1/3 mb-2 animate-pulse" />
                    <div className="h-4 bg-stone-100 rounded w-full mb-2 animate-pulse" />
                    <div className="h-3 bg-stone-100 rounded w-2/3 mb-4 animate-pulse" />
                    <div className="h-8 bg-stone-100 rounded-full animate-pulse" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : loopProducts.length === 0 ? (
          <div className="empty border-y border-line py-12 px-4 sm:px-6">
            <p className="text-ink-2 font-medium">Nothing here yet</p>
            <p className="text-sm text-muted mt-1">New products land daily. Check back soon or browse the full shop.</p>
            <Link href="/shop" className="btn btn-primary mt-4">Browse shop</Link>
          </div>
        ) : (
          <div className={containerCls} style={railStyle} ref={scrollRef} onScroll={handleScroll}>
            {loopProducts.map((p, index) => (
              <div key={`${p.id}-${index}`} className={isRail ? 'snap-start snap-always shrink-0 w-[170px] sm:w-[230px]' : ''}>
                <ProductCard
                  key={p.id}
                  product={p}
                  onAdd={handleAdd}
                  onSetQty={(product, qty, variant) => {
                    if (!variant) return;
                    updateItemByVariant(product.id, variant.id, qty);
                  }}
                  cartQty={getItemQuantity(p.defaultVariant?.id)}
                  onToggleWishlist={handleSave}
                  saved={isInWishlist(p.id)}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}


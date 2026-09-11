'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import useDragScroll from '@/hooks/useDragScroll';

export default function CategoryChips({ categories = [], activeCat }) {
  const searchParams = useSearchParams();

  // Get unique top-level categories
  const topLevel = categories.filter(c => !c.parentId);

  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(topLevel.length > 4);

  const checkScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    setCanScrollLeft(scrollLeft > 6);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 10);
  }, []);

  const { scrollRef } = useDragScroll({
    onDragEnd: checkScroll,
  });

  const buildHref = (slug) => {
    const params = new URLSearchParams(searchParams.toString());
    if (slug) {
      params.set('category', slug);
    } else {
      params.delete('category');
    }
    params.delete('page');
    const qs = params.toString();
    return `/shop${qs ? `?${qs}` : ''}`;
  };

  useEffect(() => {
    checkScroll();
    const el = scrollRef.current;
    if (!el) return;

    // Scroll active chip into view on mount if needed
    const activeEl = el.querySelector('.category-chip.active');
    if (activeEl && activeCat) {
      activeEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }

    const timer1 = setTimeout(checkScroll, 50);
    const timer2 = setTimeout(checkScroll, 250);

    window.addEventListener('resize', checkScroll);
    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      window.removeEventListener('resize', checkScroll);
    };
  }, [checkScroll, activeCat, topLevel.length]);

  const handleScroll = (direction) => {
    const el = scrollRef.current;
    if (!el) return;
    const amount = direction === 'left' ? -280 : 280;
    el.scrollBy({ left: amount, behavior: 'smooth' });
    setTimeout(checkScroll, 350);
  };

  const overflowClass = canScrollLeft && canScrollRight
    ? '[mask-image:linear-gradient(to_right,transparent_0%,black_40px,black_calc(100%-40px),transparent_100%)] [-webkit-mask-image:linear-gradient(to_right,transparent_0%,black_40px,black_calc(100%-40px),transparent_100%)]'
    : canScrollLeft
    ? '[mask-image:linear-gradient(to_left,black_calc(100%-40px),transparent_100%)] [-webkit-mask-image:linear-gradient(to_left,black_calc(100%-40px),transparent_100%)]'
    : canScrollRight
    ? '[mask-image:linear-gradient(to_right,black_calc(100%-40px),transparent_100%)] [-webkit-mask-image:linear-gradient(to_right,black_calc(100%-40px),transparent_100%)]'
    : '';

  const arrowBaseClass = "inline-flex items-center justify-center w-9 h-9 rounded-full shrink-0 p-0 z-[3] mb-0.5 transition-all duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)]";
  const arrowEnabledClass = "bg-white border-[1.5px] border-[rgba(215,210,202,0.95)] text-[#1c1917] cursor-pointer shadow-[0_2px_8px_rgba(35,30,25,0.08)] hover:bg-[#1c1917] hover:text-white hover:border-[#1c1917] hover:scale-[1.08] hover:shadow-[0_4px_14px_rgba(28,25,23,0.22)] active:scale-[0.92]";
  const arrowDisabledClass = "opacity-[0.22] cursor-default pointer-events-none bg-white/60 border-[1.5px] border-[rgba(220,215,208,0.5)] text-[#374151]/35 shadow-none";

  const chipBaseClass = "category-chip shrink-0 py-2 px-[18px] rounded-full text-[13.5px] font-sans whitespace-nowrap cursor-pointer transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-px";
  const chipActiveClass = "active bg-[#1c1917] text-white border border-[#1c1917] font-semibold shadow-[0_3px_12px_rgba(28,25,23,0.22)] hover:bg-[#1c1917] hover:text-white hover:border-[#1c1917]";
  const chipInactiveClass = "bg-white text-[#374151] border border-[rgba(224,218,210,0.9)] font-medium shadow-[0_1px_3px_rgba(35,30,25,0.03)] hover:border-[#d1c9bd] hover:text-[#1c1917] hover:bg-white hover:shadow-[0_3px_8px_rgba(35,30,25,0.06)]";

  return (
    <div className="flex items-center gap-1.5 w-full relative min-w-0">
      {/* Left Navigation Arrow */}
      <button
        suppressHydrationWarning
        type="button"
        className={`${arrowBaseClass} ${canScrollLeft ? arrowEnabledClass : arrowDisabledClass}`}
        onClick={() => handleScroll('left')}
        disabled={!canScrollLeft}
        aria-label="Scroll to previous categories"
        title="Previous categories"
      >
        <ChevronLeft size={17} strokeWidth={2.6} aria-hidden="true" />
      </button>

      {/* Scrollable category chips track */}
      <div
        ref={scrollRef}
        className={`flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden py-1 px-1 pb-1.5 w-full scroll-smooth transition-[mask-image] duration-200 ease-out cursor-grab active:cursor-grabbing select-none ${overflowClass}`}
        onScroll={checkScroll}
        role="tablist"
        aria-label="Category options"
      >
        <Link
          prefetch={false}
          href={buildHref(null)}
          className={`${chipBaseClass} ${!activeCat ? chipActiveClass : chipInactiveClass}`}
        >
          All products
        </Link>
        {topLevel.map((cat) => (
          <Link
            prefetch={false}
            key={cat.id}
            href={buildHref(cat.slug)}
            className={`${chipBaseClass} ${activeCat === cat.slug ? chipActiveClass : chipInactiveClass}`}
          >
            {cat.name}
          </Link>
        ))}
      </div>

      {/* Right Navigation Arrow */}
      <button
        suppressHydrationWarning
        type="button"
        className={`${arrowBaseClass} ${canScrollRight ? arrowEnabledClass : arrowDisabledClass}`}
        onClick={() => handleScroll('right')}
        disabled={!canScrollRight}
        aria-label="Scroll to more categories"
        title="More categories"
      >
        <ChevronRight size={17} strokeWidth={2.6} aria-hidden="true" />
      </button>
    </div>
  );
}

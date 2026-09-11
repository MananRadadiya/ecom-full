'use client';

import Link from 'next/link';
import { X } from 'lucide-react';

/**
 * ActiveFiltersBar — Shows currently applied filters as dismissible chips
 * Each chip links to the same page but with that filter removed
 */
export default function ActiveFiltersBar({ searchParams }) {
  if (!searchParams) return null;

  const chips = [];

  if (searchParams.category) {
    const without = new URLSearchParams(searchParams);
    without.delete('category');
    chips.push({
      key: 'category',
      label: `Category: ${searchParams.category}`,
      href: `/shop?${without.toString()}`,
    });
  }

  if (searchParams.minPrice || searchParams.maxPrice) {
    const without = new URLSearchParams(searchParams);
    without.delete('minPrice');
    without.delete('maxPrice');
    const label = searchParams.minPrice && searchParams.maxPrice
      ? `₹${searchParams.minPrice} – ₹${searchParams.maxPrice}`
      : searchParams.minPrice
        ? `₹${searchParams.minPrice}+`
        : `Under ₹${searchParams.maxPrice}`;
    chips.push({
      key: 'price',
      label: `Price: ${label}`,
      href: `/shop?${without.toString()}`,
    });
  }

  if (searchParams.brand) {
    const without = new URLSearchParams(searchParams);
    without.delete('brand');
    chips.push({
      key: 'brand',
      label: `Brand: ${searchParams.brand}`,
      href: `/shop?${without.toString()}`,
    });
  }

  if (searchParams.weight) {
    const without = new URLSearchParams(searchParams);
    without.delete('weight');
    chips.push({
      key: 'weight',
      label: `Weight: ${searchParams.weight}`,
      href: `/shop?${without.toString()}`,
    });
  }

  if (searchParams.minDiscount) {
    const without = new URLSearchParams(searchParams);
    without.delete('minDiscount');
    chips.push({
      key: 'discount',
      label: `${searchParams.minDiscount}% off+`,
      href: `/shop?${without.toString()}`,
    });
  }

  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-1.5 pb-3">
      {chips.map(chip => (
        <Link
          key={chip.key}
          href={chip.href}
          className="inline-flex items-center gap-[5px] py-1 pl-2.5 pr-2 rounded-lg bg-[oklch(0.950_0.016_45/0.5)] text-accent text-[11px] font-semibold no-underline transition-all duration-150 border-0 cursor-pointer hover:bg-[oklch(0.950_0.016_45/0.8)]"
        >
          {chip.label}
          <span className="w-3.5 h-3.5 flex items-center justify-center rounded-full bg-accent text-white shrink-0">
            <X size={8} strokeWidth={3} />
          </span>
        </Link>
      ))}
    </div>
  );
}

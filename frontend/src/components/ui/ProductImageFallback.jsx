'use client';

import React from 'react';
import { PackageOpen } from 'lucide-react';

/**
 * Reusable ProductImageFallback component
 * Provides a warm, cohesive fallback UI whenever a product/variant image
 * is missing or fails to load.
 */
export function ProductImageFallback({
  iconSize = 32,
  textSize = 'text-[10px]',
  showBorder = true,
  className = '',
  style = {},
} = {}) {
  return (
    <div
      className={`absolute inset-0 flex flex-col items-center justify-center bg-[#E6E2DC] text-ink gap-0.5 select-none ${
        showBorder ? 'border-b border-line/50' : ''
      } ${className}`}
      style={style}
      aria-label="No image available"
    >
      <PackageOpen size={iconSize} strokeWidth={1.5} className="text-muted" />
      <span className={`${textSize} font-bold uppercase tracking-wider text-muted`}>No Image</span>
    </div>
  );
}

export default ProductImageFallback;

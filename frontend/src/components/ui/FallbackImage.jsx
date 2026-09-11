'use client';
import React, { useState, useRef, useEffect } from 'react';
import { ShoppingBag, Image as ImageIcon } from 'lucide-react';
import { FALLBACK_PRODUCT_IMAGE } from '@/lib/imageFallback';

export default function FallbackImage({
  src,
  alt = '',
  className = '',
  fallbackText,
  icon: Icon = ShoppingBag,
  iconSize = 20,
  fallbackClassName = '',
  useSvgImg = false,
  style = {},
  ...props
}) {
  const [error, setError] = useState(false);
  const imgRef = useRef(null);

  useEffect(() => {
    setError(false);
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth === 0) {
      setError(true);
    }
  }, [src]);

  const isInvalidSrc = !src || src === 'null' || src === 'undefined' || String(src).trim() === '';

  if (isInvalidSrc || error) {
    if (useSvgImg) {
      return (
        <img
          src={FALLBACK_PRODUCT_IMAGE}
          alt={alt || fallbackText || 'Product'}
          className={`${className} object-contain bg-[var(--surface-2,#F5EBDD)] p-1 ${fallbackClassName}`}
          style={style}
          {...props}
        />
      );
    }

    return (
      <div
        className={`flex flex-col items-center justify-center bg-[var(--surface-2,#F5EBDD)] text-muted select-none shrink-0 overflow-hidden ${className} ${fallbackClassName}`}
        style={{
          background: 'var(--surface-2, #F5EBDD)',
          ...style,
        }}
        title={alt || fallbackText || 'Image unavailable'}
        aria-label={alt || fallbackText || 'Image unavailable'}
        {...props}
      >
        <Icon size={iconSize} strokeWidth={1.5} className="text-muted opacity-50" />
        {fallbackText && (
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted mt-1 opacity-60">
            {fallbackText}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      ref={imgRef}
      src={src}
      alt={alt}
      className={className}
      style={style}
      onError={() => setError(true)}
      loading="lazy"
      {...props}
    />
  );
}

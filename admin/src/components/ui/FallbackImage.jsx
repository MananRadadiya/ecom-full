import { useState, useEffect } from 'react';
import { ShoppingBag } from 'lucide-react';
import { FALLBACK_PRODUCT_IMAGE } from '../../lib/imageFallback';

/**
 * FallbackImage component
 * Renders an image with automatic fallback to a sleek, themed UI
 * whenever the image is missing, empty, or fails to load.
 */
export default function FallbackImage({
  src,
  alt = '',
  className = '',
  icon: Icon = ShoppingBag,
  iconSize = 16,
  label = '',
  style = {},
  fallbackClassName = '',
  useSvgImg = false,
  ...props
}) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  const isInvalid = !src || src === 'null' || src === 'undefined' || String(src).trim() === '';

  if (isInvalid || hasError) {
    if (useSvgImg) {
      return (
        <img
          src={FALLBACK_PRODUCT_IMAGE}
          alt={alt || label || 'Fallback'}
          className={`${className} object-contain bg-[var(--surface-2)] p-1 shrink-0 ${fallbackClassName}`}
          style={style}
          {...props}
        />
      );
    }

    return (
      <div
        className={`flex flex-col items-center justify-center bg-[var(--surface-2)] text-[var(--muted)] shrink-0 select-none overflow-hidden ${className} ${fallbackClassName}`}
        style={{
          border: '1px solid var(--line)',
          background: 'var(--surface-2)',
          ...style,
        }}
        title={alt || label || 'Image unavailable'}
        aria-label={alt || label || 'Image unavailable'}
      >
        <Icon size={iconSize} strokeWidth={1.5} className="opacity-60 text-muted" />
        {label && (
          <span className="text-[9px] font-semibold tracking-wider uppercase opacity-75 mt-0.5">
            {label}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      style={style}
      onError={() => setHasError(true)}
      loading="lazy"
      {...props}
    />
  );
}

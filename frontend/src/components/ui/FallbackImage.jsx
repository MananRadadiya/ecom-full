'use client';
import React, { useState, useRef, useEffect } from 'react';
import { Image as ImageIcon } from 'lucide-react';

export default function FallbackImage({ src, alt, className, fallbackText, ...props }) {
  const [error, setError] = useState(false);
  const imgRef = useRef(null);

  useEffect(() => {
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth === 0) {
      setError(true);
    }
  }, [src]);

  const isInvalidSrc = !src || src === 'null' || src === 'undefined' || String(src).trim() === '';

  if (isInvalidSrc || error) {
    return (
      <div className={`flex flex-col items-center justify-center bg-[#E6E2DC] text-ink ${className}`} {...props}>
        <ImageIcon size={24} strokeWidth={1.5} className="text-muted opacity-50" />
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
      onError={() => setError(true)}
      {...props}
    />
  );
}

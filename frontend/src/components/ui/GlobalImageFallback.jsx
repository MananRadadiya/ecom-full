'use client';
import { useEffect } from 'react';
import { setupGlobalImageFallback } from '@/lib/imageFallback';

export default function GlobalImageFallback() {
  useEffect(() => {
    setupGlobalImageFallback();
  }, []);

  return null;
}

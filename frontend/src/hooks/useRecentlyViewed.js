'use client';

// src/hooks/useRecentlyViewed.js
import { useState, useEffect, useCallback } from 'react';

const KEY = 'gh_recently_viewed';
const MAX = 12;

/**
 * Tracks recently viewed products in localStorage (no backend needed).
 * Store a slim snapshot of each product so cards can render without a refetch.
 *
 * track(product) -> call once on a product detail page
 * items          -> most-recent-first list of snapshots
 */
export function useRecentlyViewed() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch { /* ignore */ }
  }, []);

  const track = useCallback((product) => {
    if (!product?._id) return;
    const snapshot = {
      _id: (product.id || product._id),
      slug: product.slug,
      name: product.name,
      price: product.price,
      mrp: product.mrp,
      unit: product.unit,
      thumbnail: product.thumbnail || product.images?.[0] || null,
      brand: product.brand ? { name: product.brand.name } : null,
      stock: product.stock,
      hasVariants: product.hasVariants,
      isOrganic: product.isOrganic,
    };
    setItems((prev) => {
      const next = [snapshot, ...prev.filter((p) => (p.id || p._id) !== (product.id || product._id))].slice(0, MAX);
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  }, []);

  const clear = useCallback(() => {
    try { localStorage.removeItem(KEY); } catch { /* ignore */ }
    setItems([]);
  }, []);

  return { items, track, clear };
}
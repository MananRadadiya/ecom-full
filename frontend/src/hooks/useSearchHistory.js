'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import apiClient from '@/lib/apiClient';

const KEY = 'gh_search_history';
const MAX = 6;

// Static trending list. 
export const TRENDING = ['Bananas', 'Farm Fresh Eggs', 'Whole Wheat Bread', 'Almond Milk', 'Dark Chocolate', 'Apples'];

// Cache categories in module scope — only one fetch for the lifetime of the session
let _categoryCache = null;
async function fetchCategoryCache() {
  if (_categoryCache) return _categoryCache;
  try {
    const res = await apiClient.get('/categories');
    _categoryCache = Array.isArray(res.data) ? res.data : (res.data?.categories || []);
  } catch {
    _categoryCache = [];
  }
  return _categoryCache;
}

export function useSearchHistory() {
  const [recent, setRecent] = useState([]);
  const [results, setResults] = useState({ products: [], categories: [], brands: [] });
  const [loading, setLoading] = useState(false);
  const timer = useRef(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setRecent(JSON.parse(raw));
    } catch { /* ignore */ }
  }, []);

  const remember = useCallback((term) => {
    const t = term.trim();
    if (!t) return;
    setRecent((prev) => {
      const next = [t, ...prev.filter((x) => x.toLowerCase() !== t.toLowerCase())].slice(0, MAX);
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  }, []);

  const clearRecent = useCallback(() => {
    try { localStorage.removeItem(KEY); } catch { /* ignore */ }
    setRecent([]);
  }, []);

  // Debounced typeahead — searches products, categories, brands in parallel
  const query = useCallback((q) => {
    if (timer.current) clearTimeout(timer.current);
    const term = q.trim();
    if (term.length < 2) {
      setResults({ products: [], categories: [], brands: [] });
      setLoading(false);
      return;
    }
    setLoading(true);
    timer.current = setTimeout(async () => {
      try {
        const termLower = term.toLowerCase();
        const [productsRes, brandsRes, allCats] = await Promise.all([
          apiClient.get('/products', { search: term, limit: 5 }).catch(() => ({ data: [] })),
          apiClient.get('/brands', { search: term, limit: 3 }).catch(() => ({ data: [] })),
          fetchCategoryCache(),
        ]);

        const products = productsRes.data?.products || productsRes.data || [];
        const brands = brandsRes.data?.brands || brandsRes.data || [];
        // Client-side category filter (no dedicated search endpoint)
        const categories = allCats
          .filter(c => c.name?.toLowerCase().includes(termLower) || c.slug?.toLowerCase().includes(termLower))
          .slice(0, 3);

        setResults({ products, categories, brands });
      } catch {
        setResults({ products: [], categories: [], brands: [] });
      } finally {
        setLoading(false);
      }
    }, 250);
  }, []);

  // Backward compat — Header.jsx used `suggestions` directly
  const suggestions = results.products;
  const setSuggestions = (v) => setResults(r => ({ ...r, products: v }));

  return { recent, remember, clearRecent, suggestions, results, loading, query, setSuggestions };
}
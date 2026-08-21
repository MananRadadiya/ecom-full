import { useState, useEffect, useCallback, useRef } from 'react';
import apiClient from '../lib/apiClient';

const KEY = 'gh_admin_search_history';
const MAX = 6;

export function useAdminSearch() {
  const [recent, setRecent] = useState([]);
  const [results, setResults] = useState({ orders: [], products: [], customers: [] });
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

  const query = useCallback((q) => {
    if (timer.current) clearTimeout(timer.current);
    const term = q.trim();
    
    if (term.length < 2) { 
      setResults({ orders: [], products: [], customers: [] }); 
      setLoading(false); 
      return; 
    }
    
    setLoading(true);
    timer.current = setTimeout(async () => {
      try {
        const [ordersRes, productsRes, customersRes] = await Promise.all([
          apiClient.get('/orders', { search: term, limit: 4 }).catch(() => ({ data: [] })),
          apiClient.get('/products/admin/all', { search: term, limit: 4 }).catch(() => ({ data: [] })),
          apiClient.get('/users/customers', { search: term, limit: 4 }).catch(() => ({ data: [] })),
        ]);

        // Orders response can be { orders: [] } or just []
        const orders = ordersRes.data?.orders || ordersRes.data || [];
        const products = productsRes.data?.products || productsRes.data || [];
        const customers = customersRes.data?.customers || customersRes.data || [];

        setResults({ orders, products, customers });
      } catch (error) {
        setResults({ orders: [], products: [], customers: [] });
      } finally {
        setLoading(false);
      }
    }, 250);
  }, []);

  return { recent, remember, clearRecent, results, loading, query, setResults };
}

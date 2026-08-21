'use client';

import { useState, useEffect, useCallback } from 'react';
import productService from '@/services/productService';


export function useProducts(initialParams = {}) {
  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [params, setParams] = useState(initialParams);

  const fetchProducts = useCallback(async (overrideParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await productService.getAll(overrideParams || params);
      setProducts(res.data || []);
      setMeta(res.meta || {});
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const updateParams = useCallback((newParams) => {
    setParams(prev => ({ ...prev, ...newParams }));
  }, []);

  const resetParams = useCallback(() => {
    setParams(initialParams);
  }, [initialParams]);

  return {
    products, meta, loading, error,
    params, updateParams, resetParams,
    refetch: fetchProducts,
  };
}


export function useProduct(slug) {
  const [product, setProduct] = useState(null);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await productService.getBySlug(slug);
        if (!cancelled) {
          const productData = res.data;
          setProduct(productData);
          // Auto-select the default variant
          const defaultVariant = productData.defaultVariant
            || productData.variants?.find(v => v.isDefault)
            || productData.variants?.[0]
            || null;
          setSelectedVariant(defaultVariant);
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => { cancelled = true; };
  }, [slug]);

  
  const selectVariant = useCallback((variantId) => {
    if (!product?.variants) return;
    const variant = product.variants.find(v => v.id === variantId);
    if (variant) setSelectedVariant(variant);
  }, [product]);

  return {
    product,
    selectedVariant,
    selectVariant,
    variants: product?.variants || [],
    loading,
    error,
  };
}


export function useRelatedProducts(slug) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      try {
        const res = await productService.getRelated(slug);
        if (!cancelled) setProducts(res.data || []);
      } catch {
        // Silently fail for related products
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => { cancelled = true; };
  }, [slug]);

  return { products, loading };
}


export function useFBT(slug) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      try {
        const res = await productService.getFrequentlyBoughtTogether(slug);
        if (!cancelled) setProducts(res.data || []);
      } catch {
        // Silently fail
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => { cancelled = true; };
  }, [slug]);

  return { products, loading };
}


export function useCategories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const res = await productService.getCategories();
        if (!cancelled) setCategories(res.data || []);
      } catch {
        // Silently fail
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => { cancelled = true; };
  }, []);

  return { categories, loading };
}


export function useBrands() {
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const res = await productService.getBrands();
        if (!cancelled) setBrands(res.data || []);
      } catch {
        // Silently fail
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => { cancelled = true; };
  }, []);

  return { brands, loading };
}

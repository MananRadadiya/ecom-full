'use client';

import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import wishlistService from '@/services/wishlistService';
import { useAuth } from '@/context/AuthContext';
import toast from 'react-hot-toast';

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const router = useRouter();
  const { isAuthenticated, loading: authLoading } = useAuth();

  /** Redirect to login and show a toast */
  const requireAuth = useCallback((action = 'do that') => {
    if (!isAuthenticated) {
      toast.error(`Please log in to ${action}`, { icon: '🔒' });
      router.push('/login');
      return true; // blocked
    }
    return false; // allowed
  }, [isAuthenticated, router]);

  const fetchWishlist = useCallback(async () => {
    if (!isAuthenticated) {
      setItems([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await wishlistService.getWishlist();
      setItems(res.data?.products || res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  // Re-fetch when auth state changes
  useEffect(() => {
    if (!authLoading) fetchWishlist();
  }, [fetchWishlist, authLoading]);

  const addItem = async (productId) => {
    if (requireAuth('add to wishlist')) return { success: false, message: 'Authentication required' };
    try {
      const res = await wishlistService.addItem(productId);
      if (res && res.success === false) {
        toast.error(res.message || 'Unable to add to wishlist');
        return { success: false, message: res.message };
      }
      setItems(res.data?.products || res.data || []);
      toast.success('Added to wishlist', { icon: '❤️' });
      return { success: true, data: res.data };
    } catch (err) {
      setError(err.message);
      toast.error(err.message || 'Failed to add item');
      return { success: false, message: err.message };
    }
  };

  const removeItem = async (productId) => {
    if (requireAuth('manage wishlist')) return { success: false, message: 'Authentication required' };
    try {
      const res = await wishlistService.removeItem(productId);
      if (res && res.success === false) {
        toast.error(res.message || 'Unable to remove from wishlist');
        return { success: false, message: res.message };
      }
      setItems(res.data?.products || res.data || []);
      toast.success('Removed from wishlist', { icon: '💔' });
      return { success: true, data: res.data };
    } catch (err) {
      setError(err.message);
      toast.error(err.message || 'Failed to remove item');
      return { success: false, message: err.message };
    }
  };

  const toggleWishlist = async (productId) => {
    if (requireAuth('save to wishlist')) return false;
    if (isInWishlist(productId)) {
      return removeItem(productId);
    } else {
      return addItem(productId);
    }
  };

  const isInWishlist = useCallback((productId) => {
    return items.some(p => (p.id || p._id || p) === productId);
  }, [items]);

  return (
    <WishlistContext.Provider value={{
      items, wishlist: items, loading, error,
      addItem, removeItem, toggleWishlist, isInWishlist,
      refetch: fetchWishlist
    }}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return context;
}

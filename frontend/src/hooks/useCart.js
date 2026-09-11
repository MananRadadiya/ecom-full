'use client';

import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import cartService from '@/services/cartService';
import { useAuth } from '@/context/AuthContext';
import toast from 'react-hot-toast';

const CartContext = createContext(null);

const EMPTY_CART = { items: [], savedForLater: [] };

export function CartProvider({ children }) {
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const router = useRouter();
  const { isAuthenticated, loading: authLoading } = useAuth();

  /** Redirect to login and show a toast — returns `true` so callers can early-return */
  const requireAuth = useCallback((action = 'do that') => {
    if (!isAuthenticated) {
      toast.error(`Please log in to ${action}`, { icon: '🔒' });
      router.push('/login');
      return true; // blocked
    }
    return false; // allowed
  }, [isAuthenticated, router]);

  const fetchCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart(EMPTY_CART);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await cartService.getCart();
      setCart(res.data);
    } catch (err) {
      setError(err.message);
      setCart(EMPTY_CART);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  // Re-fetch when auth state changes
  useEffect(() => {
    if (!authLoading) fetchCart();
  }, [fetchCart, authLoading]);

  /**
   * Add item to cart
   */
  const addItem = async (productId, quantity = 1, variantId = null, options = {}) => {
    const silent = options?.silent ?? false;
    if (requireAuth('add to cart')) return { success: false, message: 'Authentication required' };
    try {
      const res = await cartService.addItem(productId, quantity, variantId);
      if (res && res.success === false) {
        if (!silent) toast.error(res.message || 'Unable to add item');
        return { success: false, message: res.message };
      }
      if (res?.data) setCart(res.data);
      if (!silent) toast.success('Added to cart', { icon: '🛒' });
      return { success: true, data: res?.data };
    } catch (err) {
      if (!silent) toast.error(err.message || 'Failed to add item');
      return { success: false, message: err.message };
    }
  };

  const updateItem = async (itemId, quantity) => {
    if (requireAuth('update cart')) return { success: false, message: 'Authentication required' };
    try {
      const res = await cartService.updateItem(itemId, quantity);
      if (res && res.success === false) {
        toast.error(res.message || 'Unable to update item');
        return { success: false, message: res.message };
      }
      if (res?.data) setCart(res.data);
      return { success: true, data: res?.data };
    } catch (err) {
      toast.error(err.message || 'Failed to update item');
      return { success: false, message: err.message };
    }
  };

  const removeItem = async (itemId) => {
    if (requireAuth('remove from cart')) return { success: false, message: 'Authentication required' };
    try {
      const res = await cartService.removeItem(itemId);
      if (res && res.success === false) {
        toast.error(res.message || 'Unable to remove item');
        return { success: false, message: res.message };
      }
      if (res?.data) setCart(res.data);
      toast.success('Removed from cart');
      return { success: true, data: res?.data };
    } catch (err) {
      toast.error(err.message || 'Failed to remove item');
      return { success: false, message: err.message };
    }
  };

  const clearCart = async () => {
    if (requireAuth('clear cart')) return { success: false, message: 'Authentication required' };
    try {
      const res = await cartService.clearCart();
      setCart(EMPTY_CART);
      toast.success('Cart cleared');
      return { success: true };
    } catch (err) {
      toast.error(err.message || 'Failed to clear cart');
      return { success: false, message: err.message };
    }
  };

  const saveForLater = async (itemId) => {
    if (requireAuth('save for later')) return { success: false, message: 'Authentication required' };
    try {
      const res = await cartService.saveForLater(itemId);
      if (res && res.success === false) {
        toast.error(res.message || 'Unable to save item');
        return { success: false, message: res.message };
      }
      if (res?.data) setCart(res.data);
      toast.success('Saved for later', { icon: '📦' });
      return { success: true, data: res?.data };
    } catch (err) {
      toast.error(err.message || 'Failed to save for later');
      return { success: false, message: err.message };
    }
  };

  const moveToCart = async (savedId) => {
    if (requireAuth('move to cart')) return { success: false, message: 'Authentication required' };
    try {
      const res = await cartService.moveToCart(savedId);
      if (res && res.success === false) {
        toast.error(res.message || 'Unable to move item');
        return { success: false, message: res.message };
      }
      if (res?.data) setCart(res.data);
      toast.success('Moved to cart', { icon: '🛒' });
      return { success: true, data: res?.data };
    } catch (err) {
      toast.error(err.message || 'Failed to move to cart');
      return { success: false, message: err.message };
    }
  };

  const removeSaved = async (savedId) => {
    if (requireAuth('remove saved item')) return { success: false, message: 'Authentication required' };
    try {
      const res = await cartService.removeSaved(savedId);
      if (res && res.success === false) {
        toast.error(res.message || 'Unable to remove saved item');
        return { success: false, message: res.message };
      }
      if (res?.data) setCart(res.data);
      toast.success('Removed saved item');
      return { success: true, data: res?.data };
    } catch (err) {
      toast.error(err.message || 'Failed to remove saved item');
      return { success: false, message: err.message };
    }
  };

  const applyCoupon = async (code) => {
    if (requireAuth('apply coupon')) return { success: false, message: 'Authentication required' };
    try {
      const res = await cartService.applyCoupon(code);
      if (res && res.success === false) {
        toast.error(res.message || 'Failed to apply coupon');
        return { success: false, message: res.message };
      }
      if (res?.data) setCart(res.data);
      toast.success('Coupon applied!', { icon: '🏷️' });
      return { success: true, data: res?.data };
    } catch (err) {
      toast.error(err.message || 'Failed to apply coupon');
      return { success: false, message: err.message };
    }
  };

  const removeCoupon = async () => {
    if (requireAuth('remove coupon')) return { success: false, message: 'Authentication required' };
    try {
      const res = await cartService.removeCoupon();
      if (res && res.success === false) {
        toast.error(res.message || 'Failed to remove coupon');
        return { success: false, message: res.message };
      }
      if (res?.data) setCart(res.data);
      toast.success('Coupon removed');
      return { success: true, data: res?.data };
    } catch (err) {
      toast.error(err.message || 'Failed to remove coupon');
      return { success: false, message: err.message };
    }
  };

  const applyOffer = async (offerId) => {
    if (requireAuth('apply offer')) return { success: false, message: 'Authentication required' };
    try {
      const res = await cartService.applyOffer(offerId);
      if (res && res.success === false) {
        toast.error(res.message || 'Failed to apply offer');
        return { success: false, message: res.message };
      }
      if (res?.data) setCart(res.data);
      toast.success('Offer applied');
      return { success: true, data: res?.data };
    } catch (err) {
      toast.error(err.message || 'Failed to apply offer');
      return { success: false, message: err.message };
    }
  };

  const removeOffer = async () => {
    if (requireAuth('remove offer')) return { success: false, message: 'Authentication required' };
    try {
      const res = await cartService.removeOffer();
      if (res && res.success === false) {
        toast.error(res.message || 'Failed to remove offer');
        return { success: false, message: res.message };
      }
      if (res?.data) setCart(res.data);
      toast.success('Offer removed');
      return { success: true, data: res?.data };
    } catch (err) {
      toast.error(err.message || 'Failed to remove offer');
      return { success: false, message: err.message };
    }
  };


  const getItemQuantity = useCallback((variantId) => {
    if (!cart?.items || !variantId) return 0;
    const item = cart.items.find(i => i.variantId === variantId);
    return item?.quantity || 0;
  }, [cart]);


  const getCartItem = useCallback((variantId) => {
    if (!cart?.items || !variantId) return null;
    return cart.items.find(i => i.variantId === variantId) || null;
  }, [cart]);


  const updateItemByVariant = async (productId, variantId, quantity) => {
    if (requireAuth('update cart')) return { success: false, message: 'Authentication required' };
    try {
      if (quantity <= 0) {
        const item = cart?.items?.find(i => i.variantId === variantId);
        if (item) return await removeItem((item.id || item._id));
        return { success: true };
      }

      const item = cart?.items?.find(i => i.variantId === variantId);
      if (item) {
        return await updateItem((item.id || item._id), quantity);
      } else {
        return await addItem(productId, quantity, variantId);
      }
    } catch (err) {
      return { success: false, message: err.message };
    }
  };

  // ── Computed values ──
  const itemCount = useMemo(() => {
    return cart?.items?.reduce((s, i) => s + i.quantity, 0) || 0;
  }, [cart]);

  const subtotal = useMemo(() => {
    return cart?.items?.reduce((s, i) => s + (i.price || 0) * i.quantity, 0) || 0;
  }, [cart]);

  const mrpTotal = useMemo(() => {
    return cart?.items?.reduce((s, i) => s + (i.mrp || i.price || 0) * i.quantity, 0) || 0;
  }, [cart]);

  const totalSavings = useMemo(() => {
    const couponDiscount = cart?.coupon?.discount || 0;
    const offerDiscount = cart?.summary?.offerDiscount || 0;
    return (mrpTotal - subtotal) + couponDiscount + offerDiscount;
  }, [mrpTotal, subtotal, cart?.coupon, cart?.summary]);

  const value = {
    cart, loading, error,
    itemCount, subtotal, mrpTotal, totalSavings,
    summary: cart?.summary || null,
    availableOffers: cart?.availableOffers || [],
    savedForLater: cart?.savedForLater || [],
    coupon: cart?.coupon || null,
    fetchCart, addItem, updateItem, removeItem, clearCart,
    saveForLater, moveToCart, removeSaved,
    applyCoupon, removeCoupon, applyOffer, removeOffer,
    getItemQuantity, getCartItem, updateItemByVariant,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within CartProvider');
  }
  return context;
}

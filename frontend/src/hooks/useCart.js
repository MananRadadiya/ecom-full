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
   * Add item to cart — requires BOTH productId and variantId
   */
  const addItem = async (productId, quantity = 1, variantId = null) => {
    if (requireAuth('add to cart')) return false;
    try {
      const res = await cartService.addItem(productId, quantity, variantId);
      if (res && res.success === false) {
        throw new Error(res.message);
      }
      setCart(res.data);
      toast.success('Added to cart', { icon: '🛒' });
      return res;
    } catch (err) {
      toast.error(err.message || 'Failed to add item');
      throw err;
    }
  };

  const updateItem = async (itemId, quantity) => {
    if (requireAuth('update cart')) return false;
    try {
      const res = await cartService.updateItem(itemId, quantity);
      if (res && res.success === false) {
        throw new Error(res.message);
      }
      setCart(res.data);
      return res;
    } catch (err) {
      toast.error(err.message || 'Failed to update item');
      throw err;
    }
  };

  const removeItem = async (itemId) => {
    if (requireAuth('remove from cart')) return false;
    try {
      const res = await cartService.removeItem(itemId);
      setCart(res.data);
      toast.success('Removed from cart');
      return res;
    } catch (err) {
      toast.error(err.message || 'Failed to remove item');
      throw err;
    }
  };

  const clearCart = async () => {
    if (requireAuth('clear cart')) return false;
    try {
      await cartService.clearCart();
      setCart(EMPTY_CART);
      toast.success('Cart cleared');
    } catch (err) {
      toast.error(err.message || 'Failed to clear cart');
      throw err;
    }
  };

  const saveForLater = async (itemId) => {
    if (requireAuth('save for later')) return false;
    try {
      const res = await cartService.saveForLater(itemId);
      setCart(res.data);
      toast.success('Saved for later', { icon: '📦' });
      return res;
    } catch (err) {
      toast.error(err.message || 'Failed to save for later');
      throw err;
    }
  };

  const moveToCart = async (savedId) => {
    if (requireAuth('move to cart')) return false;
    try {
      const res = await cartService.moveToCart(savedId);
      setCart(res.data);
      toast.success('Moved to cart', { icon: '🛒' });
      return res;
    } catch (err) {
      toast.error(err.message || 'Failed to move to cart');
      throw err;
    }
  };

  const removeSaved = async (savedId) => {
    if (requireAuth('remove saved item')) return false;
    try {
      const res = await cartService.removeSaved(savedId);
      setCart(res.data);
      toast.success('Removed saved item');
      return res;
    } catch (err) {
      toast.error(err.message || 'Failed to remove saved item');
      throw err;
    }
  };

  const applyCoupon = async (code) => {
    if (requireAuth('apply coupon')) return false;
    try {
      const res = await cartService.applyCoupon(code);
      setCart(res.data);
      toast.success('Coupon applied!', { icon: '🏷️' });
      return res;
    } catch (err) {
      toast.error(err.message || 'Failed to apply coupon');
      throw err;
    }
  };

  const removeCoupon = async () => {
    if (requireAuth('remove coupon')) return false;
    try {
      const res = await cartService.removeCoupon();
      setCart(res.data);
      toast.success('Coupon removed');
      return res;
    } catch (err) {
      toast.error(err.message || 'Failed to remove coupon');
      throw err;
    }
  };

  const applyOffer = async (offerId) => {
    if (requireAuth('apply offer')) return false;
    try {
      const res = await cartService.applyOffer(offerId);
      setCart(res.data);
      toast.success('Offer applied');
      return res;
    } catch (err) {
      toast.error(err.message || 'Failed to apply offer');
      throw err;
    }
  };

  const removeOffer = async () => {
    if (requireAuth('remove offer')) return false;
    try {
      const res = await cartService.removeOffer();
      setCart(res.data);
      toast.success('Offer removed');
      return res;
    } catch (err) {
      toast.error(err.message || 'Failed to remove offer');
      throw err;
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
    if (requireAuth('update cart')) return false;
    try {
      if (quantity <= 0) {
        const item = cart?.items?.find(i => i.variantId === variantId);
        if (item) return await removeItem((item.id || item._id));
        return;
      }

      const item = cart?.items?.find(i => i.variantId === variantId);
      if (item) {
        return await updateItem((item.id || item._id), quantity);
      } else {
        return await addItem(productId, quantity, variantId);
      }
    } catch (err) {
      throw err;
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

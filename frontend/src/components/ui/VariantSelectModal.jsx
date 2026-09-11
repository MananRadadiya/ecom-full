'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import { X, Plus, Minus } from 'lucide-react';
import { useProduct } from '@/hooks/useProduct';
import { useCart } from '@/hooks/useCart';
import { formatPrice } from '@/lib/formatters';

import ProductImageFallback from './ProductImageFallback';


export default function VariantSelectModal({ productSlug, isOpen, onClose }) {
  const { product, loading } = useProduct(productSlug);
  const { cart, addItem, updateItemByVariant } = useCart();
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [mounted, setMounted] = useState(false);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const imageUrl =
    (typeof selectedVariant?.images?.[0] === 'string'
      ? selectedVariant.images[0]
      : selectedVariant?.images?.[0]?.url || selectedVariant?.images?.[0]?.src) ||
    product?.thumbnail ||
    (typeof product?.images?.[0] === 'string'
      ? product.images[0]
      : product?.images?.[0]?.url || product?.images?.[0]?.src) ||
    null;

  useEffect(() => {
    setImageError(false);
  }, [imageUrl, productSlug, isOpen]);

  useEffect(() => {
    if (isOpen) {
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
    } else {
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
      setSelectedVariant(null);
      setImageError(false);
    }
    return () => { 
      document.documentElement.style.overflow = '';
      document.body.style.overflow = ''; 
    };
  }, [isOpen]);

  useEffect(() => {
    if (product && !selectedVariant) {
      setSelectedVariant(product.defaultVariant || product.variants[0]);
    }
  }, [product, selectedVariant]);

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center pointer-events-auto" onClick={(e) => e.stopPropagation()}>
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-ink/40 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-paper w-full sm:w-[480px] max-h-[90vh] sm:rounded-md shadow-overlay flex flex-col animate-slide-up sm:animate-scale-in">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-line shrink-0">
          <h2 className="font-semibold text-lg">Select Variant</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center text-muted hover:text-ink hover:bg-surface-2 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto flex-1">
          {loading || !product ? (
            <div className="flex justify-center items-center py-12">
              <span className="spinner w-8 h-8" />
            </div>
          ) : (
            <div className="flex flex-col gap-6">
              {/* Product Info */}
              <div className="flex gap-4 items-center">
                <div className="relative w-16 h-16 bg-[#E6E2DC] rounded-md overflow-hidden shrink-0 border border-line/50">
                  {imageUrl && !imageError ? (
                    <Image
                      src={imageUrl}
                      alt={product.name || 'Product'}
                      fill
                      unoptimized
                      sizes="64px"
                      className="object-cover"
                      onError={() => setImageError(true)}
                    />
                  ) : (
                    <ProductImageFallback iconSize={20} textSize="text-[8px]" showBorder={false} />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-medium leading-snug truncate">{product.name}</h3>
                  {product.brand && <p className="text-xs text-muted mt-1 truncate">{product.brand.name}</p>}
                </div>
              </div>

              {/* Variants List */}
              <div>
                <h4 className="text-sm font-semibold mb-3 text-muted uppercase tracking-wider">Available Options</h4>
                <div className="flex flex-col gap-2">
                  {product.variants.map((v) => {
                    const isSelected = selectedVariant?.id === v.id;
                    const inv = v.inventory;
                    const variantStock = inv?.quantity !== undefined && inv?.quantity !== null
                      ? Number(inv.quantity)
                      : (v.stock !== undefined && v.stock !== null ? Number(v.stock) : Number(product?.stock ?? 0));
                    const inStock = inv?.status !== 'out_of_stock' && v.stockStatus !== 'out_of_stock' && variantStock > 0;

                    return (
                      <button
                        key={v.id}
                        disabled={!inStock}
                        onClick={() => setSelectedVariant(v)}
                        className={`flex items-center justify-between p-3 border rounded-sm transition-all text-left ${isSelected
                            ? 'border-accent bg-accent/5 ring-1 ring-accent'
                            : !inStock
                              ? 'border-line opacity-50 bg-surface-2 cursor-not-allowed'
                              : 'border-line hover:border-ink cursor-pointer'
                          }`}
                      >
                        <div>
                          <div className="font-medium text-sm text-ink">{v.packLabel}</div>
                          {!inStock && <div className="text-xs text-accent mt-0.5 font-medium">Out of Stock</div>}
                        </div>
                        <div className="text-right">
                          <div className="font-semibold text-sm tnum">{formatPrice(v.price)}</div>
                          {v.mrp > v.price && (
                            <div className="text-xs text-muted line-through tnum">{formatPrice(v.mrp)}</div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        {product && selectedVariant && (
          <div className="p-4 border-t border-line shrink-0 bg-surface-1 sm:rounded-b-md">
            <CartControls
              product={product}
              variant={selectedVariant}
              cart={cart}
              addItem={addItem}
              updateItemByVariant={updateItemByVariant}
              onClose={onClose}
            />
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

function CartControls({ product, variant, cart, addItem, updateItemByVariant, onClose }) {
  const [loading, setLoading] = useState(false);
  const cartItem = cart?.items?.find(i => i.variantId === variant.id);
  const qty = cartItem?.quantity || 0;

  const handleAdd = async () => {
    setLoading(true);
    try {
      const res = await addItem(product.id, 1, variant.id);
      if (res && res.success !== false) {
        onClose();
      }
    } catch {
      // toast handled
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (newQty) => {
    setLoading(true);
    await updateItemByVariant(product.id, variant.id, newQty);
    setLoading(false);
  };

  if (qty > 0) {
    return (
      <div className="flex items-center justify-between h-12 bg-surface-2 rounded-sm border border-line">
        <button
          disabled={loading}
          className="w-12 h-full flex items-center justify-center text-ink-2 hover:bg-surface-3 transition-colors disabled:opacity-50"
          onClick={() => handleUpdate(qty - 1)}
        >
          <Minus size={18} />
        </button>
        <span className="font-semibold tnum">{loading ? <span className="spinner w-4 h-4" /> : qty}</span>
        <button
          disabled={loading}
          className="w-12 h-full flex items-center justify-center text-ink hover:bg-surface-3 transition-colors disabled:opacity-50"
          onClick={() => handleUpdate(qty + 1)}
        >
          <Plus size={18} />
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={handleAdd}
      disabled={loading}
      className="btn btn-primary w-full h-12 text-base"
    >
      {loading ? 'Adding...' : `Add ${variant.packLabel} to Cart`}
    </button>
  );
}

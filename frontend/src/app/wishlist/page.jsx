'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Heart, X } from 'lucide-react';
import { useWishlist } from '@/hooks/useWishlist';
import { useCart } from '@/hooks/useCart';
import ShareWishlist from '@/components/ui/ShareWishlist';

export default function WishlistPage() {
  const { items, loading, removeItem } = useWishlist();
  const { addItem: addCartItem } = useCart();

  const handleMoveToCart = async (item) => {
    try {
      const res = await addCartItem((item.id || item._id), 1);
      if (res && res.success !== false) {
        await removeItem((item.id || item._id));
      }
    } catch {
      // Toast already shown
    }
  };

  if (loading) {
    return <div className="container py-20 grid place-items-center"><span className="spinner w-8 h-8" /></div>;
  }

  if (!items || items.length === 0) {
    return (
      <div className="container py-20">
        <div className="empty">
          <Heart size={30} className="text-line-strong" />
          <h3>Nothing saved yet</h3>
          <p>Tap the heart on any product to keep it here for later.</p>
          <Link href="/shop" className="btn btn-primary mt-2">Browse products</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-12 lg:py-16">
      <div className="flex items-center justify-between gap-4 mb-10">
        <h1 className="text-[clamp(1.8rem,3vw,2.4rem)]">
          Saved <span className="text-muted tnum">({items.length})</span>
        </h1>
        <ShareWishlist />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4 border-t border-line">
        {items.map((item) => {
          const inStock = Number(item.stock ?? 0) > 0 || item.hasVariants;
          return (
            <div key={(item.id || item._id)} className="flex gap-4 py-6 border-b border-line">
              <Link href={`/product/${item.slug}`} className="relative w-24 h-24 shrink-0 bg-surface-2 rounded-md overflow-hidden">
                {item.thumbnail || item.images?.[0] ? (
                  <Image src={item.thumbnail || item.images[0]} alt={item.name} fill className="object-cover" sizes="96px" />
                ) : null}
              </Link>

              <div className="flex-1 min-w-0 flex flex-col">
                <div className="flex items-start justify-between gap-2">
                  <Link href={`/product/${item.slug}`} className="font-sans text-sm font-semibold leading-snug hover:text-accent">
                    {item.name}
                  </Link>
                  <button onClick={() => removeItem((item.id || item._id))} aria-label={`Remove ${item.name}`}
                    className="text-muted hover:text-ink transition-colors p-1 -mr-1 -mt-1">
                    <X size={17} />
                  </button>
                </div>

                <div className="price mt-1">
                  <span className="price-now tnum">₹{Number(item.price).toFixed(0)}</span>
                  {item.mrp > item.price && <span className="price-was tnum">₹{Number(item.mrp).toFixed(0)}</span>}
                </div>
                <span className={`text-meta mt-0.5 ${inStock ? 'text-muted' : 'text-accent'}`}>
                  {inStock ? 'In stock' : 'Out of stock'}
                </span>

                <button onClick={() => handleMoveToCart(item)} disabled={!inStock} className="btn btn-ghost btn-sm mt-auto self-start">
                  Move to bag
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Plus, Minus, X, ShoppingBag, Bookmark, RotateCcw, Tag, ChevronRight, Truck, ArrowRight, Percent } from 'lucide-react';
import { useCart } from '@/hooks/useCart';
import { formatPrice } from '@/lib/formatters';
import { useSettings } from '@/context/SettingsContext';
import OfferSelectionModal from '@/components/ui/OfferSelectionModal';

const GST_RATE = 5;

/* ────────────────────────────────────────────
   Confetti Celebration Component
   Fires ribbons + confetti when triggered
   ──────────────────────────────────────────── */
function ConfettiCelebration({ active, onDone }) {
  const canvasRef = useRef(null);
  const animRef = useRef(null);

  useEffect(() => {
    if (!active || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = [
      '#e8734a', '#d4603b', '#f0a868', '#ffd166',
      '#06d6a0', '#118ab2', '#ef476f', '#8338ec',
      '#ff6b6b', '#4ecdc4', '#ffe66d', '#a8e6cf'
    ];

    const particles = [];
    const ribbons = [];
    const PARTICLE_COUNT = 120;
    const RIBBON_COUNT = 18;

    // Create confetti particles
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height * -1 - 20,
        w: Math.random() * 8 + 4,
        h: Math.random() * 4 + 2,
        color: colors[Math.floor(Math.random() * colors.length)],
        vx: (Math.random() - 0.5) * 4,
        vy: Math.random() * 3 + 2,
        rotation: Math.random() * 360,
        rotSpeed: (Math.random() - 0.5) * 12,
        opacity: 1,
        shape: Math.random() > 0.5 ? 'rect' : 'circle',
      });
    }

    // Create ribbon streamers
    for (let i = 0; i < RIBBON_COUNT; i++) {
      ribbons.push({
        x: Math.random() * canvas.width,
        y: -Math.random() * 200 - 50,
        w: Math.random() * 6 + 3,
        h: Math.random() * 40 + 25,
        color: colors[Math.floor(Math.random() * colors.length)],
        vx: (Math.random() - 0.5) * 2,
        vy: Math.random() * 2.5 + 1.5,
        wave: Math.random() * Math.PI * 2,
        waveSpeed: Math.random() * 0.06 + 0.02,
        opacity: 0.85,
      });
    }

    let frame = 0;
    const maxFrames = 180; // ~3 seconds

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      frame++;
      const fadeOut = frame > maxFrames - 40 ? (maxFrames - frame) / 40 : 1;

      // Draw ribbons
      ribbons.forEach(r => {
        r.y += r.vy;
        r.wave += r.waveSpeed;
        r.x += Math.sin(r.wave) * 1.5 + r.vx;
        ctx.save();
        ctx.globalAlpha = r.opacity * fadeOut;
        ctx.fillStyle = r.color;
        // Wavy ribbon
        ctx.beginPath();
        const segments = 6;
        const segH = r.h / segments;
        for (let s = 0; s < segments; s++) {
          const sx = r.x + Math.sin(r.wave + s * 0.5) * 8;
          ctx.fillRect(sx, r.y + s * segH, r.w, segH + 1);
        }
        ctx.restore();
      });

      // Draw particles
      particles.forEach(p => {
        p.y += p.vy;
        p.x += p.vx;
        p.rotation += p.rotSpeed;
        p.vy += 0.04; // gravity
        ctx.save();
        ctx.globalAlpha = p.opacity * fadeOut;
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.fillStyle = p.color;
        if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
        ctx.restore();
      });

      if (frame < maxFrames) {
        animRef.current = requestAnimationFrame(draw);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        onDone?.();
      }
    }

    animRef.current = requestAnimationFrame(draw);
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [active, onDone]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        pointerEvents: 'none',
      }}
    />
  );
}


export default function CartPage() {
  const {
    cart, loading, updateItem, removeItem, applyCoupon, removeCoupon,
    savedForLater, saveForLater, moveToCart, removeSaved, summary, applyOffer, removeOffer, availableOffers
  } = useCart();
  const { freeDeliveryThreshold, minOrderAmount } = useSettings();
  const [coupon, setCoupon] = useState('');
  const [couponMsg, setCouponMsg] = useState(null);
  const [showOffersModal, setShowOffersModal] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);

  // Refs for smart sticky
  const itemsColRef = useRef(null);
  const summaryColRef = useRef(null);
  const gridRef = useRef(null);

  // Smart sticky: whichever column is shorter gets position:sticky
  useEffect(() => {
    function updateSticky() {
      if (!itemsColRef.current || !summaryColRef.current) return;
      const itemsH = itemsColRef.current.scrollHeight;
      const summaryH = summaryColRef.current.scrollHeight;
      const headerOffset = 'calc(var(--header-h) + 24px)';

      // On mobile, grid items stack and sticky shouldn't apply to columns
      if (window.innerWidth < 1024) {
        itemsColRef.current.style.position = 'static';
        summaryColRef.current.style.position = 'static';
        return;
      }

      if (itemsH <= summaryH) {
        // Products are shorter → make products sticky, summary scrolls
        itemsColRef.current.style.position = 'sticky';
        itemsColRef.current.style.top = headerOffset;
        itemsColRef.current.style.alignSelf = 'start';

        summaryColRef.current.style.position = 'static';
        summaryColRef.current.style.top = 'auto';
        summaryColRef.current.style.alignSelf = 'auto';
      } else {
        // Summary is shorter → make summary sticky, products scroll
        itemsColRef.current.style.position = 'static';
        itemsColRef.current.style.top = 'auto';
        itemsColRef.current.style.alignSelf = 'auto';

        summaryColRef.current.style.position = 'sticky';
        summaryColRef.current.style.top = headerOffset;
        summaryColRef.current.style.alignSelf = 'start';
      }

      // Ensure the inner summary doesn't interfere
      const inner = summaryColRef.current.querySelector('.cart-summary');
      if (inner) {
        inner.style.position = 'static';
        inner.style.top = 'auto';
      }
    }

    updateSticky();
    window.addEventListener('resize', updateSticky);

    // Also re-check when cart changes
    const timeout = setTimeout(updateSticky, 300);
    return () => {
      window.removeEventListener('resize', updateSticky);
      clearTimeout(timeout);
    };
  }, [cart, savedForLater]);

  // Wrap applyOffer to trigger confetti and stay in modal
  const handleApplyOffer = useCallback(async (offerId) => {
    await applyOffer(offerId);
    setShowConfetti(true);
  }, [applyOffer]);

  const handleConfettiDone = useCallback(() => {
    setShowConfetti(false);
  }, []);

  if (loading) {
    return (
      <div className="container py-20 grid place-items-center">
        <div className="flex flex-col items-center animate-fade-in">
          <span className="spinner w-8 h-8" />
          <p className="text-sm text-muted mt-4">Loading your bag…</p>
        </div>
      </div>
    );
  }

  const items = cart?.items || [];
  const hasSaved = savedForLater.length > 0;

  if (items.length === 0 && !hasSaved) {
    return (
      <div className="container py-20">
        <div className="flex flex-col items-center justify-center py-20 px-5 text-center gap-4 animate-rise-in">
          <div className="w-20 h-20 grid place-items-center rounded-full bg-surface-2 text-muted mb-2 animate-scale-in">
            <ShoppingBag size={32} strokeWidth={1.5} />
          </div>
          <h3 className="text-2xl font-semibold tracking-[-0.025em] text-ink">Your bag is empty</h3>
          <p className="text-sm text-ink-2 max-w-[320px] leading-relaxed">Nothing added yet. Start with this week&apos;s fresh picks.</p>
          <Link href="/shop" className="btn btn-primary mt-2">Start shopping</Link>
        </div>
      </div>
    );
  }

  const subtotal = summary?.baseSubtotal || items.reduce((s, i) => s + i.price * i.quantity, 0);
  const mrpTotal = summary?.mrpTotal || items.reduce((s, i) => s + (i.mrp || i.price) * i.quantity, 0);
  const savings = summary?.productDiscount || (mrpTotal - subtotal);
  const offerDiscount = summary?.offerDiscount || 0;
  const couponDiscount = summary?.couponDiscount || cart?.coupon?.discount || 0;
  const discountedSubtotal = subtotal - offerDiscount - couponDiscount;
  const delivery = summary?.delivery !== undefined ? summary.delivery : (subtotal >= freeDeliveryThreshold ? 0 : 40);
  const remainingForFreeDelivery = freeDeliveryThreshold - subtotal;
  const total = summary?.finalTotal || (discountedSubtotal + delivery);
  const deliveryProgress = Math.min(100, (subtotal / freeDeliveryThreshold) * 100);

  // GST is inclusive in prices — shown as a derived breakdown of (subtotal - coupon)
  const taxable = (subtotal - couponDiscount) / (1 + GST_RATE / 100);
  const gstTotal = (subtotal - couponDiscount) - taxable;

  const handleCoupon = async () => {
    if (!coupon.trim()) return;
    try {
      await applyCoupon(coupon.trim());
      setCouponMsg({ ok: true, text: 'Coupon applied successfully!' });
      setShowConfetti(true);
    } catch {
      setCouponMsg({ ok: false, text: 'Invalid or expired code' });
    }
  };

  return (
    <div className="container pt-12 pb-16 lg:pt-14 lg:pb-20">
      <ConfettiCelebration active={showConfetti} onDone={handleConfettiDone} />

      {/* Page header */}
      <div className="mb-7">
        <h1 className="font-display text-[clamp(1.75rem,3vw,2.25rem)] font-bold tracking-[-0.035em] flex items-center gap-3 text-ink">
          Your bag
          <span className="text-[0.8125rem] font-semibold text-muted bg-surface-2 py-1 px-3.5 rounded-full tracking-normal tabular-nums">{items.length}</span>
        </h1>
      </div>

      {/* Free delivery progress */}
      {items.length > 0 && remainingForFreeDelivery > 0 && (
        <div className="mb-7 p-3.5 px-4.5 bg-surface-2 rounded-xl border border-line animate-rise-in">
          <div className="flex items-center gap-2.5 text-[0.8125rem] text-ink-2">
            <Truck size={16} className="text-accent shrink-0" />
            <span>Add <strong className="text-ink font-semibold">{formatPrice(remainingForFreeDelivery)}</strong> more for <strong className="text-ink font-semibold">free delivery</strong></span>
          </div>
          <div className="mt-2.5 h-1 rounded-full bg-[oklch(0.90_0.005_78)] overflow-hidden">
            <div className="h-full rounded-full bg-[linear-gradient(90deg,var(--accent),oklch(0.68_0.12_55))] transition-[width] duration-800 ease-out" style={{ width: `${deliveryProgress}%` }} />
          </div>
        </div>
      )}

      {items.length > 0 && delivery === 0 && (
        <div className="mb-7 p-3.5 px-4.5 rounded-xl border animate-rise-in bg-[oklch(0.955_0.025_140)] border-[oklch(0.88_0.05_140)]">
          <div className="flex items-center gap-2.5 text-[0.8125rem] text-ink-2">
            <Truck size={16} className="text-accent shrink-0" />
            <span>🎉 You&apos;ve unlocked <strong className="text-ink font-semibold">free delivery!</strong></span>
          </div>
        </div>
      )}

      <div className="grid gap-10 lg:grid-cols-[1fr_380px] lg:gap-12 lg:items-start" ref={gridRef}>
        {/* Left: Cart items */}
        <div ref={itemsColRef}>
          {items.length > 0 ? (
            <div className="flex flex-col gap-4">
              {items.map((item, index) => {
                const discountPercent = item.mrp > item.price
                  ? Math.round(((item.mrp - item.price) / item.mrp) * 100)
                  : 0;

                return (
                  <div
                    key={item.id || item._id}
                    className="group relative flex gap-4.5 p-5.5 bg-surface-1 rounded-2xl border border-line transition-all duration-250 ease-out hover:border-line-strong hover:shadow-[0_8px_32px_-8px_oklch(0.2_0.02_60_/_0.12)] hover:-translate-y-0.5 animate-rise-in"
                    style={{ animationDelay: `${index * 60}ms` }}
                  >
                    {/* Product image with discount badge */}
                    <div className="relative shrink-0">
                      <div className="relative w-[110px] h-[110px] sm:w-[120px] sm:h-[120px] rounded-xl overflow-hidden bg-surface-2">
                        {item.product?.thumbnail ? (
                          <Image src={item.product.thumbnail} alt={item.product.name} fill className="object-cover transition-transform duration-450 ease-out group-hover:scale-106" sizes="120px" />
                        ) : null}
                      </div>
                      {discountPercent > 0 && (
                        <span className="absolute top-1.5 left-1.5 text-[9px] font-bold tracking-[0.04em] uppercase py-0.75 px-1.75 rounded-md bg-ink text-paper leading-none z-[2] whitespace-nowrap">
                          {discountPercent}% OFF
                        </span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col">
                      {/* Top row: name + remove */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <Link href={`/product/${item.product?.slug || item.productId}`} className="text-[0.9375rem] font-semibold tracking-[-0.015em] leading-[1.35] text-ink block transition-colors duration-150 hover:text-accent">
                            {item.product?.name}
                          </Link>
                          {item.packLabel && <span className="inline-block text-xs text-muted mt-0.5 font-medium">{item.packLabel}</span>}
                        </div>
                        <button
                          onClick={() => removeItem(item.id || item._id)}
                          aria-label={`Remove ${item.product?.name}`}
                          className="w-8 h-8 grid place-items-center rounded-lg text-muted shrink-0 transition-all duration-200 hover:bg-[oklch(0.94_0.025_15)] hover:text-[oklch(0.52_0.16_20)]"
                        >
                          <X size={16} />
                        </button>
                      </div>

                      {/* Price row */}
                      <div className="flex flex-wrap items-baseline gap-2 mt-2">
                        <div className="flex items-baseline gap-2 shrink-0">
                          <span className="text-[1.0625rem] font-bold tabular-nums tracking-[-0.015em] text-ink">{formatPrice(item.price * item.quantity)}</span>
                          {item.mrp > item.price && (
                            <span className="text-[0.8125rem] text-muted line-through tabular-nums">{formatPrice(item.mrp * item.quantity)}</span>
                          )}
                        </div>
                        {discountPercent > 0 && (
                          <span className="text-[0.6875rem] font-semibold text-[oklch(0.50_0.13_145)] bg-[oklch(0.96_0.025_145)] py-0.5 px-2 rounded-full whitespace-nowrap">
                            You save {formatPrice((item.mrp - item.price) * item.quantity)}
                          </span>
                        )}
                      </div>

                      {/* Bottom row: stepper + actions */}
                      <div className="flex flex-wrap items-center justify-between gap-3 mt-3.5">
                        <div className="inline-flex items-center h-10 border-[1.5px] border-line-strong rounded-[10px] overflow-hidden bg-paper transition-colors duration-200 hover:border-ink">
                          <button
                            onClick={() => updateItem(item.id || item._id, Math.max(1, item.quantity - 1))}
                            disabled={item.quantity <= 1}
                            aria-label="Remove one"
                            className="w-10 h-full grid place-items-center min-w-[44px] min-h-[44px] text-ink transition-colors duration-150 hover:not(:disabled):bg-surface-2 active:not(:disabled):bg-surface-3 disabled:opacity-25 disabled:cursor-not-allowed"
                          >
                            <Minus size={14} />
                          </button>
                          <span className="min-w-[36px] text-center text-sm font-bold tabular-nums select-none text-ink">{item.quantity}</span>
                          <button
                            onClick={() => updateItem(item.id || item._id, item.quantity + 1)}
                            aria-label="Add one"
                            className="w-10 h-full grid place-items-center min-w-[44px] min-h-[44px] text-ink transition-colors duration-150 hover:not(:disabled):bg-surface-2 active:not(:disabled):bg-surface-3 disabled:opacity-25 disabled:cursor-not-allowed"
                          >
                            <Plus size={14} />
                          </button>
                        </div>

                        <button
                          onClick={() => saveForLater(item.id || item._id)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-accent transition-colors duration-200 py-1"
                        >
                          <Bookmark size={13} /> Save for later
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-muted pt-6">Your bag is empty, but you have saved items below.</p>
          )}

          {/* Saved for later */}
          {hasSaved && (
            <div className="mt-[52px]">
              <h2 className="font-display text-[1.2rem] font-semibold tracking-[-0.02em] flex items-center gap-2.5 mb-4 text-ink">
                Saved for later
                <span className="text-xs font-semibold text-muted bg-surface-2 py-0.75 px-2.75 rounded-full tabular-nums">{savedForLater.length}</span>
              </h2>
              <div className="flex flex-col gap-2.5">
                {savedForLater.map((item, index) => (
                  <div
                    key={item.id || item._id}
                    className="flex gap-3.5 p-4 bg-surface-1 rounded-xl border border-line transition-all duration-200 hover:border-line-strong hover:shadow-[0_4px_20px_-8px_oklch(0.2_0.02_60_/_0.08)] animate-rise-in"
                    style={{ animationDelay: `${index * 60}ms` }}
                  >
                    <div className="relative w-20 h-20 shrink-0 rounded-lg overflow-hidden bg-surface-2">
                      {item.product?.thumbnail ? (
                        <Image src={item.product.thumbnail} alt={item.product?.name} fill className="object-cover" sizes="80px" />
                      ) : null}
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="text-[0.9375rem] font-semibold tracking-[-0.015em] leading-[1.35] text-ink block">{item.product?.name}</h3>
                          {item.packLabel && <span className="inline-block text-xs text-muted mt-0.5 font-medium">{item.packLabel}</span>}
                        </div>
                        <button onClick={() => removeSaved(item.id || item._id)} aria-label="Remove" className="w-8 h-8 grid place-items-center rounded-lg text-muted shrink-0 transition-all duration-200 hover:bg-[oklch(0.94_0.025_15)] hover:text-[oklch(0.52_0.16_20)]">
                          <X size={15} />
                        </button>
                      </div>
                      <div className="flex items-baseline gap-2 shrink-0 mt-1">
                        <span className="text-[1.0625rem] font-bold tabular-nums tracking-[-0.015em] text-ink">{formatPrice(item.price)}</span>
                        {item.mrp > item.price && <span className="text-[0.8125rem] text-muted line-through tabular-nums">{formatPrice(item.mrp)}</span>}
                      </div>
                      <button onClick={() => moveToCart(item.id || item._id)} className="inline-flex items-center gap-1.5 mt-auto pt-2.5 text-[0.8125rem] font-semibold text-ink hover:text-accent self-start transition-colors duration-200">
                        <RotateCcw size={13} /> Move to bag
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Order Summary */}
        {items.length > 0 && (
          <aside className="relative" ref={summaryColRef}>
            <div className="cart-summary p-7 bg-[var(--bg-surface)] rounded-2xl border border-line shadow-[0_8px_40px_-12px_oklch(0.2_0.02_60_/_0.1)] animate-rise-in overflow-hidden relative">
              <h2 className="text-[0.6875rem] font-bold uppercase tracking-[0.12em] text-muted mb-5 pb-4 border-b border-line">Order summary</h2>

              <div className="flex flex-col gap-3">
                <SummaryRow label="Item Total" value={formatPrice(mrpTotal)} muted />
                {savings > 0 && <SummaryRow label="Product Discounts" value={`−${formatPrice(savings)}`} accent />}
                <SummaryRow label="Subtotal" value={formatPrice(subtotal)} />
                {offerDiscount > 0 && <SummaryRow label={`Offer (${summary?.appliedOffer?.title || 'Applied'})`} value={`−${formatPrice(offerDiscount)}`} accent />}
                {couponDiscount > 0 && <SummaryRow label={`Coupon (${cart?.coupon?.code || 'Applied'})`} value={`−${formatPrice(couponDiscount)}`} accent />}
                <SummaryRow label="Delivery" value={delivery === 0 ? 'Free' : formatPrice(delivery)} free={delivery === 0} />
                {summary?.deliveryDiscount > 0 && <SummaryRow label="Delivery Discount" value={`−${formatPrice(summary.deliveryDiscount)}`} accent />}
              </div>

              {/* GST breakdown */}
              <div className="flex flex-col gap-2 mt-4 pt-4 border-t border-dashed border-line">
                <div className="flex justify-between text-xs text-muted tabular-nums"><span>Taxable value</span><span>₹{taxable.toFixed(2)}</span></div>
                <div className="flex justify-between text-xs text-muted tabular-nums"><span>CGST ({GST_RATE / 2}%)</span><span>₹{(gstTotal / 2).toFixed(2)}</span></div>
                <div className="flex justify-between text-xs text-muted tabular-nums"><span>SGST ({GST_RATE / 2}%)</span><span>₹{(gstTotal / 2).toFixed(2)}</span></div>
              </div>

              {/* Total */}
              <div className="flex items-center justify-between pt-5 mt-5 border-t-2 border-ink">
                <span className="font-semibold text-[0.9375rem] tracking-[-0.01em] text-ink">Total</span>
                <span className="text-2xl font-bold tabular-nums tracking-[-0.025em] text-ink">{formatPrice(total)}</span>
              </div>

              {/* Coupon */}
              <div className="mt-6 pt-6 border-t border-line">
                {cart.coupon ? (
                  <div className="flex items-center justify-between py-3 px-4 bg-[oklch(0.96_0.025_140)] border border-[oklch(0.88_0.05_140)] rounded-[10px]">
                    <div className="flex items-center gap-2 text-[0.8125rem] text-[oklch(0.42_0.10_140)]">
                      <Tag size={14} />
                      <span><strong className="font-semibold">{cart.coupon.code}</strong> applied</span>
                    </div>
                    <button onClick={() => removeCoupon()} className="text-xs text-muted underline underline-offset-2 transition-colors duration-150 hover:text-ink">Remove</button>
                  </div>
                ) : (
                  <div>
                    <div className="relative flex items-center">
                      <input
                        type="text"
                        placeholder="Enter coupon code"
                        value={coupon}
                        onChange={e => setCoupon(e.target.value)}
                        className="w-full h-12 pr-[82px] pl-4 bg-surface-2 border-[1.5px] border-line rounded-xl text-sm font-sans text-ink uppercase placeholder:normal-case placeholder:text-muted outline-none transition-all duration-250 ease-out focus:border-accent focus:bg-paper focus:shadow-[0_0_0_3px_oklch(0.58_0.14_42_/_0.08)]"
                        onKeyDown={e => e.key === 'Enter' && handleCoupon()}
                      />
                      <button onClick={handleCoupon} className="absolute right-1.5 text-[0.8125rem] font-bold font-sans text-accent py-2 px-3.5 rounded-lg transition-colors duration-150 hover:bg-accent-wash">Apply</button>
                    </div>
                    {couponMsg && (
                      <p className={`text-xs mt-2 font-medium ${couponMsg.ok ? 'text-[oklch(0.48_0.12_140)]' : 'text-[oklch(0.52_0.16_22)]'}`}>
                        {couponMsg.text}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Offers Button */}
              {availableOffers?.length > 0 && (
                <button
                  onClick={() => setShowOffersModal(true)}
                  className="group flex items-center justify-between w-full p-3.5 px-4 mt-5 bg-surface-2 border-[1.5px] border-line rounded-xl text-left cursor-pointer transition-all duration-250 ease-out hover:border-accent hover:bg-[oklch(0.97_0.012_45)]"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 grid place-items-center rounded-[10px] bg-accent-wash text-accent shrink-0 transition-transform duration-300 ease-out group-hover:scale-110 group-hover:-rotate-3">
                      <Tag size={16} />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-ink tracking-[-0.01em]">View all offers</h3>
                      <p className="text-xs text-muted mt-0.5">
                        {summary?.appliedOffer ? '1 offer applied' : `${availableOffers.length} offers available`}
                      </p>
                    </div>
                  </div>
                  <ChevronRight size={16} className="text-muted shrink-0 transition-all duration-250 ease-out group-hover:text-accent group-hover:translate-x-0.75" />
                </button>
              )}

              {/* CTA */}
              {discountedSubtotal < minOrderAmount ? (
                <div className="mt-6 text-center">
                  <p className="text-[0.8125rem] text-[oklch(0.52_0.16_22)] font-medium mb-3">Minimum order is {formatPrice(minOrderAmount)}</p>
                  <button className="flex items-center justify-center gap-2 w-full h-[52px] bg-surface-3 text-muted text-[0.9375rem] font-semibold tracking-[-0.01em] rounded-xl cursor-not-allowed" disabled>
                    Add {formatPrice(minOrderAmount - discountedSubtotal)} more to checkout
                  </button>
                </div>
              ) : (
                <Link href="/checkout" className="relative overflow-hidden flex items-center justify-center gap-2 w-full h-[52px] mt-6 bg-ink text-paper text-[0.9375rem] font-semibold tracking-[-0.01em] rounded-xl cursor-pointer transition-all duration-300 ease-out hover:bg-accent hover:-translate-y-px hover:shadow-[0_8px_28px_-6px_oklch(0.5_0.14_42_/_0.45)] active:translate-y-0 active:bg-accent-hover active:shadow-[0_4px_16px_-4px_oklch(0.5_0.14_42_/_0.3)] after:content-[''] after:absolute after:inset-0 after:bg-[linear-gradient(135deg,transparent_30%,oklch(1_0_0_/_0.06)_100%)] after:opacity-0 hover:after:opacity-100 after:transition-opacity after:duration-300">
                  Proceed to checkout
                  <ArrowRight size={16} />
                </Link>
              )}
            </div>
          </aside>
        )}
      </div>

      <OfferSelectionModal
        isOpen={showOffersModal}
        onClose={() => setShowOffersModal(false)}
        availableOffers={availableOffers}
        applyOffer={handleApplyOffer}
        removeOffer={removeOffer}
        appliedOfferId={summary?.appliedOffer?.id}
        manualOfferId={summary?.manualOfferId}
      />
    </div>
  );
}

function SummaryRow({ label, value, muted, accent, free }) {
  return (
    <div className="flex items-center justify-between text-sm tabular-nums">
      <span className={`text-ink-2 ${muted ? 'text-muted' : ''}`}>{label}</span>
      <span className={`${muted ? 'text-muted line-through font-normal' : accent ? 'text-accent font-semibold' : free ? 'text-[oklch(0.50_0.12_145)] font-semibold' : 'font-medium text-ink'}`}>{value}</span>
    </div>
  );
}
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
        <div className="cart-loader">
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
        <div className="cart-empty">
          <div className="cart-empty-icon">
            <ShoppingBag size={32} strokeWidth={1.5} />
          </div>
          <h3>Your bag is empty</h3>
          <p>Nothing added yet. Start with this week&apos;s fresh picks.</p>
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
    <div className="cart-page container">
      <ConfettiCelebration active={showConfetti} onDone={handleConfettiDone} />

      {/* Page header */}
      <div className="cart-header">
        <h1 className="cart-title">
          Your bag
          <span className="cart-count">{items.length}</span>
        </h1>
      </div>

      {/* Free delivery progress */}
      {items.length > 0 && remainingForFreeDelivery > 0 && (
        <div className="cart-delivery-bar">
          <div className="cart-delivery-bar-inner">
            <Truck size={16} className="cart-delivery-icon" />
            <span>Add <strong>{formatPrice(remainingForFreeDelivery)}</strong> more for <strong>free delivery</strong></span>
          </div>
          <div className="cart-delivery-progress">
            <div className="cart-delivery-progress-fill" style={{ width: `${deliveryProgress}%` }} />
          </div>
        </div>
      )}

      {items.length > 0 && delivery === 0 && (
        <div className="cart-delivery-bar cart-delivery-bar--free">
          <div className="cart-delivery-bar-inner">
            <Truck size={16} />
            <span>🎉 You&apos;ve unlocked <strong>free delivery!</strong></span>
          </div>
        </div>
      )}

      <div className="cart-grid" ref={gridRef}>
        {/* Left: Cart items */}
        <div className="cart-items-col" ref={itemsColRef}>
          {items.length > 0 ? (
            <div className="cart-items-list">
              {items.map((item, index) => {
                const discountPercent = item.mrp > item.price
                  ? Math.round(((item.mrp - item.price) / item.mrp) * 100)
                  : 0;

                return (
                  <div
                    key={item.id || item._id}
                    className="cart-item"
                    style={{ animationDelay: `${index * 60}ms` }}
                  >
                    {/* Product image with discount badge */}
                    <div className="cart-item-image-wrap">
                      <div className="cart-item-image">
                        {item.product?.thumbnail ? (
                          <Image src={item.product.thumbnail} alt={item.product.name} fill className="object-cover" sizes="120px" />
                        ) : null}
                      </div>
                      {discountPercent > 0 && (
                        <span className="cart-item-discount-badge">
                          {discountPercent}% OFF
                        </span>
                      )}
                    </div>

                    <div className="cart-item-body">
                      {/* Top row: name + remove */}
                      <div className="cart-item-top">
                        <div className="cart-item-info">
                          <Link href={`/product/${item.product?.slug || item.productId}`} className="cart-item-name">
                            {item.product?.name}
                          </Link>
                          {item.packLabel && <span className="cart-item-variant">{item.packLabel}</span>}
                        </div>
                        <button
                          onClick={() => removeItem(item.id || item._id)}
                          aria-label={`Remove ${item.product?.name}`}
                          className="cart-item-remove"
                        >
                          <X size={16} />
                        </button>
                      </div>

                      {/* Price row */}
                      <div className="cart-item-price-row">
                        <div className="cart-item-price">
                          <span className="cart-item-price-now">{formatPrice(item.price * item.quantity)}</span>
                          {item.mrp > item.price && (
                            <span className="cart-item-price-was">{formatPrice(item.mrp * item.quantity)}</span>
                          )}
                        </div>
                        {discountPercent > 0 && (
                          <span className="cart-item-savings">
                            You save {formatPrice((item.mrp - item.price) * item.quantity)}
                          </span>
                        )}
                      </div>

                      {/* Bottom row: stepper + actions */}
                      <div className="cart-item-bottom">
                        <div className="cart-stepper">
                          <button
                            onClick={() => updateItem(item.id || item._id, Math.max(1, item.quantity - 1))}
                            disabled={item.quantity <= 1}
                            aria-label="Remove one"
                          >
                            <Minus size={14} />
                          </button>
                          <span className="cart-stepper-qty">{item.quantity}</span>
                          <button
                            onClick={() => updateItem(item.id || item._id, item.quantity + 1)}
                            aria-label="Add one"
                          >
                            <Plus size={14} />
                          </button>
                        </div>

                        <button
                          onClick={() => saveForLater(item.id || item._id)}
                          className="cart-item-save"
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
            <div className="cart-saved-section">
              <h2 className="cart-saved-title">
                Saved for later
                <span className="cart-saved-count">{savedForLater.length}</span>
              </h2>
              <div className="cart-saved-list">
                {savedForLater.map((item, index) => (
                  <div
                    key={item.id || item._id}
                    className="cart-saved-item"
                    style={{ animationDelay: `${index * 60}ms` }}
                  >
                    <div className="cart-saved-item-image">
                      {item.product?.thumbnail ? (
                        <Image src={item.product.thumbnail} alt={item.product?.name} fill className="object-cover" sizes="80px" />
                      ) : null}
                    </div>
                    <div className="cart-saved-item-body">
                      <div className="cart-item-top">
                        <div className="cart-item-info">
                          <h3 className="cart-item-name">{item.product?.name}</h3>
                          {item.packLabel && <span className="cart-item-variant">{item.packLabel}</span>}
                        </div>
                        <button onClick={() => removeSaved(item.id || item._id)} aria-label="Remove" className="cart-item-remove">
                          <X size={15} />
                        </button>
                      </div>
                      <div className="cart-item-price" style={{ marginTop: '4px' }}>
                        <span className="cart-item-price-now">{formatPrice(item.price)}</span>
                        {item.mrp > item.price && <span className="cart-item-price-was">{formatPrice(item.mrp)}</span>}
                      </div>
                      <button onClick={() => moveToCart(item.id || item._id)} className="cart-saved-move">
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
          <aside className="cart-summary-col" ref={summaryColRef}>
            <div className="cart-summary">
              <h2 className="cart-summary-heading">Order summary</h2>

              <div className="cart-summary-rows">
                <SummaryRow label="Item Total" value={formatPrice(mrpTotal)} muted />
                {savings > 0 && <SummaryRow label="Product Discounts" value={`−${formatPrice(savings)}`} accent />}
                <SummaryRow label="Subtotal" value={formatPrice(subtotal)} />
                {offerDiscount > 0 && <SummaryRow label={`Offer (${summary?.appliedOffer?.title || 'Applied'})`} value={`−${formatPrice(offerDiscount)}`} accent />}
                {couponDiscount > 0 && <SummaryRow label={`Coupon (${cart?.coupon?.code || 'Applied'})`} value={`−${formatPrice(couponDiscount)}`} accent />}
                <SummaryRow label="Delivery" value={delivery === 0 ? 'Free' : formatPrice(delivery)} free={delivery === 0} />
                {summary?.deliveryDiscount > 0 && <SummaryRow label="Delivery Discount" value={`−${formatPrice(summary.deliveryDiscount)}`} accent />}
              </div>

              {/* GST breakdown */}
              <div className="cart-summary-tax">
                <div className="cart-summary-tax-row"><span>Taxable value</span><span>₹{taxable.toFixed(2)}</span></div>
                <div className="cart-summary-tax-row"><span>CGST ({GST_RATE / 2}%)</span><span>₹{(gstTotal / 2).toFixed(2)}</span></div>
                <div className="cart-summary-tax-row"><span>SGST ({GST_RATE / 2}%)</span><span>₹{(gstTotal / 2).toFixed(2)}</span></div>
              </div>

              {/* Total */}
              <div className="cart-summary-total">
                <span>Total</span>
                <span className="cart-summary-total-value">{formatPrice(total)}</span>
              </div>

              {/* Coupon */}
              <div className="cart-summary-coupon">
                {cart.coupon ? (
                  <div className="cart-coupon-applied">
                    <div className="cart-coupon-applied-info">
                      <Tag size={14} />
                      <span><strong>{cart.coupon.code}</strong> applied</span>
                    </div>
                    <button onClick={() => removeCoupon()} className="cart-coupon-remove">Remove</button>
                  </div>
                ) : (
                  <div>
                    <div className="cart-coupon-input-wrap">
                      <input
                        type="text"
                        placeholder="Enter coupon code"
                        value={coupon}
                        onChange={e => setCoupon(e.target.value)}
                        className="cart-coupon-input"
                        onKeyDown={e => e.key === 'Enter' && handleCoupon()}
                      />
                      <button onClick={handleCoupon} className="cart-coupon-apply">Apply</button>
                    </div>
                    {couponMsg && (
                      <p className={`cart-coupon-msg ${couponMsg.ok ? 'cart-coupon-msg--ok' : 'cart-coupon-msg--err'}`}>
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
                  className="cart-offers-btn"
                >
                  <div className="cart-offers-btn-left">
                    <div className="cart-offers-icon">
                      <Tag size={16} />
                    </div>
                    <div>
                      <h3 className="cart-offers-title">View all offers</h3>
                      <p className="cart-offers-sub">
                        {summary?.appliedOffer ? '1 offer applied' : `${availableOffers.length} offers available`}
                      </p>
                    </div>
                  </div>
                  <ChevronRight size={16} className="cart-offers-chevron" />
                </button>
              )}

              {/* CTA */}
              {discountedSubtotal < minOrderAmount ? (
                <div className="cart-summary-cta">
                  <p className="cart-min-order-msg">Minimum order is {formatPrice(minOrderAmount)}</p>
                  <button className="cart-checkout-btn cart-checkout-btn--disabled" disabled>
                    Add {formatPrice(minOrderAmount - discountedSubtotal)} more to checkout
                  </button>
                </div>
              ) : (
                <Link href="/checkout" className="cart-checkout-btn">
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
    <div className="cart-summary-row">
      <span className={`cart-summary-row-label ${muted ? 'cart-summary-row--muted' : ''}`}>{label}</span>
      <span className={`cart-summary-row-value ${accent ? 'cart-summary-row--accent' : ''} ${muted ? 'cart-summary-row--muted-val' : ''} ${free ? 'cart-summary-row--free' : ''}`}>{value}</span>
    </div>
  );
}
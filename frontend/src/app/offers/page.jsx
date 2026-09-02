'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Clock, Zap, Tag, Gift, Package, Sparkles, ShoppingBag, Timer, Info, ArrowRight } from 'lucide-react';
import offerService from '@/services/offerService';

/* ── Offer type metadata ── */
const TYPE_META = {
  flashSale:         { label: 'Flash Sale',    icon: Zap },
  festival:          { label: 'Festival',       icon: Sparkles },
  category_discount: { label: 'Category Deal',  icon: Tag },
  product_discount:  { label: 'Product Deal',   icon: Tag },
  variant_discount:  { label: 'Variant Deal',   icon: Tag },
  brandDiscount:     { label: 'Brand Deal',     icon: ShoppingBag },
  bogo:              { label: 'Buy 1 Get 1',    icon: Gift },
  buyXgetY:          { label: 'Buy X Get Y',    icon: Gift },
  combo:             { label: 'Combo',          icon: Package },
  bundle:            { label: 'Bundle',         icon: Package },
  limited_time:      { label: 'Limited Time',   icon: Timer },
};
const DEFAULT_META = { label: 'Special Deal', icon: Tag };

/* ── Countdown hook ── */
function useCountdown(endDate) {
  const [remaining, setRemaining] = useState(() => new Date(endDate) - new Date());
  useEffect(() => {
    const id = setInterval(() => setRemaining(new Date(endDate) - new Date()), 1000);
    return () => clearInterval(id);
  }, [endDate]);
  return remaining;
}

/* ── Countdown display ── */
function Countdown({ endDate }) {
  const ms = useCountdown(endDate);
  if (ms <= 0) {
    return (
      <span className="offer-expired-badge">
        <Clock size={12} /> Expired
      </span>
    );
  }

  const d = Math.floor(ms / 86400000);
  const h = Math.floor((ms % 86400000) / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const pad = (n) => String(n).padStart(2, '0');

  return (
    <div className="offer-countdown">
      <span className="offer-countdown-label">Ends in</span>
      <div className="offer-countdown-box">
        {d > 0 && (
          <>
            <span className="offer-countdown-unit">{d}d</span>
            <span className="offer-countdown-sep">:</span>
          </>
        )}
        <span className="offer-countdown-unit">{pad(h)}</span>
        <span className="offer-countdown-sep">:</span>
        <span className="offer-countdown-unit">{pad(m)}</span>
        <span className="offer-countdown-sep">:</span>
        <span className="offer-countdown-unit">{pad(s)}</span>
      </div>
    </div>
  );
}

/* ── Headline ── */
function offerHeadline(o) {
  if (o.type === 'bogo' || o.type === 'buyXgetY')
    return `Buy ${o.buyQuantity || 1} Get ${o.getQuantity || 1} Free`;
  if (o.discountType === 'flat') return `₹${o.discountValue} OFF`;
  if (o.discountValue) return `${o.discountValue}% OFF`;
  return 'Special Deal';
}

function isExpired(endDate) {
  return new Date(endDate) - new Date() <= 0;
}

/* ── Skeleton ── */
function OfferSkeleton() {
  return (
    <div className="offer-skeleton border border-line">
      <div className="offer-skeleton-header" />
      <div className="offer-skeleton-body">
        <div className="offer-skeleton-line" />
        <div className="offer-skeleton-line" />
        <div className="offer-skeleton-line" />
        <div className="offer-skeleton-line" />
      </div>
    </div>
  );
}

/* ── Page ── */
export default function OffersPage() {
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await offerService.getActive();
      setOffers(res.data || []);
    } catch (err) {
      setError(err.message || 'Could not load offers');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const liveCount = offers.filter(o => !isExpired(o.endDate)).length;

  return (
    <>
      {/* ── Hero ── */}
      <section className="offers-hero">
        <div className="container">
          <div className="offers-hero-eyebrow">
            <span className="eyebrow">Deals &amp; Offers</span>
          </div>
          <h1 className="sec-title font-display">Special Offers</h1>
          <p className="sec-sub mt-3 max-w-lg">
            Live deals on your favourite groceries. Grab them before the timer runs out.
          </p>
          {!loading && offers.length > 0 && (
            <div className="offers-count-chip">
              <Zap size={13} />
              <strong>{liveCount}</strong> live offer{liveCount !== 1 ? 's' : ''} · {offers.length} total
            </div>
          )}
        </div>
      </section>

      {/* ── Grid ── */}
      <section className="section-sand py-12 sm:py-16 lg:py-20">
        <div className="container">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => <OfferSkeleton key={i} />)}
            </div>
          ) : error ? (
            <div className="empty">
              <h3>Something went wrong</h3>
              <p>{error}</p>
              <button onClick={load} className="btn btn-primary mt-4">Retry</button>
            </div>
          ) : offers.length === 0 ? (
            <div className="empty">
              <div className="text-5xl mb-3">🛒</div>
              <h3>No active offers</h3>
              <p>Check back soon — fresh deals drop every week.</p>
              <Link href="/shop" className="btn btn-primary mt-4">Browse shop</Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {offers.map((o) => {
                const meta = TYPE_META[o.type] || DEFAULT_META;
                const Icon = meta.icon;
                const expired = isExpired(o.endDate);

                return (
                  <article
                    key={o.id || o._id}
                    className={`offer-card ${expired ? 'offer-card--expired' : ''}`}
                  >
                    {/* Header: Banner Image or Themed Pattern Header */}
                    {o.image ? (
                      <div className="offer-card-banner group/banner">
                        <img
                          src={o.image}
                          alt={o.title}
                          className="offer-card-banner-img"
                          onError={(e) => {
                            e.currentTarget.parentElement.style.display = 'none';
                            const fallback = e.currentTarget.parentElement.nextElementSibling;
                            if (fallback) fallback.style.display = 'block';
                          }}
                        />
                        <div className="offer-card-banner-overlay">
                          <div className="offer-type-badge offer-type-badge--overlay">
                            <Icon size={11} />
                            {meta.label}
                          </div>
                          <div className="offer-discount offer-discount--overlay">{offerHeadline(o)}</div>
                        </div>
                      </div>
                    ) : null}

                    <div
                      className={`offer-card-header offer-card-header--${meta.accentClass || o.type}`}
                      style={{ display: o.image ? 'none' : 'block' }}
                    >
                      <div className="offer-type-badge">
                        <Icon size={11} />
                        {meta.label}
                      </div>
                      <div className="offer-discount">{offerHeadline(o)}</div>
                    </div>

                    {/* Body */}
                    <div className="offer-card-body">
                      <h2 className="text-[15px] font-semibold text-ink leading-snug">
                        {o.title}
                      </h2>
                      {o.description && (
                        <p className="text-sm text-muted mt-1.5 leading-relaxed">
                          {o.description}
                        </p>
                      )}

                      {/* Conditions */}
                      {(o.minPurchase > 0 || o.maxDiscount > 0) && (
                        <div className="flex flex-wrap gap-2 mt-3">
                          {o.minPurchase > 0 && (
                            <span className="offer-condition">
                              <Info size={10} /> Min. ₹{o.minPurchase}
                            </span>
                          )}
                          {o.maxDiscount > 0 && (
                            <span className="offer-condition">
                              <Tag size={10} /> Up to ₹{o.maxDiscount} off
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Footer — outside card-body for clean edge-to-edge */}
                    <div className="offer-card-footer">
                      <Countdown endDate={o.endDate} />
                      {!expired && (
                        <Link
                          href={`/shop?offer=${o.id || o._id}`}
                          className="offer-shop-btn"
                        >
                          Shop Now <ArrowRight size={14} />
                        </Link>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </>
  );
}


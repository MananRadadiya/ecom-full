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

/* ── Card Header Theme Gradients (Warm OKLCH Palette) ── */
const HEADER_THEMES = {
  flashSale:         'bg-[linear-gradient(135deg,oklch(0.94_0.035_30),oklch(0.97_0.015_45))] text-[oklch(0.42_0.10_30)]',
  festival:          'bg-[linear-gradient(135deg,oklch(0.95_0.04_80),oklch(0.97_0.02_70))] text-[oklch(0.48_0.08_78)]',
  category_discount: 'bg-[linear-gradient(135deg,oklch(0.95_0.02_200),oklch(0.97_0.01_210))] text-[oklch(0.44_0.06_210)]',
  product_discount:  'bg-[linear-gradient(135deg,oklch(0.95_0.02_200),oklch(0.97_0.01_210))] text-[oklch(0.44_0.06_210)]',
  variant_discount:  'bg-[linear-gradient(135deg,oklch(0.95_0.02_200),oklch(0.97_0.01_210))] text-[oklch(0.44_0.06_210)]',
  brandDiscount:     'bg-[linear-gradient(135deg,oklch(0.95_0.02_200),oklch(0.97_0.01_210))] text-[oklch(0.44_0.06_210)]',
  buyXgetY:          'bg-[linear-gradient(135deg,oklch(0.95_0.03_155),oklch(0.97_0.015_160))] text-[oklch(0.44_0.08_155)]',
  bogo:              'bg-[linear-gradient(135deg,oklch(0.95_0.03_155),oklch(0.97_0.015_160))] text-[oklch(0.44_0.08_155)]',
  combo:             'bg-[linear-gradient(135deg,oklch(0.95_0.03_280),oklch(0.97_0.015_290))] text-[oklch(0.46_0.08_280)]',
  bundle:            'bg-[linear-gradient(135deg,oklch(0.95_0.03_280),oklch(0.97_0.015_290))] text-[oklch(0.46_0.08_280)]',
  limited_time:      'bg-[linear-gradient(135deg,oklch(0.94_0.035_45),oklch(0.97_0.015_55))] text-[oklch(0.48_0.10_45)]',
};
const DEFAULT_HEADER_THEME = 'bg-[linear-gradient(135deg,oklch(0.95_0.02_200),oklch(0.97_0.01_210))] text-[oklch(0.44_0.06_210)]';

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
      <span className="inline-flex items-center gap-1.5 bg-surface-2 text-muted text-xs font-semibold py-1.5 px-3.5 rounded-md font-sans tracking-[0.02em]">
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
    <div className="flex items-center gap-1.5 shrink-0">
      <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted font-sans mr-auto whitespace-nowrap">Ends in</span>
      <div className="flex items-center gap-1 shrink-0">
        {d > 0 && (
          <>
            <span className="bg-surface-2 text-ink font-sans text-xs font-bold py-1 px-1.5 rounded-[5px] min-w-[28px] text-center tracking-[-0.01em] tabular-nums border border-line">{d}d</span>
            <span className="text-muted font-bold text-[13px]">:</span>
          </>
        )}
        <span className="bg-surface-2 text-ink font-sans text-xs font-bold py-1 px-1.5 rounded-[5px] min-w-[28px] text-center tracking-[-0.01em] tabular-nums border border-line">{pad(h)}</span>
        <span className="text-muted font-bold text-[13px]">:</span>
        <span className="bg-surface-2 text-ink font-sans text-xs font-bold py-1 px-1.5 rounded-[5px] min-w-[28px] text-center tracking-[-0.01em] tabular-nums border border-line">{pad(m)}</span>
        <span className="text-muted font-bold text-[13px]">:</span>
        <span className="bg-surface-2 text-ink font-sans text-xs font-bold py-1 px-1.5 rounded-[5px] min-w-[28px] text-center tracking-[-0.01em] tabular-nums border border-line">{pad(s)}</span>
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
    <div className="rounded-[18px] overflow-hidden border border-line bg-paper">
      <div className="h-[140px] bg-[linear-gradient(110deg,var(--surface-2)_30%,var(--surface-3)_50%,var(--surface-2)_70%)] [background-size:200%_100%] animate-shimmer" />
      <div className="p-5 pb-6 sm:p-6 sm:pb-6">
        <div className="w-[40%] h-2.5 rounded bg-[linear-gradient(110deg,var(--surface-2)_30%,var(--surface-3)_50%,var(--surface-2)_70%)] [background-size:200%_100%] animate-shimmer mb-2.5" />
        <div className="w-[65%] h-[22px] mt-2 rounded bg-[linear-gradient(110deg,var(--surface-2)_30%,var(--surface-3)_50%,var(--surface-2)_70%)] [background-size:200%_100%] animate-shimmer mb-2.5" />
        <div className="w-[85%] h-3.5 mt-3 rounded bg-[linear-gradient(110deg,var(--surface-2)_30%,var(--surface-3)_50%,var(--surface-2)_70%)] [background-size:200%_100%] animate-shimmer mb-2.5" />
        <div className="w-[50%] h-3.5 rounded bg-[linear-gradient(110deg,var(--surface-2)_30%,var(--surface-3)_50%,var(--surface-2)_70%)] [background-size:200%_100%] animate-shimmer mb-2.5" />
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
      <section className="bg-paper border-b border-line pt-16 pb-[52px]">
        <div className="container">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 lg:gap-10">
            {/* Left: Heading & description */}
            <div className="max-w-xl pb-1">
              <div className="flex items-center gap-3 mb-4 before:content-[''] before:block before:w-7 before:h-0.5 before:bg-ink before:rounded-sm">
                <span className="eyebrow">Deals &amp; Offers</span>
              </div>
              <h1 className="sec-title font-display">Special Offers</h1>
              <p className="sec-sub mt-3 max-w-lg">
                Live deals on your favourite groceries. Grab them before the timer runs out.
              </p>
              {!loading && offers.length > 0 && (
                <div className="inline-flex items-center gap-1.5 bg-[oklch(0.976_0.003_82)] border border-line rounded-full py-2 px-4 text-[13px] text-muted mt-4 shadow-[0_4px_12px_oklch(0.2_0.01_55_/_0.05)]">
                  <Zap size={13} />
                  <strong className="text-ink font-semibold">{liveCount}</strong> live offer{liveCount !== 1 ? 's' : ''} · {offers.length} total
                </div>
              )}
            </div>

            {/* Right: Two cute friends playing with rope (resting directly on bottom border) */}
            <div className="relative select-none -mb-[52px] self-end hidden md:flex items-end justify-end shrink-0" aria-hidden="true">
              <div className="relative block leading-none [filter:drop-shadow(0_4px_14px_rgba(33,30,27,0.05))] [transform-origin:50%_100%]">
                <img
                  src="/images/notion-peekers/offers-friends-tug.png"
                  alt=""
                  width={430}
                  height={211}
                  className="w-[330px] lg:w-[380px] xl:w-[430px] max-w-full h-auto block align-bottom animate-offers-friends-sway motion-reduce:animate-none [transform-origin:50%_100%]"
                  loading="eager"
                />
              </div>
            </div>
          </div>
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
              {offers.map((o, idx) => {
                const meta = TYPE_META[o.type] || DEFAULT_META;
                const Icon = meta.icon;
                const expired = isExpired(o.endDate);
                const headerTheme = HEADER_THEMES[meta.accentClass || o.type] || DEFAULT_HEADER_THEME;

                return (
                  <article
                    key={o.id || o._id}
                    className={`group relative flex flex-col bg-[oklch(0.976_0.003_82)] border border-line rounded-[18px] overflow-hidden transition-[transform,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-line-strong hover:shadow-[0_16px_40px_oklch(0.2_0.02_55_/_0.10)] opacity-0 animate-offer-card-in ${
                      expired ? 'opacity-55 grayscale-[30%] hover:translate-y-0 hover:shadow-none hover:border-line' : ''
                    }`}
                    style={{ animationDelay: `${Math.min(idx * 0.04 + 0.04, 0.48)}s` }}
                  >
                    {/* Header: Banner Image or Themed Pattern Header */}
                    {o.image ? (
                      <div className="relative w-full aspect-[16/7] overflow-hidden bg-surface-3 group/banner">
                        <img
                          src={o.image}
                          alt={o.title}
                          className="w-full h-full object-cover block transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                          onError={(e) => {
                            e.currentTarget.parentElement.style.display = 'none';
                            const fallback = e.currentTarget.parentElement.nextElementSibling;
                            if (fallback) fallback.style.display = 'block';
                          }}
                        />
                        <div className="absolute inset-0 flex flex-col justify-between p-4 sm:p-5 pb-3.5 bg-[linear-gradient(180deg,rgba(15,12,10,0.45)_0%,rgba(15,12,10,0.10)_40%,rgba(15,12,10,0.88)_100%)] pointer-events-none">
                          <div className="inline-flex items-center gap-1.25 text-[10px] font-extrabold tracking-[0.08em] uppercase py-1 px-2.5 rounded font-sans w-fit bg-white/95 !text-ink backdrop-blur-md shadow-[0_2px_10px_rgba(0,0,0,0.2)] border border-white/40">
                            <Icon size={11} />
                            {meta.label}
                          </div>
                          <div className="font-display text-[clamp(24px,3.5vw,32px)] font-extrabold tracking-[-0.02em] leading-none text-white [text-shadow:0_2px_14px_rgba(0,0,0,0.6),0_1px_3px_rgba(0,0,0,0.8)] mt-auto">{offerHeadline(o)}</div>
                        </div>
                      </div>
                    ) : null}

                    <div
                      className={`relative p-6 pt-7 pb-6 overflow-hidden before:content-[''] before:absolute before:inset-0 before:opacity-[0.06] before:[background-image:radial-gradient(circle_at_20%_80%,currentColor_1px,transparent_1px),radial-gradient(circle_at_80%_20%,currentColor_1px,transparent_1px)] before:[background-size:28px_28px,24px_24px] before:pointer-events-none ${headerTheme}`}
                      style={{ display: o.image ? 'none' : 'block' }}
                    >
                      <div className="inline-flex items-center gap-1.25 text-[10px] font-bold tracking-[0.08em] uppercase py-1 px-2.5 rounded font-sans w-fit bg-black/10 text-current">
                        <Icon size={11} />
                        {meta.label}
                      </div>
                      <div className="font-display text-[clamp(28px,4vw,36px)] font-extrabold tracking-[-0.03em] leading-none text-ink mt-3">{offerHeadline(o)}</div>
                    </div>

                    {/* Body */}
                    <div className="p-5 pb-5 sm:p-6 sm:pb-5 flex-1">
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
                            <span className="inline-flex items-center gap-1 text-[11px] text-muted py-1 px-2.5 bg-surface-2 rounded-full w-fit font-sans border border-line">
                              <Info size={10} /> Min. ₹{o.minPurchase}
                            </span>
                          )}
                          {o.maxDiscount > 0 && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-muted py-1 px-2.5 bg-surface-2 rounded-full w-fit font-sans border border-line">
                              <Tag size={10} /> Up to ₹{o.maxDiscount} off
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Footer — outside card-body for clean edge-to-edge */}
                    <div className="py-3.5 px-6 pb-4 border-t border-line flex items-center justify-between gap-3">
                      <Countdown endDate={o.endDate} />
                      {!expired && (
                        <Link
                          href={`/shop?offer=${o.id || o._id}`}
                          className="inline-flex items-center gap-1 text-[13px] font-semibold text-ink hover:text-accent transition-colors duration-200 no-underline whitespace-nowrap"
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


import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Truck, Zap, RotateCcw, ShieldCheck } from 'lucide-react';
import ProductSection from '@/components/ui/ProductSection';
import FlashSaleSection from '@/components/ui/FlashSaleSection';
import HeroBanner from '@/components/ui/HeroBanner';
import Newsletter from '@/components/ui/Newsletter';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

import bannerService from '@/services/bannerService';
import apiClient from '@/lib/apiClient';

async function fetchBanners() {
  try {
    const res = await bannerService.getActive('homepage');
    return res.data || [];
  } catch (error) {
    console.error('Failed to fetch banners:', error);
    return [];
  }
}

async function fetchTopCategories() {
  try {
    const res = await apiClient.get('/categories');
    const categories = res.data || [];
    return categories
      .filter(c => c.isActive !== false)
      .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0))
      .slice(0, 4);
  } catch (error) {
    console.error('Failed to fetch categories for homepage:', error);
    return [];
  }
}

export const metadata = {
  title: 'GroceryHub — Fresh, without the wait',
  description: 'Real produce, everyday staples, and the brands you trust. Picked this morning, delivered by evening. Free delivery over ₹499.',
};

const QUICK_ENTRY = [
  { n: '01', k: 'Buy again', s: 'Your regular list', href: '/orders' },
  { n: '02', k: 'Fresh today', s: 'Picked this morning', href: '/shop?sort=-createdAt' },
  { n: '03', k: 'Under ₹99', s: 'Everyday value', href: '/shop?maxPrice=99' },
  { n: '04', k: 'Weekly staples', s: 'Never run out', href: '/shop?category=staples' },
  { n: '05', k: 'Ready in minutes', s: 'Quick meals', href: '/shop?category=ready' },
];



const SERVICE = [
  { icon: Truck, t: 'Free delivery over ₹499', d: 'On every city order' },
  { icon: Zap, t: 'Same-day slots', d: 'Delivered in 2 to 4 hours' },
  { icon: RotateCcw, t: 'Easy returns', d: '7-day, no questions' },
  { icon: ShieldCheck, t: 'Secure payment', d: 'UPI, cards & COD' },
];

export default async function HomePage() {
  const [banners, topCategories] = await Promise.all([
    fetchBanners(),
    fetchTopCategories()
  ]);

  return (
    <>
      {/* ─── Room 1: Hero  ─── */}
      <HeroBanner banners={banners} />

      {/* ─── Flash Sale Banner ─── */}
      <FlashSaleSection />

      {/* ─── Room 2: Today's Best Deals  ─── */}
      <ProductSection
        eyebrow="Best Deals"
        title="Today's Best Deals"
        sub="Real discounts on fresh picks"
        href="/shop"
        source="all"
        params={{ sort: '-createdAt', limit: 6 }}
        limit={5}
        bg="var(--bg-section-a)"
        sectionClass="border-b border-line"
      />

      {/* ─── Room 3: Quick Commerce Entry  ─── */}
      <section className="py-3 sm:py-5 border-b border-line" style={{ background: 'var(--bg-section-b)' }}>
        <div className="container">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
            {QUICK_ENTRY.map((e, i) => (
              <a
                key={e.n}
                href={e.href}
                className={`group flex gap-3 sm:gap-4 items-start py-7 sm:py-9 px-4 sm:px-5 lg:px-8 border-line transition-colors duration-300 hover:bg-surface-2 ${i % 2 === 0 ? 'border-r' : ''
                  } ${i < 4 ? 'border-b' : ''
                  } ${i % 3 !== 2 && i !== 4 ? 'md:border-r' : 'md:border-r-0'
                  } ${i < 3 ? 'md:border-b' : 'md:border-b-0'
                  } ${i < 4 ? 'lg:border-r' : 'lg:border-r-0'
                  } lg:border-b-0`}
              >
                <div className="font-display text-accent text-sm font-medium mt-0.5 shrink-0">{e.n}</div>
                <div>
                  <div className="text-sm font-semibold text-ink font-sans">{e.k}</div>
                  <div className="text-meta text-muted mt-0.5">{e.s}</div>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Room 4: Fresh Picks ─── */}
      <ProductSection
        eyebrow="The collection"
        title="Fresh picks this week"
        sub="A tight edit of what's in season and moving fast, chosen by our buyers."
        href="/shop?sort=-createdAt"
        source="featured"
        limit={5}
        bg="var(--bg-page)"
        sectionClass="border-b border-line"
      />

      {/* ─── Room 5: New This Week ─── */}
      <ProductSection
        eyebrow="Just landed"
        title="New this week"
        href="/shop?sort=-createdAt"
        source="newarrivals"
        layout="rail"
        limit={6}
        bg="var(--bg-page)"
        sectionClass="border-b border-line"
      />

      {/* ─── Room 6: Shop by aisle  ─── */}
      <section className="py-16 sm:py-20 lg:py-24 border-b border-line" style={{ background: 'var(--bg-page)' }}>
        <div className="container">
          <div className="mb-8 sm:mb-10">
            <span className="eyebrow-muted">DEPARTMENTS</span>
            <h2 className="sec-title mt-2">Shop by aisle</h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-5 min-h-[480px] lg:min-h-[520px]">
            {/* Left tall card */}
            {topCategories[0] && (
              <a
                href={`/category/${topCategories[0].slug}`}
                className="group relative overflow-hidden rounded-2xl bg-surface-2 min-h-[360px] lg:min-h-full flex flex-col justify-end p-6 sm:p-8"
              >
                <Image
                  src={topCategories[0].image || 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=900&q=80'}
                  alt={topCategories[0].name}
                  fill
                  sizes="(max-width:1024px) 100vw, 50vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.03] ease-out"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
                <div className="relative z-[2] text-white">
                  <h3 className="font-display text-2xl sm:text-3xl lg:text-4xl tracking-tight">{topCategories[0].name}</h3>
                  <p className="text-xs sm:text-sm opacity-90 font-sans flex items-center gap-1.5 mt-1">
                    {topCategories[0].description || 'Shop now'} <ArrowRight size={14} strokeWidth={1.5} />
                  </p>
                </div>
              </a>
            )}

            {/* Right side container */}
            <div className="flex flex-col gap-4 lg:gap-5">
              {/* Top 2 side-by-side cards */}
              <div className="grid grid-cols-2 gap-4 lg:gap-5 flex-1 min-h-[200px] lg:min-h-0">
                {topCategories[1] && (
                  <a
                    href={`/category/${topCategories[1].slug}`}
                    className="group relative overflow-hidden rounded-2xl bg-surface-2 flex flex-col justify-end p-5 sm:p-6"
                  >
                    <Image
                      src={topCategories[1].image || 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=600&q=80'}
                      alt={topCategories[1].name}
                      fill
                      sizes="(max-width:1024px) 50vw, 25vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-[1.03] ease-out"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
                    <div className="relative z-[2] text-white">
                      <h3 className="font-display text-xl sm:text-2xl lg:text-3xl tracking-tight">{topCategories[1].name}</h3>
                    </div>
                  </a>
                )}

                {topCategories[2] && (
                  <a
                    href={`/category/${topCategories[2].slug}`}
                    className="group relative overflow-hidden rounded-2xl bg-surface-2 flex flex-col justify-end p-5 sm:p-6"
                  >
                    <Image
                      src={topCategories[2].image || 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=600&q=80'}
                      alt={topCategories[2].name}
                      fill
                      sizes="(max-width:1024px) 50vw, 25vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-[1.03] ease-out"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
                    <div className="relative z-[2] text-white">
                      <h3 className="font-display text-xl sm:text-2xl lg:text-3xl tracking-tight">{topCategories[2].name}</h3>
                    </div>
                  </a>
                )}
              </div>

              {/* Bottom wide card */}
              {topCategories[3] && (
                <a
                  href={`/category/${topCategories[3].slug}`}
                  className="group relative overflow-hidden rounded-2xl bg-surface-2 flex-1 min-h-[200px] lg:min-h-0 flex flex-col justify-end p-5 sm:p-7"
                >
                  <Image
                    src={topCategories[3].image || 'https://images.unsplash.com/photo-1621939514649-280e2ee25f60?auto=format&fit=crop&w=1000&q=80'}
                    alt={topCategories[3].name}
                    fill
                    sizes="(max-width:1024px) 100vw, 50vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.03] ease-out"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
                  <div className="relative z-[2] text-white">
                    <h3 className="font-display text-2xl sm:text-3xl lg:text-4xl tracking-tight">{topCategories[3].name}</h3>
                    <p className="text-xs sm:text-sm opacity-90 font-sans flex items-center gap-1.5 mt-1">
                      {topCategories[3].description || 'Shop now'} <ArrowRight size={14} strokeWidth={1.5} />
                    </p>
                  </div>
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ─── Room 7: Seasonal  ─── */}
      <ProductSection
        eyebrow="In season now"
        title="Seasonal picks"
        sub="At their best right now. Here for a limited time."
        href="/shop"
        source="seasonal"
        limit={5}
        bg="var(--bg-page)"
        sectionClass="border-b border-line"
      />

      {/* ─── Room 8: Campaign  ─── */}
      <section className="relative overflow-hidden border-b border-line" style={{ background: 'var(--bg-dark)' }}>
        <div className="container">
          <div className="grid lg:grid-cols-[1.1fr_1fr] items-center min-h-[400px] lg:min-h-[480px]">
            <div className="flex flex-col gap-4 sm:gap-5 py-12 sm:py-14 lg:py-20 lg:pr-12 relative z-[2]">
              <span className="eyebrow flash-sale-label">The weekly reset</span>
              <h2 className="text-paper text-[clamp(1.8rem,4vw,3.4rem)]">Pantry, restocked.</h2>
              <p className="max-w-[44ch] text-sm sm:text-[0.9375rem] leading-relaxed campaign-desc">Build your week in one order. Staples, fresh produce and household basics, bundled to save you up to 25%.</p>
              <div className="mt-2">
                <a href="/offers" className="btn group bg-paper text-ink">
                  Shop the reset <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" strokeWidth={1.5} />
                </a>
              </div>
            </div>
          </div>
        </div>
        <div className="hidden lg:block absolute top-0 right-0 w-[42%] h-full">
          <Image src="https://images.unsplash.com/photo-1543168256-418811576931?auto=format&fit=crop&w=1000&q=80" alt="Restocked pantry shelves" fill className="object-cover" sizes="42vw" />
        </div>
      </section>

      {/* ─── Room 9: Best Sellers  ─── */}
      <ProductSection
        eyebrow="Loved by the neighbourhood"
        title="Best sellers"
        href="/shop?sort=-averageRating"
        source="bestsellers"
        layout="rail"
        limit={10}
        bg="var(--bg-section-b)"
        sectionClass="border-b border-line"
      />

      {/* ─── Room 10: Service Strip  ─── */}
      <section className="bg-section-b border-t border-b border-section-rule">
        <div className="container grid grid-cols-2 md:grid-cols-4">
          {SERVICE.map(({ icon: Icon, t, d }, i) => (
            <div
              key={t}
              className={`py-7 sm:py-9 px-4 sm:px-5 lg:px-8 flex gap-3 sm:gap-4 items-start border-line transition-colors duration-300 hover:bg-surface-2 rounded-md ${i % 2 === 0 ? 'border-r' : ''
                } ${i < 2 ? 'border-b' : ''
                } ${i < SERVICE.length - 1 ? 'md:border-r' : 'md:border-r-0'
                } ${i >= 2 ? 'md:border-b-0' : ''
                }`}
            >
              <Icon size={20} className="text-ink-2 shrink-0 mt-0.5" strokeWidth={1.5} />
              <div>
                <div className="text-sm font-semibold">{t}</div>
                <div className="text-meta text-muted mt-0.5">{d}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ─── Room 11: Newsletter  ─── */}
      <Newsletter />
    </>
  );
}
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Truck, Zap, RotateCcw, ShieldCheck } from 'lucide-react';
import ProductSection from '@/components/ui/ProductSection';
import FlashSaleSection from '@/components/ui/FlashSaleSection';
import HeroBanner from '@/components/ui/HeroBanner';
import Newsletter from '@/components/ui/Newsletter';
import QuickEntrySection from '@/components/ui/QuickEntrySection';
import ShopByAisle from '@/components/ui/ShopByAisle';
import WeeklyResetSection from '@/components/ui/WeeklyResetSection';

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

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata = {
  title: 'GroceryHub — Fresh, without the wait',
  description: 'Real produce, everyday staples, and the brands you trust. Picked this morning, delivered by evening. Free delivery over ₹499.',
};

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

      {/* ─── Room 3: Quick Commerce Entry (Notion Doodles & Connecting Wave) ─── */}
      <QuickEntrySection />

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
      <ShopByAisle categories={topCategories} />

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

      {/* ─── Room 8: The Weekly Reset (Editorial Split S-Curve Campaign) ─── */}
      <WeeklyResetSection />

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
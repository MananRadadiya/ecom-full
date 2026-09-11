import Link from 'next/link';
import { ArrowUpRight, Leaf, Truck, Heart } from 'lucide-react';
import apiClient from '@/lib/apiClient';
import FallbackImage from '@/components/ui/FallbackImage';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata = {
  title: 'Browse Categories | GroceryHub',
  description: 'Explore all grocery categories — fresh fruits, dairy, bakery, spices, beverages and more. Shop by category at GroceryHub.',
};

export default async function CategoriesPage() {
  let categories = [];
  try {
    const res = await apiClient.get('/categories/with-count');
    categories = res.data || [];
  } catch {
    try {
      const res2 = await apiClient.get('/categories');
      categories = res2.data || [];
    } catch {
      // Backend offline during build or network timeout; fallback gracefully
      categories = [];
    }
  }

  const sorted = categories
    .filter(c => c.isActive !== false)
    .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));

  return (
    <>
      {/* Hero */}
      <section className="bg-[oklch(0.960_0.004_79)] border-b border-[var(--section-rule)] pt-10 pb-0 relative overflow-hidden">
        <div className="container">
          <div className="relative z-[1] flex flex-col md:flex-row items-start md:items-center justify-between gap-5 md:gap-6">
            {/* Left content */}
            <div className="max-w-[540px] pb-7 md:pb-9 shrink-0">
              <div className="flex items-center gap-3 mb-3.5 before:content-[''] before:block before:w-8 before:h-[1px] before:bg-accent">
                <span className="eyebrow">Browse</span>
              </div>
              <h1 className="sec-title font-display">All Categories</h1>
              <p className="sec-sub mt-3">
                Discover {sorted.length} curated categories — from farm-fresh produce to everyday essentials, delivered to your door.
              </p>

              {/* Feature badges */}
              <div className="flex flex-wrap gap-4 md:gap-7 mt-7">
                <div className="flex items-center gap-2.5">
                  <span className="grid place-items-center w-[34px] h-[34px] rounded-full bg-[oklch(0.92_0.025_55)] text-accent shrink-0">
                    <Leaf size={15} />
                  </span>
                  <div>
                    <span className="block text-[13px] font-semibold text-ink leading-[1.3]">Fresh &amp; Quality</span>
                    <span className="block text-[11.5px] text-ink-2 leading-[1.3]">Handpicked for you</span>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="grid place-items-center w-[34px] h-[34px] rounded-full bg-[oklch(0.92_0.025_55)] text-accent shrink-0">
                    <Truck size={15} />
                  </span>
                  <div>
                    <span className="block text-[13px] font-semibold text-ink leading-[1.3]">Fast Delivery</span>
                    <span className="block text-[11.5px] text-ink-2 leading-[1.3]">Same-day slots</span>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="grid place-items-center w-[34px] h-[34px] rounded-full bg-[oklch(0.92_0.025_55)] text-accent shrink-0">
                    <Heart size={15} />
                  </span>
                  <div>
                    <span className="block text-[13px] font-semibold text-ink leading-[1.3]">Better Everyday</span>
                    <span className="block text-[11.5px] text-ink-2 leading-[1.3]">For a healthier you</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Doodle illustration */}
            <div className="relative select-none shrink-0 leading-none z-[1] hidden md:flex items-end justify-end group" aria-hidden="true">
              <img
                src="/images/notion-peekers/categories-hero-doodle.png"
                alt="Child pushing grocery cart — Good Food Happier Days"
                width={420}
                height={310}
                className="block w-[240px] lg:w-[320px] xl:w-[360px] h-auto object-contain align-bottom transition-transform duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-[3px]"
                loading="eager"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Grid */}
      <section className="section-sand py-12 sm:py-16 lg:py-20">
        <div className="container">
          <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-5">
            {sorted.map((cat, idx) => {
              const count = cat.subcategoriesCount || cat.subCount || 0;
              const delay = `${Math.min(idx * 0.03 + 0.03, 0.45).toFixed(2)}s`;
              return (
                <Link
                  key={cat.id}
                  href={`/category/${cat.slug}`}
                  style={{ animationDelay: delay }}
                  className="group relative rounded-2xl overflow-hidden aspect-[3/3.5] cursor-pointer bg-surface-2 border border-[var(--line)] transition-all duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1.5 hover:border-[var(--line-strong)] hover:shadow-[0_20px_48px_oklch(0.2_0.02_55/0.14)] animate-cat-browse-in opacity-0"
                >
                  <FallbackImage
                    src={cat.image}
                    alt={cat.name}
                    className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]"
                    fallbackText={cat.name}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[oklch(0.12_0.02_55/0.85)] via-[oklch(0.12_0.02_55/0.2)] to-transparent transition-all duration-300 group-hover:from-[oklch(0.12_0.02_55/0.92)] group-hover:via-[oklch(0.12_0.02_55/0.3)] group-hover:to-[oklch(0.12_0.02_55/0.08)]" />
                  <div className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-[oklch(1_0_0/0.15)] backdrop-blur-md grid place-items-center text-white opacity-0 -translate-x-1 translate-y-1 transition-all duration-250 ease-out group-hover:opacity-100 group-hover:translate-x-0 group-hover:translate-y-0">
                    <ArrowUpRight size={16} />
                  </div>
                  <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-5 text-white">
                    <div className="font-display text-[17px] font-bold tracking-[-0.02em] leading-[1.2] mb-1.5 [text-shadow:0_1px_6px_oklch(0_0_0/0.3)]">{cat.name}</div>
                    {count > 0 && (
                      <div className="text-xs font-medium text-[oklch(0.82_0.008_55)] font-sans tracking-[0.02em]">
                        {count} subcategor{count === 1 ? 'y' : 'ies'}
                      </div>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}

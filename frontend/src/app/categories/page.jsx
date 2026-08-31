import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import apiClient from '@/lib/apiClient';
import FallbackImage from '@/components/ui/FallbackImage';

export const metadata = {
  title: 'Browse Categories | GroceryHub',
  description: 'Explore all grocery categories — fresh fruits, dairy, bakery, spices, beverages and more. Shop by category at GroceryHub.',
};

export default async function CategoriesPage() {
  let categories = [];
  try {
    const res = await apiClient.get('/categories/with-count');
    categories = res.data || [];
  } catch (error) {
    try {
      const res2 = await apiClient.get('/categories');
      categories = res2.data || [];
    } catch (err2) {
      console.error('Failed to fetch categories:', err2);
    }
  }

  const sorted = categories
    .filter(c => c.isActive !== false)
    .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));

  return (
    <>
      {/* Hero */}
      <section className="categories-hero">
        <div className="container">
          <div className="categories-hero-eyebrow">
            <span className="eyebrow">Browse</span>
          </div>
          <h1 className="sec-title font-display">All Categories</h1>
          <p className="sec-sub mt-3">
            Discover {sorted.length} curated categories — from farm-fresh produce to everyday essentials, delivered to your door.
          </p>
        </div>
      </section>

      {/* Grid */}
      <section className="section-sand py-12 sm:py-16 lg:py-20">
        <div className="container">
          <div className="categories-grid">
            {sorted.map((cat) => {
              const count = cat.subcategoriesCount || cat.subCount || 0;
              return (
                <Link
                  key={cat.id}
                  href={`/category/${cat.slug}`}
                  className="cat-browse-card"
                >
                  <FallbackImage
                    src={cat.image}
                    alt={cat.name}
                    className="cat-browse-card-img"
                    fallbackText={cat.name}
                  />
                  <div className="cat-browse-card-overlay" />
                  <div className="cat-browse-card-arrow">
                    <ArrowUpRight size={16} />
                  </div>
                  <div className="cat-browse-card-content">
                    <div className="cat-browse-card-name">{cat.name}</div>
                    {count > 0 && (
                      <div className="cat-browse-card-meta">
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

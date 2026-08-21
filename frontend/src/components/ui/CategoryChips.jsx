'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

export default function CategoryChips({ categories = [], activeCat }) {
  const searchParams = useSearchParams();

 
  const buildHref = (slug) => {
    const params = new URLSearchParams(searchParams.toString());
    if (slug) {
      params.set('category', slug);
    } else {
      params.delete('category');
    }
    params.delete('page');
    const qs = params.toString();
    return `/shop${qs ? `?${qs}` : ''}`;
  };

  // Get unique top-level categories
  const topLevel = categories.filter(c => !c.parentId).slice(0, 8);

  return (
    <div className="category-chips">
      <Link
        prefetch={false}
        href={buildHref(null)}
        className={`category-chip ${!activeCat ? 'active' : ''}`}
      >
        All products
      </Link>
      {topLevel.map((cat) => (
        <Link
          prefetch={false}
          key={cat.id}
          href={buildHref(cat.slug)}
          className={`category-chip ${activeCat === cat.slug ? 'active' : ''}`}
        >
          {cat.name}
        </Link>
      ))}
    </div>
  );
}

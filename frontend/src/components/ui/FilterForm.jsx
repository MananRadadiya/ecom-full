'use client';

import { useRouter } from 'next/navigation';

export default function FilterForm({ children, className }) {
  const router = useRouter();

  return (
    <form
      className={className}
      onSubmit={(e) => {
        e.preventDefault();

        const formData = new FormData(e.currentTarget);
        const params = new URLSearchParams();

        for (const [key, value] of formData.entries()) {
          if (typeof value === 'string' && value.trim() !== '') {
            params.set(key, value.trim());
          }
        }

        router.push(`/shop?${params.toString()}`);
      }}
      onReset={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        const params = new URLSearchParams();
        
        // Keep search if it exists
        const search = formData.get('search');
        if (search && search.trim() !== '') {
          params.set('search', search);
        }

        // Keep category if it exists
        const category = formData.get('category');
        if (category && category.trim() !== '') {
          params.set('category', category);
        }

        // Keep offer if it exists
        const offer = formData.get('offer');
        if (offer && offer.trim() !== '') {
          params.set('offer', offer);
        }

        // Navigating with just category and search will clear all other filters!
        router.push(`/shop?${params.toString()}`);
      }}
    >
      {children}
    </form>
  );
}
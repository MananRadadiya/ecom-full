'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { Search, Check, ChevronDown, ChevronUp } from 'lucide-react';
import apiClient from '@/lib/apiClient';

/**
 * BrandChecklist — Searchable checkbox list for brand filtering
 * Fetches brands from API dynamically
 */
export default function BrandChecklist({ name = 'brand', value = '' }) {
  const [brands, setBrands] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [selected, setSelected] = useState(value || '');

  // Fetch brands from API
  useEffect(() => {
    const fetchBrands = async () => {
      try {
        const res = await apiClient.get('/brands');
        const data = res.data || [];
        setBrands(data.filter(b => b.isActive !== false));
      } catch (err) {
        console.error('Failed to load brands:', err);
        // Fallback brands
        setBrands([
          { id: '1', name: "Nature's Best", slug: "natures-best" },
          { id: '2', name: 'Happy Hens', slug: 'happy-hens' },
          { id: '3', name: 'Daily Bake', slug: 'daily-bake' },
          { id: '4', name: 'Nutty Delights', slug: 'nutty-delights' },
          { id: '5', name: 'Cocoa Craze', slug: 'cocoa-craze' },
          { id: '6', name: 'Green Farms', slug: 'green-farms' },
          { id: '7', name: 'Dairy Bliss', slug: 'dairy-bliss' },
          { id: '8', name: 'Crunchy Bites', slug: 'crunchy-bites' },
          { id: '9', name: 'Juicy Fresh', slug: 'juicy-fresh' },
          { id: '10', name: 'Fizz Co', slug: 'fizz-co' },
        ]);
      }
    };
    fetchBrands();
  }, []);

  const filteredBrands = useMemo(() => {
    if (!searchTerm.trim()) return brands;
    const term = searchTerm.toLowerCase();
    return brands.filter(b => b.name.toLowerCase().includes(term));
  }, [brands, searchTerm]);

  const visibleBrands = showAll ? filteredBrands : filteredBrands.slice(0, 6);
  const hasMore = filteredBrands.length > 6;

  const toggleBrand = useCallback((brandName) => {
    setSelected(prev => prev === brandName ? '' : brandName);
    if (typeof document !== 'undefined' && document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
  }, []);

  return (
    <div className="flex flex-col gap-1">
      {/* Hidden input for form submission */}
      <input suppressHydrationWarning type="hidden" name={name} value={selected} />

      {/* Search */}
      <div className="relative mb-2">
        <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
        <input
          suppressHydrationWarning
          type="text"
          placeholder="Search brands..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          autoComplete="off"
          className="w-full h-9 pl-8 pr-3 py-0 border-[1.5px] border-[var(--line)] rounded-[10px] bg-surface-2 text-[12.5px] text-ink outline-none transition-all duration-200 placeholder:text-muted focus:bg-[var(--paper)] focus:border-ink focus:shadow-[0_0_0_3px_oklch(0.235_0.012_55/0.06)]"
        />
      </div>

      {/* Brand list */}
      <div className="max-h-[220px] overflow-y-auto flex flex-col gap-px [scrollbar-width:thin] [scrollbar-color:var(--line)_transparent] [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:bg-line-strong [&::-webkit-scrollbar-thumb]:rounded">
        {visibleBrands.length > 0 ? (
          visibleBrands.map((brand) => {
            const isSelected = selected === brand.name;
            return (
              <div
                suppressHydrationWarning
                key={brand.id || brand.slug || brand.name}
                className="flex items-center gap-2.5 py-2 px-2.5 rounded-lg cursor-pointer transition-colors duration-150 [-webkit-tap-highlight-color:transparent] hover:bg-surface-2"
                onClick={() => toggleBrand(brand.name)}
                role="checkbox"
                aria-checked={isSelected}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggleBrand(brand.name);
                  }
                }}
              >
                <span className={`w-4.5 h-4.5 rounded-[5px] flex items-center justify-center shrink-0 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isSelected ? 'bg-ink border-[1.5px] border-ink' : 'bg-[var(--paper)] border-[1.5px] border-line-strong'
                }`}>
                  <Check size={12} strokeWidth={3} className={`text-paper transition-all duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                    isSelected ? 'opacity-100 scale-100' : 'opacity-0 scale-50'
                  }`} />
                </span>
                <span className={`text-[13px] flex-1 min-w-0 truncate ${
                  isSelected ? 'text-ink font-semibold' : 'text-ink-2 font-medium'
                }`}>{brand.name}</span>
              </div>
            );
          })
        ) : (
          <p className="text-xs text-muted py-2 px-2.5">
            No brands found
          </p>
        )}
      </div>

      {/* Show more toggle */}
      {hasMore && !searchTerm && (
        <button
          suppressHydrationWarning
          type="button"
          className="inline-flex items-center gap-1 py-1.5 px-0 mt-1 bg-transparent border-none text-accent text-xs font-semibold cursor-pointer transition-colors duration-200 hover:text-accent-hover"
          onClick={() => setShowAll(v => !v)}
        >
          {showAll ? (
            <>Show less <ChevronUp size={12} /></>
          ) : (
            <>+{filteredBrands.length - 6} more <ChevronDown size={12} /></>
          )}
        </button>
      )}
    </div>
  );
}

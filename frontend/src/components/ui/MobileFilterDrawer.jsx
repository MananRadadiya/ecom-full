'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { X, SlidersHorizontal, Layers, IndianRupee, Tag, Weight, Percent } from 'lucide-react';
import { createPortal } from 'react-dom';
import CategoryTree from './CategoryTree';
import FilterPills from './FilterPills';
import BrandChecklist from './BrandChecklist';

const TABS = [
  { id: 'categories', label: 'Categories', icon: Layers },
  { id: 'price', label: 'Price', icon: IndianRupee },
  { id: 'brand', label: 'Brand', icon: Tag },
  { id: 'weight', label: 'Weight', icon: Weight },
  { id: 'discount', label: 'Discount', icon: Percent },
];

const PRICE_PRESETS = [
  { value: '0-100', label: 'Under ₹100', min: '0', max: '100' },
  { value: '100-500', label: '₹100 – 500', min: '100', max: '500' },
  { value: '500-1000', label: '₹500 – 1000', min: '500', max: '1000' },
  { value: '1000+', label: '₹1000+', min: '1000', max: '' },
];

const WEIGHT_OPTIONS = [
  { value: '100g', label: '100g' },
  { value: '250g', label: '250g' },
  { value: '300g', label: '300g' },
  { value: '400g', label: '400g' },
  { value: '500g', label: '500g' },
  { value: '1kg', label: '1kg' },
  { value: '1L', label: '1L' },
];

const DISCOUNT_OPTIONS = [
  { value: '10', label: '10% off+' },
  { value: '20', label: '20% off+' },
  { value: '30', label: '30% off+' },
  { value: '50', label: '50% off+' },
];

export default function MobileFilterDrawer({ categories, activeCat, searchParams: initialParams }) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('categories');
  const [mounted, setMounted] = useState(false);
  const searchParams = useSearchParams();
  const router = useRouter();

  // Local filter state
  const [minPrice, setMinPrice] = useState(initialParams?.minPrice || '');
  const [maxPrice, setMaxPrice] = useState(initialParams?.maxPrice || '');
  const [pricePreset, setPricePreset] = useState('');
  const [brand, setBrand] = useState(initialParams?.brand || '');
  const [weight, setWeight] = useState(initialParams?.weight || '');
  const [discount, setDiscount] = useState(initialParams?.minDiscount || '');

  useEffect(() => {
    setMounted(true);
  }, []);

  // Close on navigation
  useEffect(() => {
    setIsOpen(false);
  }, [searchParams]);

  // Body scroll lock
  useEffect(() => {
    if (isOpen) {
      const originalOverflow = document.body.style.overflow;
      const originalHtmlOverflow = document.documentElement.style.overflow;
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
        document.documentElement.style.overflow = originalHtmlOverflow;
      };
    }
  }, [isOpen]);

  // Count active filters
  const getActiveCount = useCallback((tabId) => {
    switch (tabId) {
      case 'categories': return activeCat ? 1 : 0;
      case 'price': return (minPrice || maxPrice) ? 1 : 0;
      case 'brand': return brand ? 1 : 0;
      case 'weight': return weight ? 1 : 0;
      case 'discount': return discount ? 1 : 0;
      default: return 0;
    }
  }, [activeCat, minPrice, maxPrice, brand, weight, discount]);

  const totalActiveFilters = TABS.reduce((sum, tab) => sum + getActiveCount(tab.id), 0);

  const dismissKeyboard = () => {
    if (typeof document !== 'undefined' && document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
  };

  const handlePricePreset = (presetValue) => {
    dismissKeyboard();
    if (pricePreset === presetValue) {
      setPricePreset('');
      setMinPrice('');
      setMaxPrice('');
    } else {
      const preset = PRICE_PRESETS.find(p => p.value === presetValue);
      if (preset) {
        setPricePreset(presetValue);
        setMinPrice(preset.min);
        setMaxPrice(preset.max);
      }
    }
  };

  const handleApply = () => {
    dismissKeyboard();
    const params = new URLSearchParams();
    if (activeCat) params.set('category', activeCat);
    if (initialParams?.search) params.set('search', initialParams.search);
    if (initialParams?.offer) params.set('offer', initialParams.offer);
    if (minPrice) params.set('minPrice', minPrice);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (brand) params.set('brand', brand);
    if (weight) params.set('weight', weight);
    if (discount) params.set('minDiscount', discount);
    router.push(`/shop?${params.toString()}`);
    setIsOpen(false);
  };

  const handleClear = () => {
    dismissKeyboard();
    setMinPrice('');
    setMaxPrice('');
    setPricePreset('');
    setBrand('');
    setWeight('');
    setDiscount('');
    const params = new URLSearchParams();
    if (activeCat) params.set('category', activeCat);
    if (initialParams?.search) params.set('search', initialParams.search);
    router.push(`/shop?${params.toString()}`);
    setIsOpen(false);
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'categories':
        return (
          <div>
            <p className="text-xs text-muted mb-3">Browse by category</p>
            {categories ? (
              <CategoryTree categories={categories} activeCat={activeCat} />
            ) : (
              <p className="text-sm text-muted">No categories available</p>
            )}
          </div>
        );

      case 'price':
        return (
          <div>
            <p className="text-xs text-muted mb-3">Quick select</p>
            <div className="flex flex-wrap gap-1.5 mb-3">
              {PRICE_PRESETS.map(preset => (
                <button
                  key={preset.value}
                  type="button"
                  className={`inline-flex items-center py-1.25 px-2.5 rounded-lg text-xs transition-all duration-200 cursor-pointer [-webkit-tap-highlight-color:transparent] ${
                    pricePreset === preset.value
                      ? 'bg-ink border border-ink text-paper font-semibold'
                      : 'border border-[var(--line)] bg-transparent text-ink-2 font-medium hover:border-ink hover:text-ink hover:bg-surface-2'
                  }`}
                  onClick={() => handlePricePreset(preset.value)}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-muted mb-2">Or set custom range</p>
            <div className="flex items-center gap-2">
              <div className="flex-1 relative flex items-center">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[13px] font-semibold text-muted pointer-events-none z-[1]">₹</span>
                <input
                  type="number"
                  placeholder="Min"
                  value={minPrice}
                  onChange={(e) => { setMinPrice(e.target.value); setPricePreset(''); }}
                  inputMode="numeric"
                  className="w-full h-[38px] pl-6 pr-3 py-0 border-[1.5px] border-[var(--line)] rounded-[10px] bg-[var(--paper)] text-[13px] font-medium text-ink outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-muted placeholder:font-normal focus:border-ink focus:shadow-[0_0_0_3px_oklch(0.235_0.012_55/0.08)]"
                />
              </div>
              <span className="text-muted text-sm font-medium shrink-0">–</span>
              <div className="flex-1 relative flex items-center">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[13px] font-semibold text-muted pointer-events-none z-[1]">₹</span>
                <input
                  type="number"
                  placeholder="Max"
                  value={maxPrice}
                  onChange={(e) => { setMaxPrice(e.target.value); setPricePreset(''); }}
                  inputMode="numeric"
                  className="w-full h-[38px] pl-6 pr-3 py-0 border-[1.5px] border-[var(--line)] rounded-[10px] bg-[var(--paper)] text-[13px] font-medium text-ink outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-muted placeholder:font-normal focus:border-ink focus:shadow-[0_0_0_3px_oklch(0.235_0.012_55/0.08)]"
                />
              </div>
            </div>
          </div>
        );

      case 'brand':
        return (
          <div>
            <p className="text-xs text-muted mb-3">Select a brand</p>
            <BrandChecklist name="brand" value={brand} />
          </div>
        );

      case 'weight':
        return (
          <div>
            <p className="text-xs text-muted mb-3">Filter by pack size</p>
            <FilterPills
              options={WEIGHT_OPTIONS}
              name="weight"
              value={weight}
              onChange={setWeight}
            />
          </div>
        );

      case 'discount':
        return (
          <div>
            <p className="text-xs text-muted mb-3">Minimum discount</p>
            <FilterPills
              options={DISCOUNT_OPTIONS}
              name="minDiscount"
              value={discount}
              onChange={setDiscount}
              variant="discount"
            />
          </div>
        );

      default:
        return null;
    }
  };

  const sheet = isOpen && mounted ? createPortal(
    <div className="lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
      {/* Backdrop overlay */}
      <div
        className="fixed inset-0 z-[100] bg-[rgba(28,25,23,0.5)] backdrop-blur-[4px] animate-filter-sheet-fade-in"
        onClick={() => setIsOpen(false)}
      />

      {/* Bottom sheet */}
      <div className="fixed bottom-0 left-0 right-0 z-[101] bg-[var(--paper)] rounded-t-[20px] max-h-[88vh] flex flex-col shadow-[0_-8px_40px_rgba(28,25,23,0.15)] animate-filter-sheet-slide-up">
        {/* Drag handle */}
        <div className="flex justify-center pt-2.5 pb-1 shrink-0">
          <div className="w-9 h-1 rounded bg-[var(--line-strong)]" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-2 pb-3 shrink-0">
          <h2 className="text-lg font-bold text-ink tracking-tight">Filters</h2>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="w-9 h-9 flex items-center justify-center border-0 bg-surface-2 rounded-[10px] text-muted cursor-pointer transition-colors duration-150 hover:bg-surface-3 hover:text-ink"
            aria-label="Close filters"
          >
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        {/* 2-Column Filter Body */}
        <div className="flex h-[380px] min-h-[340px] max-h-[52vh] border-y border-[var(--line)] overflow-hidden">
          {/* Left vertical category rail */}
          <div className="w-[105px] shrink-0 bg-surface-2 border-r border-[var(--line)] overflow-y-auto flex flex-col">
            {TABS.map(tab => {
              const Icon = tab.icon;
              const count = getActiveCount(tab.id);
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  className={`relative flex flex-col items-center justify-center gap-1 py-3 px-1 border-0 border-b border-[var(--line)] text-[11px] cursor-pointer transition-colors duration-150 text-center [-webkit-tap-highlight-color:transparent] ${
                    isActive
                      ? "bg-[var(--paper)] text-ink font-bold before:content-[''] before:absolute before:left-0 before:top-0 before:bottom-0 before:w-[3.5px] before:bg-accent before:rounded-r"
                      : "bg-transparent text-muted font-semibold hover:text-ink hover:bg-surface-3"
                  }`}
                  onClick={() => {
                    dismissKeyboard();
                    setActiveTab(tab.id);
                  }}
                >
                  <Icon size={17} strokeWidth={isActive ? 2.2 : 1.6} />
                  <span>{tab.label}</span>
                  {count > 0 && (
                    <span className="absolute top-1.25 right-1.5 min-w-[15px] h-[15px] px-[3px] rounded-full text-[9px] font-bold bg-accent text-white leading-[15px] text-center">
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Right content pane */}
          <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 [overscroll-behavior:contain] bg-[var(--paper)]">
            {renderTabContent()}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center gap-3 px-5 py-3 [padding-bottom:max(12px,env(safe-area-inset-bottom))] border-t border-[var(--line)] bg-[var(--paper)] shrink-0">
          <button
            type="button"
            className="flex-1 h-[46px] inline-flex items-center justify-center gap-2 bg-ink text-paper border-0 rounded-[14px] text-sm font-semibold cursor-pointer transition-all duration-200 [-webkit-tap-highlight-color:transparent] hover:bg-[oklch(0.30_0.014_55)] active:scale-[0.98]"
            onClick={handleApply}
          >
            Apply Filters
            {totalActiveFilters > 0 && (
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-[oklch(0.45_0.012_55)] text-[11px] font-bold text-white">
                {totalActiveFilters}
              </span>
            )}
          </button>
          <button
            type="button"
            className="bg-transparent border-0 text-muted text-[13px] font-medium cursor-pointer whitespace-nowrap px-1 py-2 transition-colors duration-200 hover:text-accent"
            onClick={handleClear}
          >
            Clear
          </button>
        </div>
      </div>
    </div>,
    document.body
  ) : null;

  return (
    <div className="contents">
      {/* Trigger button */}
      <button
        suppressHydrationWarning
        type="button"
        onClick={() => setIsOpen(true)}
        className="btn btn-ghost h-10 px-3 lg:hidden flex items-center gap-2 rounded-sm text-sm touch-target"
      >
        <SlidersHorizontal className="w-4 h-4" strokeWidth={1.5} />
        Filters
        {totalActiveFilters > 0 && (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '18px',
              height: '18px',
              borderRadius: '6px',
              background: 'var(--accent)',
              color: 'white',
              fontSize: '10px',
              fontWeight: '700',
              lineHeight: '1',
            }}
          >
            {totalActiveFilters}
          </span>
        )}
      </button>

      {sheet}
    </div>
  );
}

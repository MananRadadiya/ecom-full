// src/app/shop/page.jsx
import Link from 'next/link';
import apiClient from '@/lib/apiClient';
import ShopResults from '@/components/ui/ShopResults';
import { SORT_OPTIONS } from '@/constants';
import StickySidebar from '@/components/ui/StickySidebar';
import CategoryTree from '@/components/ui/CategoryTree';
import MobileFilterDrawer from '@/components/ui/MobileFilterDrawer';
import CustomSelect from '@/components/ui/CustomSelect';
import FilterForm from '@/components/ui/FilterForm';
import FilterSection from '@/components/ui/FilterSection';
import FilterPills from '@/components/ui/FilterPills';
import BrandChecklist from '@/components/ui/BrandChecklist';
import Pagination from '@/components/ui/Pagination';
import CategoryChips from '@/components/ui/CategoryChips';
import Breadcrumbs from '@/components/ui/Breadcrumbs';
import ActiveFiltersBar from '@/components/ui/ActiveFiltersBar';

export const metadata = {
  title: 'Shop all groceries | GroceryHub',
  description: 'Browse the complete collection of fresh groceries, fruit, vegetables, dairy, bakery and more.',
};

function buildCategoryTree(categories) {
  const map = {};
  const roots = [];
  categories.forEach(cat => map[cat.id] = { ...cat, children: [] });
  categories.forEach(cat => {
    if (cat.parentId && map[cat.parentId]) {
      map[cat.parentId].children.push(map[cat.id]);
    } else {
      roots.push(map[cat.id]);
    }
  });
  const sortFn = (a, b) => (a.displayOrder || 0) - (b.displayOrder || 0);
  roots.sort(sortFn);
  Object.values(map).forEach(node => node.children.sort(sortFn));
  return roots;
}

async function getData(searchParams) {
  try {
    const promises = [
      apiClient.get('/products', {
        page: searchParams?.page || 1,
        limit: searchParams?.limit || 12,
        sort: searchParams?.sort || '-createdAt',
        search: searchParams?.search,
        category: searchParams?.category,
        minPrice: searchParams?.minPrice,
        maxPrice: searchParams?.maxPrice,
        isOrganic: searchParams?.organic,
        minRating: searchParams?.minRating,
        inStock: searchParams?.inStock,
        brand: searchParams?.brand,
        weight: searchParams?.weight,
        packSize: searchParams?.packSize,
        minDiscount: searchParams?.minDiscount,
        offer: searchParams?.offer,
      }),
      apiClient.get('/categories'),
    ];

    if (searchParams?.offer) {
      promises.push(apiClient.get('/offers/' + searchParams.offer).catch(() => null));
    }

    const [products, categories, offerRes] = await Promise.all(promises);

    return { 
      products: products.data || [], 
      meta: products.meta || {}, 
      categories: categories.data || [],
      offer: offerRes?.data || null,
    };
  } catch {
    return { products: [], meta: {}, categories: [], offer: null };
  }
}

export default async function ShopPage({ searchParams }) {
  const params = await searchParams;
  const { products, meta, categories, offer } = await getData(params);
  const activeCat = params?.category;
  const activeCategoryObj = categories.find(c => c.slug === activeCat);
  
  let headingText = 'Everyday essentials, thoughtfully selected.';
  let subText = 'Market-fresh produce, pantry favourites and household essentials — curated for quality and everyday ease.';
  let eyebrowText = 'Shop fresh';

  if (offer) {
    headingText = offer.title;
    subText = offer.description || 'Special deals carefully selected for you.';
    eyebrowText = 'Special Offer';
  } else if (params?.search) {
    headingText = `Results for "${params.search}"`;
    subText = null;
    eyebrowText = 'Search results';
  } else if (activeCategoryObj) {
    headingText = activeCategoryObj.name;
    subText = activeCategoryObj.description || null;
  }

  const isSearch = !!params?.search;
  const totalCount = meta.totalItems || products.length;

  const categoryTree = buildCategoryTree(categories);

  const filterContent = (
    <div className="flex flex-col gap-0">
      {/* Active filters chips */}
      <ActiveFiltersBar searchParams={params} />

      {/* Category filter group */}
      <FilterSection title="Categories" defaultOpen={!!activeCat}>
        <CategoryTree categories={categoryTree} activeCat={activeCat} />
      </FilterSection>

      <FilterForm className="flex flex-col gap-0">
        {activeCat && <input suppressHydrationWarning key="sidebar-cat-input" type="hidden" name="category" value={activeCat} />}
        {params?.search && <input suppressHydrationWarning key="sidebar-search-input" type="hidden" name="search" value={params.search} />}
        {params?.offer && <input suppressHydrationWarning key="sidebar-offer-input" type="hidden" name="offer" value={params.offer} />}

        {/* Price filter group */}
        <FilterSection title="Price" defaultOpen={!!(params?.minPrice || params?.maxPrice)}>
          <div className="flex flex-wrap gap-1.5 mb-3">
            {[
              { value: '0-100', label: 'Under ₹100', min: '0', max: '100' },
              { value: '100-500', label: '₹100 – 500', min: '100', max: '500' },
              { value: '500-1000', label: '₹500 – 1K', min: '500', max: '1000' },
              { value: '1000+', label: '₹1000+', min: '1000', max: '' },
            ].map(preset => {
              const isActive = params?.minPrice === preset.min && (params?.maxPrice || '') === preset.max;
              return (
                <Link
                  key={preset.value}
                  href={isActive ? '/shop' : `/shop?${new URLSearchParams({
                    ...(activeCat ? { category: activeCat } : {}),
                    ...(params?.search ? { search: params.search } : {}),
                    minPrice: preset.min,
                    ...(preset.max ? { maxPrice: preset.max } : {}),
                  }).toString()}`}
                  className={`inline-flex items-center py-1.25 px-2.5 rounded-lg text-xs transition-all duration-200 cursor-pointer [-webkit-tap-highlight-color:transparent] ${
                    isActive
                      ? 'bg-ink border border-ink text-paper font-semibold'
                      : 'border border-[var(--line)] bg-transparent text-ink-2 font-medium hover:border-ink hover:text-ink hover:bg-surface-2'
                  }`}
                >
                  {preset.label}
                </Link>
              );
            })}
          </div>
          <div className="flex items-center gap-2">
            <div className="flex-1 relative flex items-center">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[13px] font-semibold text-muted pointer-events-none z-[1]">₹</span>
              <input
                suppressHydrationWarning
                key={params?.minPrice || 'min-reset'}
                name="minPrice"
                defaultValue={params?.minPrice}
                placeholder="Min"
                inputMode="numeric"
                className="w-full h-[38px] pl-6 pr-3 py-0 border-[1.5px] border-[var(--line)] rounded-[10px] bg-[var(--paper)] text-[13px] font-medium text-ink outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-muted placeholder:font-normal focus:border-ink focus:shadow-[0_0_0_3px_oklch(0.235_0.012_55/0.08)]"
              />
            </div>
            <span className="text-muted text-sm font-medium shrink-0">–</span>
            <div className="flex-1 relative flex items-center">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[13px] font-semibold text-muted pointer-events-none z-[1]">₹</span>
              <input
                suppressHydrationWarning
                key={params?.maxPrice || 'max-reset'}
                name="maxPrice"
                defaultValue={params?.maxPrice}
                placeholder="Max"
                inputMode="numeric"
                className="w-full h-[38px] pl-6 pr-3 py-0 border-[1.5px] border-[var(--line)] rounded-[10px] bg-[var(--paper)] text-[13px] font-medium text-ink outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-muted placeholder:font-normal focus:border-ink focus:shadow-[0_0_0_3px_oklch(0.235_0.012_55/0.08)]"
              />
            </div>
          </div>
        </FilterSection>

        {/* Brand filter group */}
        <FilterSection title="Brand" defaultOpen={!!params?.brand}>
          <BrandChecklist name="brand" value={params?.brand || ''} />
        </FilterSection>

        {/* Weight filter group */}
        <FilterSection title="Weight" defaultOpen={!!params?.weight}>
          <FilterPills
            options={[
              { value: '100g', label: '100g' },
              { value: '250g', label: '250g' },
              { value: '300g', label: '300g' },
              { value: '400g', label: '400g' },
              { value: '500g', label: '500g' },
              { value: '1kg', label: '1kg' },
              { value: '1L', label: '1L' },
            ]}
            name="weight"
            value={params?.weight || ''}
          />
        </FilterSection>

        {/* Discount filter group */}
        <FilterSection title="Discount" defaultOpen={!!params?.minDiscount}>
          <FilterPills
            options={[
              { value: '10', label: '10% off+' },
              { value: '20', label: '20% off+' },
              { value: '30', label: '30% off+' },
              { value: '50', label: '50% off+' },
            ]}
            name="minDiscount"
            value={params?.minDiscount || ''}
            variant="discount"
          />
        </FilterSection>

        <div className="flex items-center gap-3 pt-4">
          <button suppressHydrationWarning type="submit" className="flex-1 h-[42px] inline-flex items-center justify-center gap-2 bg-ink text-paper border-none rounded-xl text-[13px] font-[650] cursor-pointer transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[oklch(0.30_0.014_55)] hover:-translate-y-px hover:shadow-[0_4px_14px_oklch(0.2_0.01_55/0.15)] active:translate-y-0 active:scale-[0.98]">
            Apply Filters
          </button>
          <button suppressHydrationWarning type="reset" className="bg-transparent border-none text-muted text-[13px] font-medium cursor-pointer transition-colors duration-200 whitespace-nowrap hover:text-accent">
            Clear
          </button>
        </div>
      </FilterForm>
    </div>
  );

  return (
    <>
      {/* ═══ Shop Hero — Compact entrance ═══ */}
      <section className="bg-[oklch(0.960_0.004_79)] border-b border-[var(--section-rule)]">
        <div className="container py-8 sm:py-10 lg:py-12">
          {activeCategoryObj && (
            <Breadcrumbs items={[
              { label: 'Home', href: '/' },
              { label: 'Shop', href: '/shop' },
              { label: activeCategoryObj.name }
            ]} />
          )}
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="flex items-center gap-3 mb-3.5 mt-4 before:content-[''] before:block before:w-8 before:h-[1px] before:bg-accent">
                <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-accent font-sans">
                  {eyebrowText}
                </span>
              </div>
              <h1 className="font-display text-[clamp(1.6rem,4vw,2.8rem)] leading-[1.08] tracking-tight">
                {headingText}
              </h1>
              {subText && (
                <p className="mt-3 text-[15px] leading-relaxed text-ink-2 max-w-lg">
                  {subText}
                </p>
              )}
            </div>

            <div className="flex items-center gap-4 lg:pb-1">
              <div className="group relative overflow-visible bg-[oklch(0.976_0.003_82)] border border-[var(--line)] rounded-2xl py-3.5 px-5 shadow-[0_8px_24px_oklch(0.2_0.01_55/0.06)] pr-24 sm:pr-28 min-w-[220px]">
                {/* Sitting boy with orange: Small Choices Healthier Tomorrows */}
                <div className="absolute top-0 right-1.5 sm:right-1.5 md:right-1 w-[82px] sm:w-[98px] md:w-[118px] -translate-y-[63.4%] [transform-origin:50%_63.4%] pointer-events-none select-none z-10 transition-transform duration-350 ease-[cubic-bezier(0.34,1.56,0.64,1)]" aria-hidden="true">
                  <img
                    src="/images/shop/shop-collection-sitter.png"
                    alt=""
                    width={118}
                    height={114}
                    loading="eager"
                    className="block w-full h-auto drop-shadow-[0_4px_10px_rgba(33,30,27,0.08)] animate-shop-sitter-sway [transform-origin:50%_63.4%] group-hover:-rotate-[1.5deg] group-hover:scale-104 transition-transform duration-350 motion-reduce:animate-none"
                  />
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted font-sans whitespace-nowrap">In this collection</p>
                  <p className="mt-0.5 font-display text-xl whitespace-nowrap"><span className="tabular-nums">{totalCount}</span> products</p>
                </div>
              </div>
            </div>
          </div>

          {/* Category options row flanked by left walking boy and right cart boy matching reference */}
          <div className="group/options mt-7 flex items-end justify-between gap-3 lg:gap-6 relative w-full">
            {/* Left: Walking boy with tote & "Good Food Brighter Days" */}
            <div className="hidden sm:block shrink-0 pointer-events-none select-none leading-none -mb-1 w-[130px] lg:w-[clamp(150px,13vw,190px)]" aria-hidden="true">
              <img
                src="/images/shop/shop-left-boy.png"
                alt=""
                width={200}
                height={133}
                loading="eager"
                className="block w-full h-auto drop-shadow-[0_4px_12px_rgba(35,30,25,0.05)] animate-shop-boy-step [transform-origin:bottom_center] transition-transform duration-350 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover/options:-translate-y-[3px] group-hover/options:scale-102 motion-reduce:animate-none"
              />
            </div>

            {/* Middle: Category Chips centered */}
            <div className="flex-1 min-w-0 flex justify-center items-end w-full pb-1.5">
              <CategoryChips categories={categories} activeCat={activeCat} />
            </div>

            {/* Right: Boy pushing cart with "Freshness in Every Cart" */}
            <div className="hidden md:block shrink-0 pointer-events-none select-none leading-none -mb-1 w-[160px] lg:w-[clamp(150px,13vw,190px)]" aria-hidden="true">
              <img
                src="/images/shop/shop-right-cart.png"
                alt=""
                width={200}
                height={133}
                loading="lazy"
                className="block w-full h-auto drop-shadow-[0_4px_12px_rgba(35,30,25,0.05)] animate-shop-cart-glide [transform-origin:bottom_center] transition-transform duration-350 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover/options:-translate-x-1 group-hover/options:scale-102 motion-reduce:animate-none"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ═══ Main Shop Area ═══ */}
      <div className="bg-[oklch(0.952_0.005_78)] min-h-screen">
        <div className="container py-7 sm:py-8 lg:py-9">
          <div className="grid lg:grid-cols-[260px_1fr] gap-7 lg:gap-8">
            {/* Sidebar — Premium elevated */}
            <aside className="hidden lg:block">
              <StickySidebar topOffset={80} bottomOffset={24}>
                <div className="bg-[oklch(0.968_0.004_80)] border border-[var(--line)] rounded-[20px] shadow-[0_10px_28px_oklch(0.2_0.01_55/0.07)] overflow-hidden">
                  <div className="flex items-start justify-between px-5 pt-5 pb-4 border-b border-[var(--section-rule)] bg-[oklch(0.968_0.004_80)]">
                    <div>
                      <p className="font-display text-xl tracking-tight">Refine</p>
                      <p className="mt-0.5 text-[12px] text-muted">Find exactly what you need</p>
                    </div>
                    <Link
                      href="/shop"
                      className="text-[11px] font-bold uppercase tracking-[0.1em] text-accent hover:text-accent-hover transition-colors"
                    >
                      Clear all
                    </Link>
                  </div>
                  <div className="px-5 pt-1 pb-5">
                    {filterContent}
                  </div>
                </div>
              </StickySidebar>
            </aside>

            {/* Main content area */}
            <div className="min-w-0">
              <ShopResults
                products={products}
                offer={offer}
                totalCount={totalCount}
                mobileFilters={
                  <MobileFilterDrawer
                    key="mobile-drawer"
                    categories={categoryTree}
                    activeCat={activeCat}
                    searchParams={params}
                  />
                }
                sortControls={
                  <FilterForm key="desktop-form" className="flex items-center gap-2 sm:gap-2.5 flex-1 min-w-0">
                    {activeCat && <input suppressHydrationWarning key="cat-input" type="hidden" name="category" value={activeCat} />}
                    {params?.search && <input suppressHydrationWarning key="search-input" type="hidden" name="search" value={params.search} />}
                    {params?.minPrice && <input suppressHydrationWarning key="minp-input" type="hidden" name="minPrice" value={params.minPrice} />}
                    {params?.maxPrice && <input suppressHydrationWarning key="maxp-input" type="hidden" name="maxPrice" value={params.maxPrice} />}
                    {params?.brand && <input suppressHydrationWarning key="brand-input" type="hidden" name="brand" value={params.brand} />}
                    <span className="text-[12px] sm:text-[13px] font-bold text-ink whitespace-nowrap shrink-0">Sort</span>
                    <CustomSelect
                      key={params?.sort || 'sort-reset'}
                      id="sort-select"
                      name="sort"
                      defaultValue={params?.sort || '-createdAt'}
                      options={SORT_OPTIONS}
                      className="flex-1 min-w-0 sm:flex-none sm:w-[160px]"
                      autoSubmit={true}
                      isSearchable={false}
                    />
                    <span className="text-[12px] sm:text-[13px] font-bold text-ink whitespace-nowrap hidden sm:block ml-2 shrink-0">Show</span>
                    <div className="hidden sm:block shrink-0">
                      <CustomSelect
                        suppressHydrationWarning
                        key={params?.limit || 'limit-reset'}
                        id="limit-select"
                        name="limit"
                        defaultValue={params?.limit || '12'}
                        options={[
                          { value: '10', label: '10 per page' },
                          { value: '12', label: '12 per page' },
                          { value: '20', label: '20 per page' },
                          { value: '30', label: '30 per page' },
                          { value: '50', label: '50 per page' },
                        ]}
                        className="w-[130px]"
                        autoSubmit={true}
                        isSearchable={false}
                      />
                    </div>
                  </FilterForm>
                }
              />

              <Pagination
                currentPage={Number(params?.page) || 1}
                totalPages={meta.totalPages}
                searchParams={params}
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
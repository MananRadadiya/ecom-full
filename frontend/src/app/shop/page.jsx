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
import Pagination from '@/components/ui/Pagination';
import CategoryChips from '@/components/ui/CategoryChips';
import Breadcrumbs from '@/components/ui/Breadcrumbs';

import { ChevronDown } from 'lucide-react';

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

  const filterContent = (
    <div className="flex flex-col gap-0">
      {/* Category filter group */}
      <div className="py-3.5 border-b border-section-rule">
        <details className="group" open={!!activeCat}>
          <summary className="flex items-center justify-between cursor-pointer list-none touch-target">
            <h3 className="text-[16px] font-semibold text-ink tracking-[-0.02em] leading-[1.4] m-0">Categories</h3>
            <span className="text-muted group-open:rotate-180 transition-transform"><ChevronDown size={14} /></span>
          </summary>
          <div className="pt-2">
            <CategoryTree categories={buildCategoryTree(categories)} activeCat={activeCat} />
          </div>
        </details>
      </div>

      <FilterForm className="flex flex-col gap-0">
        {activeCat && <input key="sidebar-cat-input" type="hidden" name="category" value={activeCat} />}
        {params?.search && <input key="sidebar-search-input" type="hidden" name="search" value={params.search} />}
        {params?.offer && <input key="sidebar-offer-input" type="hidden" name="offer" value={params.offer} />}

        {/* Price filter group */}
        <div className="py-3.5 border-b border-section-rule">
          <details className="group" open={!!(params?.minPrice || params?.maxPrice)}>
            <summary className="flex items-center justify-between cursor-pointer list-none touch-target">
              <h3 className="text-[16px] font-semibold text-ink tracking-[-0.02em] leading-[1.4] m-0">Price</h3>
              <span className="text-muted group-open:rotate-180 transition-transform"><ChevronDown size={14} /></span>
            </summary>
            <div className="pt-2 flex items-center gap-2">
              <input suppressHydrationWarning key={params?.minPrice || 'min-reset'} name="minPrice" defaultValue={params?.minPrice} placeholder="Min" className="field h-10 text-sm px-3 rounded-lg" inputMode="numeric" />
              <span className="text-muted text-sm">–</span>
              <input suppressHydrationWarning key={params?.maxPrice || 'max-reset'} name="maxPrice" defaultValue={params?.maxPrice} placeholder="Max" className="field h-10 text-sm px-3 rounded-lg" inputMode="numeric" />
            </div>
          </details>
        </div>

        {/* Brand filter group */}
        <div className="py-3.5 border-b border-section-rule">
          <details className="group" open={!!params?.brand}>
            <summary className="flex items-center justify-between cursor-pointer list-none touch-target">
              <h3 className="text-[16px] font-semibold text-ink tracking-[-0.02em] leading-[1.4] m-0">Brand</h3>
              <span className="text-muted group-open:rotate-180 transition-transform"><ChevronDown size={14} /></span>
            </summary>
            <div className="pt-2">
              <CustomSelect
                key={params?.brand || 'brand-reset'}
                name="brand"
                defaultValue={params?.brand || ''}
                options={[
                  { value: '', label: 'All Brands' },
                  { value: "Nature's Best", label: "Nature's Best" },
                  { value: 'Happy Hens', label: 'Happy Hens' },
                  { value: 'Daily Bake', label: 'Daily Bake' },
                  { value: 'Nutty Delights', label: 'Nutty Delights' },
                  { value: 'Cocoa Craze', label: 'Cocoa Craze' },
                  { value: 'Green Farms', label: 'Green Farms' },
                  { value: 'Dairy Bliss', label: 'Dairy Bliss' },
                  { value: 'Crunchy Bites', label: 'Crunchy Bites' },
                  { value: 'Juicy Fresh', label: 'Juicy Fresh' },
                  { value: 'Fizz Co', label: 'Fizz Co' },
                ]}
                autoSubmit={true}
              />
            </div>
          </details>
        </div>

        {/* Weight filter group */}
        <div className="py-3.5 border-b border-section-rule">
          <details className="group">
            <summary className="flex items-center justify-between cursor-pointer list-none touch-target">
              <h3 className="text-[16px] font-semibold text-ink tracking-[-0.02em] leading-[1.4] m-0">Weight</h3>
              <span className="text-muted group-open:rotate-180 transition-transform"><ChevronDown size={14} /></span>
            </summary>
            <div className="pt-2">
              <CustomSelect
                key={params?.weight || 'weight-reset'}
                name="weight"
                defaultValue={params?.weight || ''}
                options={[
                  { value: '', label: 'Any weight' },
                  { value: '100g', label: '100g' },
                  { value: '250g', label: '250g' },
                  { value: '300g', label: '300g' },
                  { value: '400g', label: '400g' },
                  { value: '1kg', label: '1kg' },
                  { value: '1L', label: '1L' },
                ]}
                autoSubmit={true}
              />
            </div>
          </details>
        </div>

        {/* Discount filter group */}
        <div className="py-3.5">
          <details className="group">
            <summary className="flex items-center justify-between cursor-pointer list-none touch-target">
              <h3 className="text-[16px] font-semibold text-ink tracking-[-0.02em] leading-[1.4] m-0">Discount</h3>
              <span className="text-muted group-open:rotate-180 transition-transform"><ChevronDown size={14} /></span>
            </summary>
            <div className="pt-2">
              <CustomSelect
                key={params?.minDiscount || 'minDiscount-reset'}
                name="minDiscount"
                defaultValue={params?.minDiscount || ''}
                options={[
                  { value: '', label: 'Any discount' },
                  { value: '10', label: '10% Off or more' },
                  { value: '20', label: '20% Off or more' },
                  { value: '30', label: '30% Off or more' },
                ]}
                autoSubmit={true}
              />
            </div>
          </details>
        </div>

        <div className='flex gap-2 w-full pt-3'>
          <button suppressHydrationWarning type="submit" className="btn btn-primary w-full h-11 rounded-xl text-sm">Apply</button>
          <button suppressHydrationWarning type="reset" className='btn btn-ghost w-full h-11 rounded-xl text-sm'>Clear</button>
        </div>
      </FilterForm>
    </div>
  );

  return (
    <>
      {/* ═══ Shop Hero — Compact entrance ═══ */}
      <section className="shop-hero">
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
              <div className="shop-hero-eyebrow mt-4">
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
              <div className="shop-hero-count">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted font-sans">In this collection</p>
                <p className="mt-0.5 font-display text-xl"><span className="tabular-nums">{totalCount}</span> products</p>
              </div>
            </div>
          </div>

          {/* Category chips */}
          <div className="mt-7">
            <CategoryChips categories={categories} activeCat={activeCat} />
          </div>
        </div>
      </section>

      {/* ═══ Main Shop Area ═══ */}
      <div className="shop-page-bg">
        <div className="container py-7 sm:py-8 lg:py-9">
          <div className="grid lg:grid-cols-[260px_1fr] gap-7 lg:gap-8">
            {/* Sidebar — Premium elevated */}
            <aside className="hidden lg:block">
              <StickySidebar topOffset={80} bottomOffset={24}>
                <div className="shop-sidebar">
                  <div className="sidebar-header">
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
                  <MobileFilterDrawer key="mobile-drawer">
                    {filterContent}
                  </MobileFilterDrawer>
                }
                sortControls={
                  <FilterForm key="desktop-form" className="flex items-center gap-1 sm:gap-2 flex-1 min-w-0">
                    {activeCat && <input key="cat-input" type="hidden" name="category" value={activeCat} />}
                    {params?.search && <input key="search-input" type="hidden" name="search" value={params.search} />}
                    {params?.minPrice && <input key="minp-input" type="hidden" name="minPrice" value={params.minPrice} />}
                    {params?.maxPrice && <input key="maxp-input" type="hidden" name="maxPrice" value={params.maxPrice} />}
                    {params?.brand && <input key="brand-input" type="hidden" name="brand" value={params.brand} />}
                    <span className="text-[12px] sm:text-[13px] font-bold text-ink whitespace-nowrap hidden sm:block">Sort by</span>
                    <span className="text-[12px] sm:text-[13px] font-bold text-ink whitespace-nowrap sm:hidden">Sort</span>
                    <CustomSelect
                      key={params?.sort || 'sort-reset'}
                      id="sort-select"
                      name="sort"
                      defaultValue={params?.sort || '-createdAt'}
                      options={SORT_OPTIONS}
                      className="flex-1 min-w-[110px] sm:flex-none sm:w-[160px]"
                      autoSubmit={true}
                    />
                    <span className="text-[12px] sm:text-[13px] font-bold text-ink whitespace-nowrap hidden sm:block ml-2">Show</span>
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
                      className="flex-1 min-w-[100px] sm:flex-none sm:w-[130px]"
                      autoSubmit={true}
                    />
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
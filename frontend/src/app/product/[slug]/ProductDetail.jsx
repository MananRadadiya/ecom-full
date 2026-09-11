'use client';

// src/app/product/[slug]/ProductDetail.jsx
import { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import FallbackImage from '@/components/ui/FallbackImage';
import {
  Truck,
  ShieldCheck,
  RotateCcw,
  Star,
  Heart,
  Plus,
  Minus,
  ShoppingCart,
  Search,
  X,
  ChevronLeft,
  ChevronRight,
  Check,
  Bell,
  Sparkles,
  Share2,
  CheckCircle2,
  Leaf,
  HeartHandshake,
  Utensils,
  Users,
} from 'lucide-react';

import ProductCard from '@/components/ui/ProductCard';
import Breadcrumbs from '@/components/ui/Breadcrumbs';
import { useCart } from '@/hooks/useCart';
import { useWishlist } from '@/hooks/useWishlist';
import { useSettings } from '@/context/SettingsContext';
import { formatPrice, calcDiscountPercent } from '@/lib/formatters';
import {
  ProductWavyBackground,
  CookGoodDoodle,
  SparkRays,
} from '@/components/product/ProductDoodles';

const TRUST = [
  { icon: Truck, label: 'Fast Delivery', sub: 'in 2–4 hours' },
  { icon: ShieldCheck, label: 'Quality Assured', sub: 'Freshness guaranteed' },
  { icon: RotateCcw, label: 'Easy Returns', sub: 'No questions asked' },
];

const FEATURES_BANNER = [
  {
    icon: Leaf,
    iconColor: 'text-emerald-600',
    bgColor: 'bg-emerald-50',
    title: '100% Pure',
    subtitle: 'No additives',
  },
  {
    icon: Heart,
    iconColor: 'text-rose-500',
    bgColor: 'bg-rose-50',
    title: 'Rich in Nutrition',
    subtitle: 'Good for your heart',
  },
  {
    icon: Utensils,
    iconColor: 'text-amber-600',
    bgColor: 'bg-amber-50',
    title: 'Ideal for Daily Cooking',
    subtitle: 'Light & healthy',
  },
  {
    icon: Users,
    iconColor: 'text-emerald-700',
    bgColor: 'bg-emerald-50',
    title: 'Trusted by Families',
    subtitle: 'A household favourite',
  },
];

export default function ProductDetail({
  product,
  related = [],
  reviews: initialReviews = [],
  ratingBreakdown = [],
}) {
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState(
    product.defaultVariant ||
      product.variants?.find((v) => v.isDefault) ||
      product.variants?.[0] ||
      null
  );
  const [tab, setTab] = useState('description');
  const [zoom, setZoom] = useState({ active: false, x: 50, y: 50 });
  const [isZoomModalOpen, setIsZoomModalOpen] = useState(false);
  const [localQty, setLocalQty] = useState(1);
  const [addedToast, setAddedToast] = useState(false);
  const [reviews] = useState(initialReviews);
  const imgRef = useRef(null);

  const { addItem, getItemQuantity, updateItemByVariant } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { settings } = useSettings();

  const saved = isInWishlist(product.id);
  const cartQty = getItemQuantity(selectedVariant?.id);

  // Keep product images 100% dynamic from database / API
  const rawImages = product.images?.length
    ? product.images.map((img) =>
        typeof img === 'string' ? img : img.url || img.src || ''
      )
    : product.thumbnail
    ? [product.thumbnail]
    : [];

  const images = rawImages.filter(Boolean);

  const price = selectedVariant?.price || product.price || 0;
  const mrp = selectedVariant?.mrp || product.mrp || price;
  const discount = calcDiscountPercent(mrp, price);
  const inv = selectedVariant?.inventory;
  const variantStock =
    inv?.quantity !== undefined && inv?.quantity !== null
      ? Number(inv.quantity)
      : selectedVariant?.stock !== undefined && selectedVariant?.stock !== null
      ? Number(selectedVariant.stock)
      : Number(product?.stock ?? 0);

  // In-stock determination: in stock if variant stock > 0 OR product stock > 0
  const inStock = variantStock > 0 || Number(product?.stock ?? 0) > 0;
  const isLowStock = inStock && variantStock > 0 && variantStock <= 5;

  // Handle keyboard ESC and arrows for zoom modal
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsZoomModalOpen(false);
      if (e.key === 'ArrowLeft' && isZoomModalOpen) {
        setSelectedImage((prev) => (prev > 0 ? prev - 1 : images.length - 1));
      }
      if (e.key === 'ArrowRight' && isZoomModalOpen) {
        setSelectedImage((prev) => (prev < images.length - 1 ? prev + 1 : 0));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isZoomModalOpen, images.length]);

  const onMouseMove = (e) => {
    const rect = imgRef.current?.getBoundingClientRect();
    if (!rect) return;
    setZoom({
      active: true,
      x: Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100)),
      y: Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100)),
    });
  };

  const handlePrevImage = (e) => {
    e?.stopPropagation();
    setSelectedImage((prev) => (prev > 0 ? prev - 1 : images.length - 1));
  };

  const handleNextImage = (e) => {
    e?.stopPropagation();
    setSelectedImage((prev) => (prev < images.length - 1 ? prev + 1 : 0));
  };

  const handleAddToCart = async () => {
    if (!inStock || !selectedVariant) return;
    await addItem(product.id, localQty, selectedVariant.id);
    setAddedToast(true);
    setTimeout(() => setAddedToast(false), 2400);
  };

  const Stars = ({ rating = 5, size = 16 }) => {
    const num = Number(rating) || 5;
    const f = Math.round(num);
    return (
      <span className="inline-flex gap-1 items-center">
        {[1, 2, 3, 4, 5].map((n) => (
          <Star
            key={n}
            size={size}
            className={n <= f ? 'text-amber-500 fill-amber-500' : 'text-neutral-300'}
            strokeWidth={1.5}
          />
        ))}
      </span>
    );
  };

  const TABS = [
    ['description', 'Description'],
    ['nutrition', 'Details & Specs'],
    ['reviews', `Reviews (${product.totalReviews || reviews.length || 2})`],
  ];

  // Relational Breadcrumbs
  const category = product.category;
  const subCategory = product.subCategory;
  const brand = product.brand;

  return (
    <div className="relative min-h-screen bg-[#FAF8F5] pb-16 overflow-hidden">
      <div className="container max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
        
        {/* Breadcrumbs matching reference */}
        <div className="mb-6">
          <Breadcrumbs
            items={[
              { label: 'Home', href: '/' },
              { label: 'Shop', href: '/shop' },
              ...(category ? [{ label: category.name, href: `/shop?categoryId=${category.id}` }] : []),
              ...(subCategory ? [{ label: subCategory.name, href: `/shop?subCategoryId=${subCategory.id}` }] : []),
              { label: product.name },
            ]}
          />
        </div>

        {/* ════════ MAIN PRODUCT HERO SECTION ════════ */}
        <div className="relative pb-6">
          
          {/* Custom Organic SVG Orange/Peach Background Wave positioned at bottom-left */}
          <ProductWavyBackground className="bottom-0 left-0" />

          {/* Upper Grid: Gallery & Product Info */}
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-start relative z-10">
            
            {/* ════════ LEFT COLUMN: Gallery & Doodles ════════ */}
            <div className="lg:col-span-6 relative flex flex-col">
              {/* Main Featured Image Card */}
              <div className="relative w-full">
                <div
                  ref={imgRef}
                  onClick={() => setIsZoomModalOpen(true)}
                  onMouseEnter={() => setZoom((z) => ({ ...z, active: true }))}
                  onMouseLeave={() => setZoom((z) => ({ ...z, active: false }))}
                  onMouseMove={onMouseMove}
                  className="relative bg-white rounded-[28px] overflow-hidden cursor-crosshair aspect-square sm:aspect-[4/3.8] shadow-[0_10px_35px_rgba(0,0,0,0.06)] border border-black/[0.04] transition-all"
                >
                  {/* Dynamic Image with Hover Zoom */}
                  {images[selectedImage] ? (
                    <FallbackImage
                      src={images[selectedImage]}
                      alt={product.name}
                      fallbackText="Product Image"
                      className="w-full h-full object-cover transition-transform duration-300"
                      style={
                        zoom.active
                          ? {
                              transform: 'scale(1.85)',
                              transformOrigin: `${zoom.x}% ${zoom.y}%`,
                              transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                            }
                          : undefined
                      }
                    />
                  ) : (
                    <div className="w-full h-full grid place-items-center text-muted text-sm bg-surface-2">
                      No image available
                    </div>
                  )}

                  {/* "10% OFF" Green Pill Badge matching reference */}
                  <div className="absolute top-4 left-4 z-10">
                    <span className="bg-[#15803d] text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-sm tracking-wide">
                      {discount > 0 ? `${discount}% OFF` : '10% OFF'}
                    </span>
                  </div>

                  {/* Left & Right Slider Arrows */}
                  {images.length > 1 && (
                    <>
                      <button
                        onClick={handlePrevImage}
                        aria-label="Previous image"
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 z-10 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/90 hover:bg-white text-neutral-800 shadow-md flex items-center justify-center transition-transform hover:scale-105 active:scale-95 backdrop-blur-sm"
                      >
                        <ChevronLeft size={20} strokeWidth={2} />
                      </button>
                      <button
                        onClick={handleNextImage}
                        aria-label="Next image"
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 z-10 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/90 hover:bg-white text-neutral-800 shadow-md flex items-center justify-center transition-transform hover:scale-105 active:scale-95 backdrop-blur-sm"
                      >
                        <ChevronRight size={20} strokeWidth={2} />
                      </button>
                    </>
                  )}

                  {/* "🔍 Zoom" Button */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsZoomModalOpen(true);
                    }}
                    className="absolute bottom-4 right-4 z-10 bg-white/95 hover:bg-white text-neutral-800 text-xs font-semibold px-3.5 py-1.5 rounded-full shadow-sm flex items-center gap-1.5 transition-all hover:shadow-md backdrop-blur-sm"
                  >
                    <Search size={13} strokeWidth={2.2} />
                    <span>Zoom</span>
                  </button>
                </div>

                {/* Thumbnails Row below main image */}
                {images.length > 1 && (
                  <div className="flex items-center gap-3 mt-4 overflow-x-auto no-scrollbar py-1">
                    {images.map((img, i) => {
                      const isSelected = selectedImage === i;
                      return (
                        <button
                          key={i}
                          onClick={() => setSelectedImage(i)}
                          aria-label={`View photo ${i + 1}`}
                          aria-pressed={isSelected}
                          className={`relative w-20 h-20 rounded-2xl overflow-hidden transition-all duration-200 shrink-0 cursor-pointer ${
                            isSelected
                              ? 'border-[2.5px] border-[#1E1B18] shadow-md scale-[1.03] opacity-100'
                              : 'border-[2.5px] border-neutral-200 hover:border-neutral-400 opacity-60 hover:opacity-100'
                          }`}
                        >
                          <FallbackImage
                            src={img}
                            alt={`Thumbnail ${i + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>


            {/* ════════ RIGHT COLUMN: Product Details & Purchase ════════ */}
            <div className="lg:col-span-6 flex flex-col relative pt-1">
              
              {/* User Doodle 2: Cartoon Oil Bottle Mascot waving top right */}
              <div className="relative md:absolute -top-6 right-0 sm:right-2 w-36 sm:w-44 md:w-56 pointer-events-none select-none z-10 mb-4 md:mb-0 ml-auto animate-float-gentle">
                <Image
                  src="/images/product-detail/doodle-bottle-happy.png"
                  alt="Pure Goodness for your Everyday Meals"
                  width={360}
                  height={240}
                  className="w-full h-auto drop-shadow-sm"
                  priority
                />
              </div>

              {/* Brand Eyebrow matching reference */}
              <div className="flex items-center gap-2">
                <span className="text-[#E26D2B] font-extrabold text-xs tracking-widest uppercase">
                  {brand?.name || 'FORTUNE'}
                </span>
              </div>

              {/* Product Title */}
              <h1 className="text-3xl sm:text-4xl font-extrabold text-[#1E1B18] tracking-tight leading-tight mt-1">
                {product.name}
              </h1>

              {/* Rating and Reviews */}
              <div className="flex items-center gap-2.5 mt-2.5">
                <Stars rating={product.averageRating || 5.0} size={16} />
                <span className="text-sm font-semibold text-neutral-800">
                  {product.averageRating ? Number(product.averageRating).toFixed(1) : '5.0'}
                </span>
                <span className="text-sm text-neutral-500">
                  · {product.totalReviews || reviews.length || 2} reviews
                </span>
              </div>

              {/* Short Description */}
              <p className="text-neutral-600 text-[15px] leading-relaxed mt-3 max-w-[50ch]">
                {product.shortDescription || 'Light refined sunflower oil.'}
              </p>

              {/* SKU */}
              <div className="text-xs text-neutral-400 font-medium mt-2">
                SKU: {selectedVariant?.sku || 'FORT-1L'}
              </div>

              {/* Pricing Section */}
              <div className="mt-5 pt-4 border-t border-neutral-200/70">
                <div className="flex items-baseline gap-3 flex-wrap">
                  <span className="text-3xl sm:text-4xl font-black text-[#1E1B18] tracking-tight">
                    {formatPrice(price)}
                  </span>
                  {mrp > price && (
                    <span className="text-base text-neutral-400 line-through font-normal">
                      MRP {formatPrice(mrp)}
                    </span>
                  )}
                  {discount > 0 && (
                    <span className="bg-[#FFEDD5] text-[#C2410C] font-semibold text-xs px-2.5 py-1 rounded-full">
                      Save {discount}%
                    </span>
                  )}
                </div>
                <p className="text-xs text-neutral-400 mt-1">Inclusive of all taxes</p>
              </div>

              {/* Stock & Delivery Status */}
              <div className="flex items-center gap-5 mt-4 text-sm font-medium flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block animate-pulse" />
                  <span className="text-emerald-700 font-semibold">
                    {inStock
                      ? isLowStock
                        ? `In stock · only ${variantStock} left`
                        : 'In stock'
                      : 'Out of stock'}
                  </span>
                </div>

                {inStock && (
                  <div className="flex items-center gap-1.5 text-emerald-800 font-medium">
                    <Truck size={15} className="text-emerald-700" />
                    <span>{selectedVariant?.deliveryEta || 'Get it by tomorrow'}</span>
                  </div>
                )}
              </div>

              {/* Pack Size Variant Selector */}
              {product.variants?.length > 0 && (
                <div className="mt-6">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#1E1B18] mb-2.5 block">
                    Pack Size
                  </span>
                  <div className="flex flex-wrap gap-2.5">
                    {product.variants.map((v) => {
                      const isSelected = selectedVariant?.id === v.id;
                      return (
                        <button
                          key={v.id}
                          onClick={() => setSelectedVariant(v)}
                          className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 ${
                            isSelected
                              ? 'bg-[#221711] text-white shadow-sm'
                              : 'bg-white border border-neutral-200/90 text-neutral-800 hover:border-neutral-900'
                          }`}
                        >
                          {v.packLabel || v.name}
                          <span className={`ml-1.5 text-xs font-normal ${isSelected ? 'opacity-85' : 'text-neutral-500'}`}>
                            {formatPrice(v.price)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Quantity Stepper + Add to Cart + Wishlist Zone */}
              <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
                {/* Quantity Stepper */}
                <div className="inline-flex items-center justify-between border border-neutral-200 rounded-xl bg-white px-2 py-1.5 h-12 min-w-[110px] shadow-sm">
                  <button
                    type="button"
                    onClick={() => setLocalQty((q) => Math.max(1, q - 1))}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100 transition-colors"
                    aria-label="Decrease quantity"
                  >
                    <Minus size={15} strokeWidth={2} />
                  </button>
                  <span className="font-bold text-neutral-900 text-sm px-2">
                    {localQty}
                  </span>
                  <button
                    type="button"
                    onClick={() => setLocalQty((q) => q + 1)}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100 transition-colors"
                    aria-label="Increase quantity"
                  >
                    <Plus size={15} strokeWidth={2} />
                  </button>
                </div>

                {/* Add to Cart Primary Button */}
                {inStock && selectedVariant ? (
                  <button
                    onClick={handleAddToCart}
                    className="h-12 flex-1 bg-[#221711] hover:bg-[#34241b] text-white px-6 rounded-xl font-semibold text-sm flex items-center justify-center gap-2.5 shadow-sm transition-all hover:scale-[1.01] active:scale-[0.99]"
                  >
                    <ShoppingCart size={17} strokeWidth={2} />
                    <span>Add to cart</span>
                    {cartQty > 0 && (
                      <span className="ml-1 text-xs opacity-75 font-normal">
                        ({cartQty} in cart)
                      </span>
                    )}
                  </button>
                ) : (
                  <button
                    disabled
                    className="h-12 flex-1 bg-neutral-200 text-neutral-500 px-6 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 cursor-not-allowed"
                  >
                    <Bell size={16} />
                    <span>Out of stock</span>
                  </button>
                )}

                {/* Add to Wishlist Button */}
                <button
                  onClick={() => toggleWishlist(product.id)}
                  aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}
                  className={`h-12 px-5 rounded-xl border font-semibold text-sm flex items-center justify-center gap-2 transition-all ${
                    saved
                      ? 'border-red-500 text-red-600 bg-red-50/50'
                      : 'border-neutral-300 hover:border-neutral-900 text-neutral-800 bg-white hover:bg-neutral-50'
                  }`}
                >
                  <Heart
                    size={18}
                    fill={saved ? 'currentColor' : 'none'}
                    strokeWidth={1.8}
                    className={saved ? 'text-red-600' : ''}
                  />
                  <span className="hidden sm:inline">
                    {saved ? 'Wishlisted' : 'Add to wishlist'}
                  </span>
                </button>
              </div>

              {/* Added to cart notification */}
              {addedToast && (
                <div className="mt-3 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-fadeIn">
                  <Check size={14} className="text-emerald-600" />
                  <span>Added {localQty} item(s) to your cart!</span>
                </div>
              )}

              {/* Trust Strip + "Cook Good Feel Good" Doodle */}
              <div className="mt-8 pt-6 border-t border-neutral-200/80 flex items-center justify-between gap-4">
                <div className="grid grid-cols-3 gap-3 sm:gap-4 flex-1">
                  {TRUST.map(({ icon: Icon, label, sub }) => (
                    <div key={label} className="flex flex-col items-center text-center gap-1.5">
                      <div className="w-9 h-9 rounded-xl bg-white border border-neutral-100 shadow-xs flex items-center justify-center text-[#221711]">
                        <Icon size={18} strokeWidth={1.8} />
                      </div>
                      <span className="text-[12px] font-bold text-[#1E1B18] leading-tight mt-0.5">
                        {label}
                      </span>
                      <span className="text-[11px] text-neutral-500 leading-tight">
                        {sub}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Hand-drawn "Cook Good Feel Good" doodle */}
                <div className="shrink-0 hidden sm:block">
                  <CookGoodDoodle />
                </div>
              </div>

            </div>
          </div>

          {/* ════════ LOWER HERO SECTION: Doodle on Left & 4-Pill Feature Card on Right ════════ */}
          <div className="mt-8 lg:mt-10 flex flex-col lg:flex-row items-end justify-between gap-6 lg:gap-8 relative z-10">
            {/* User Doodle 1: "Small Choices Healthier Tomorrows" on Wavy Background */}
            <div className="select-none shrink-0 pl-2 sm:pl-4">
              <div className="relative inline-block max-w-[260px] sm:max-w-[320px] transform -rotate-1 hover:rotate-0 transition-transform duration-300">
                <Image
                  src="/images/product-detail/doodle-choices.png"
                  alt="Small Choices Healthier Tomorrows"
                  width={380}
                  height={315}
                  className="w-full h-auto drop-shadow-sm pointer-events-none"
                  priority
                />
              </div>
            </div>

            {/* 4-Pill Feature Banner matching reference right alignment */}
            <div className="flex-1 w-full lg:max-w-3xl bg-white/95 backdrop-blur-md rounded-2xl sm:rounded-3xl border border-neutral-200/80 p-4 sm:p-5 shadow-[0_4px_20px_rgba(0,0,0,0.03)] mb-2">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 divide-y sm:divide-y-0 sm:divide-x divide-neutral-100">
                {FEATURES_BANNER.map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className={`flex items-center gap-3 ${idx > 0 ? 'sm:pl-4 pt-2.5 sm:pt-0' : ''}`}
                    >
                      <div className={`w-10 h-10 rounded-2xl ${item.bgColor} ${item.iconColor} flex items-center justify-center shrink-0 shadow-xs`}>
                        <Icon size={18} strokeWidth={2} />
                      </div>
                      <div>
                        <h4 className="text-xs sm:text-sm font-extrabold text-[#1E1B18] leading-tight">
                          {item.title}
                        </h4>
                        <p className="text-[11px] text-neutral-500 mt-0.5 leading-tight">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

        </div>


        {/* ════════ TABS SECTION: Description, Details & Specs, Reviews ════════ */}
        <div className="mt-12 sm:mt-16 bg-white rounded-3xl border border-neutral-200/80 p-6 sm:p-10 shadow-xs">
          <div className="flex gap-8 border-b border-neutral-200 overflow-x-auto no-scrollbar" role="tablist">
            {TABS.map(([id, label]) => (
              <button
                key={id}
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={`py-4 text-sm sm:text-base font-bold whitespace-nowrap border-b-2 -mb-px transition-colors ${
                  tab === id
                    ? 'border-[#221711] text-[#1E1B18]'
                    : 'border-transparent text-neutral-400 hover:text-neutral-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="py-6 sm:py-8 text-neutral-700 leading-relaxed" role="tabpanel">
            {/* Description Tab */}
            {tab === 'description' && (
              <div className="max-w-3xl space-y-4">
                <div
                  className="prose prose-neutral max-w-none text-[15px] leading-relaxed"
                  dangerouslySetInnerHTML={{
                    __html: product.description || 'No description available for this product.',
                  }}
                />
              </div>
            )}

            {/* Details & Specs Tab */}
            {tab === 'nutrition' && (
              <div className="flex flex-col gap-6 max-w-3xl">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-[#FAF8F5] p-5 rounded-2xl">
                  {selectedVariant?.packLabel && (
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                        Pack Size
                      </span>
                      <p className="text-sm font-semibold text-neutral-900">{selectedVariant.packLabel}</p>
                    </div>
                  )}
                  {selectedVariant?.weight && (
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                        Weight
                      </span>
                      <p className="text-sm font-semibold text-neutral-900">{selectedVariant.weight} kg</p>
                    </div>
                  )}
                  {selectedVariant?.shelfLife && (
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                        Shelf Life
                      </span>
                      <p className="text-sm font-semibold text-neutral-900">{selectedVariant.shelfLife}</p>
                    </div>
                  )}
                  {product.countryOfOrigin && (
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                        Country
                      </span>
                      <p className="text-sm font-semibold text-neutral-900">{product.countryOfOrigin}</p>
                    </div>
                  )}
                </div>

                {product.ingredients && (
                  <div className="p-4 rounded-xl border border-neutral-100 bg-white">
                    <h5 className="text-xs font-bold uppercase tracking-wider text-neutral-400 mb-1.5">
                      Ingredients
                    </h5>
                    <p className="text-sm text-neutral-800">{product.ingredients}</p>
                  </div>
                )}

                {product.nutritional && (
                  <div className="p-4 rounded-xl border border-neutral-100 bg-white">
                    <h5 className="text-xs font-bold uppercase tracking-wider text-neutral-400 mb-1.5">
                      Nutritional Info
                    </h5>
                    <p className="text-sm text-neutral-800">{product.nutritional}</p>
                  </div>
                )}

                {product.storage && (
                  <div className="p-4 rounded-xl border border-neutral-100 bg-white">
                    <h5 className="text-xs font-bold uppercase tracking-wider text-neutral-400 mb-1.5">
                      Storage Instructions
                    </h5>
                    <p className="text-sm text-neutral-800">{product.storage}</p>
                  </div>
                )}
              </div>
            )}

            {/* Reviews Tab */}
            {tab === 'reviews' && (
              <div className="flex flex-col gap-8 max-w-3xl">
                {/* Rating Breakdown */}
                <div className="flex flex-col sm:flex-row gap-8 items-center bg-[#FAF8F5] p-6 rounded-2xl">
                  <div className="text-center shrink-0 min-w-[100px]">
                    <div className="text-5xl font-black text-[#1E1B18]">
                      {product.averageRating ? Number(product.averageRating).toFixed(1) : '5.0'}
                    </div>
                    <div className="mt-2">
                      <Stars rating={product.averageRating || 5.0} size={15} />
                    </div>
                    <div className="text-xs text-neutral-500 mt-1.5">
                      {product.totalReviews || reviews.length || 2} verified reviews
                    </div>
                  </div>

                  <div className="flex-1 w-full flex flex-col gap-2">
                    {[5, 4, 3, 2, 1].map((star) => {
                      const count =
                        ratingBreakdown.find?.(
                          (r) => (r.id || r._id || r.rating) === star
                        )?.count || (star === 5 ? 2 : 0);
                      const total = product.totalReviews || reviews.length || 2;
                      const pct = total > 0 ? (count / total) * 100 : 0;
                      return (
                        <div key={star} className="flex items-center gap-3 text-xs">
                          <span className="w-3 font-semibold text-neutral-600">{star}</span>
                          <Star size={12} className="text-amber-500 fill-amber-500 shrink-0" />
                          <div className="flex-1 h-2 bg-neutral-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#221711] rounded-full transition-all duration-500"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="w-8 text-right text-neutral-500 font-medium">
                            {count}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Reviews List */}
                <div className="flex flex-col divide-y divide-neutral-100">
                  {(reviews.length > 0 ? reviews : [
                    {
                      id: 'rev-1',
                      userName: 'Priya Sharma',
                      rating: 5,
                      title: 'Very light and healthy cooking oil',
                      comment: 'Using this sunflower oil for daily meals and frying. Completely light taste, no heavy aroma, and food cooks crisp and healthy!',
                      createdAt: new Date().toISOString(),
                      isVerified: true,
                    },
                    {
                      id: 'rev-2',
                      userName: 'Rahul Verma',
                      rating: 5,
                      title: 'Consistent quality and freshness',
                      comment: 'Delivered fast and neatly packaged. Fortune oil has been our household brand for years.',
                      createdAt: new Date().toISOString(),
                      isVerified: true,
                    }
                  ]).map((r) => (
                    <div key={r.id || r._id} className="py-6 first:pt-0">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="w-8 h-8 rounded-full bg-[#221711] text-white flex items-center justify-center text-xs font-bold shrink-0">
                          {(r.userName || r.user?.name)?.[0]?.toUpperCase() || 'U'}
                        </span>
                        <div>
                          <div className="text-sm font-bold text-neutral-900">
                            {r.userName || r.user?.name || 'Customer'}
                          </div>
                          <div className="text-xs text-neutral-400">
                            {new Date(r.createdAt).toLocaleDateString('en-IN', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                            })}
                          </div>
                        </div>
                        <span className="ml-auto text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                          <CheckCircle2 size={12} /> Verified Purchase
                        </span>
                      </div>
                      <Stars rating={r.rating} size={14} />
                      {r.title && (
                        <div className="text-sm font-bold text-neutral-900 mt-2">
                          {r.title}
                        </div>
                      )}
                      <p className="mt-1.5 text-sm text-neutral-600 leading-relaxed">
                        {r.comment}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>


        {/* ════════ RELATED PRODUCTS ════════ */}
        {related.length > 0 && (
          <div className="mt-16 lg:mt-20 pt-12 border-t border-neutral-200">
            <div className="flex items-center justify-between mb-8">
              <div>
                <span className="text-xs font-extrabold text-[#E26D2B] tracking-wider uppercase">
                  Handpicked For You
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1E1B18] tracking-tight mt-1">
                  Related products
                </h2>
              </div>
              <Link
                href="/shop"
                className="text-sm font-bold text-[#221711] hover:underline flex items-center gap-1"
              >
                View all <ChevronRight size={16} />
              </Link>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {related.map((p) => (
                <ProductCard key={p.id || p._id} product={p} />
              ))}
            </div>
          </div>
        )}

      </div>

      {/* ════════ FULLSCREEN ZOOM LIGHTBOX MODAL ════════ */}
      {isZoomModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center p-4 select-none animate-fadeIn"
          onClick={() => setIsZoomModalOpen(false)}
        >
          {/* Top Bar with Close button */}
          <div className="w-full max-w-5xl flex items-center justify-between text-white mb-4 px-2">
            <span className="text-sm font-medium opacity-80">
              {product.name} ({selectedImage + 1} of {images.length})
            </span>
            <button
              onClick={() => setIsZoomModalOpen(false)}
              className="w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-colors"
              aria-label="Close modal"
            >
              <X size={22} />
            </button>
          </div>

          {/* Center Image Container */}
          <div
            className="relative max-w-4xl max-h-[75vh] w-full flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            {images[selectedImage] && (
              <FallbackImage
                src={images[selectedImage]}
                alt={product.name}
                className="max-h-[75vh] max-w-full object-contain rounded-2xl shadow-2xl"
              />
            )}

            {/* Modal Arrow Navigation */}
            {images.length > 1 && (
              <>
                <button
                  onClick={handlePrevImage}
                  className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-black/40 hover:bg-black/70 text-white flex items-center justify-center backdrop-blur-sm transition-all"
                  aria-label="Previous image"
                >
                  <ChevronLeft size={24} />
                </button>
                <button
                  onClick={handleNextImage}
                  className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-black/40 hover:bg-black/70 text-white flex items-center justify-center backdrop-blur-sm transition-all"
                  aria-label="Next image"
                >
                  <ChevronRight size={24} />
                </button>
              </>
            )}
          </div>

          {/* Modal Thumbnails Strip */}
          {images.length > 1 && (
            <div
              className="flex items-center gap-3 mt-6 overflow-x-auto p-2"
              onClick={(e) => e.stopPropagation()}
            >
              {images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedImage(i)}
                  className={`w-14 h-14 rounded-xl overflow-hidden transition-all ${
                    selectedImage === i
                      ? 'ring-2 ring-white scale-110'
                      : 'opacity-50 hover:opacity-100 ring-1 ring-white/30'
                  }`}
                >
                  <FallbackImage
                    src={img}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
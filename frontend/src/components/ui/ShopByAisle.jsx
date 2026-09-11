'use client';

import Image from 'next/image';
import Link from 'next/link';

/* ═══════════════════════════════════════════════════════════════
   PRECISE VECTOR ICONS
   ═══════════════════════════════════════════════════════════════ */

function LeafIcon({ className = 'w-4 h-4', stroke = '#3d7a4e' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M20.5 3.5C20.5 3.5 12 4 8 8C4 12 3.5 20.5 3.5 20.5C3.5 20.5 12 20 16 16C20 12 20.5 3.5 20.5 3.5Z"
        stroke={stroke}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M3.5 20.5C8 16 12 12 16 8"
        stroke={stroke}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function OilIcon({ className = 'w-5 h-5', stroke = '#ef7f3b' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M10 2H14" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M11 2V5H13V2" stroke={stroke} strokeWidth="1.6" />
      <path
        d="M9 5C7.5 7 6.5 9.5 6.5 12C6.5 16.5 9 20 12 20C15 20 17.5 16.5 17.5 12C17.5 9.5 16.5 7 15 5H9Z"
        stroke={stroke}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M9.5 13C9.5 15 10.6 16.5 12 16.5" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function WashIcon({ className = 'w-5 h-5', stroke = '#ef7f3b' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="7" y="3" width="10" height="17" rx="3" stroke={stroke} strokeWidth="1.8" />
      <path d="M10 3V1.5H14V3" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
      <path d="M7 8H17" stroke={stroke} strokeWidth="1.6" />
      <circle cx="12" cy="13.5" r="2" stroke={stroke} strokeWidth="1.5" />
    </svg>
  );
}

function GrainIcon({ className = 'w-5 h-5', stroke = '#ef7f3b' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 21V10M12 10C12 10 9 7.5 9 5C9 3.5 10.3 2.5 12 2.5C13.7 2.5 15 3.5 15 5C15 7.5 12 10 12 10ZM12 14C10.5 12.5 7.5 12.5 7.5 10.5C7.5 9.5 8.5 8.5 9.8 8.5C11.5 8.5 12 11 12 11ZM12 14C13.5 12.5 16.5 12.5 16.5 10.5C16.5 9.5 15.5 8.5 14.2 8.5C12.5 8.5 12 11 12 11Z"
        stroke={stroke}
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* ── Stats Bar Icons ── */

function CheckStatIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="w-[22px] h-[22px]" aria-hidden="true">
      <rect x="3.5" y="3.5" width="7" height="7" rx="2" stroke="#3D7A4E" strokeWidth="1.8" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="2" stroke="#3D7A4E" strokeWidth="1.8" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="2" stroke="#3D7A4E" strokeWidth="1.8" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="2" stroke="#3D7A4E" strokeWidth="1.8" fill="#3D7A4E" fillOpacity="0.18" />
      <path d="M15.5 17L17 18.5L20 15.5" stroke="#3D7A4E" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function QualityStatIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="w-[22px] h-[22px]" aria-hidden="true">
      <path
        d="M12 2.5L19 5.8V11.2C19 16.2 16 19.8 12 21.5C8 19.8 5 16.2 5 11.2V5.8L12 2.5Z"
        stroke="#E8672A"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9 11.5L11.2 13.7L15.5 9.2"
        stroke="#E8672A"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DeliveryStatIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="w-[22px] h-[22px]" aria-hidden="true">
      <line x1="2" y1="8" x2="4.5" y2="8" stroke="#2D70C8" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="1" y1="12" x2="3.5" y2="12" stroke="#2D70C8" strokeWidth="1.6" strokeLinecap="round" />
      <rect x="5.5" y="6" width="10" height="9" rx="1.5" stroke="#2D70C8" strokeWidth="1.8" />
      <path d="M15.5 9H19.2L21.5 12.2V15H15.5V9Z" stroke="#2D70C8" strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="8.5" cy="17.5" r="2" stroke="#2D70C8" strokeWidth="1.8" fill="#FFFFFF" />
      <circle cx="18.5" cy="17.5" r="2" stroke="#2D70C8" strokeWidth="1.8" fill="#FFFFFF" />
      <line x1="10.5" y1="15" x2="16.5" y2="15" stroke="#2D70C8" strokeWidth="1.8" />
    </svg>
  );
}

function HealthStatIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="w-[22px] h-[22px]" aria-hidden="true">
      <path
        d="M12 7.5C12 7.5 11 3.5 14.5 3C14.5 3 15 5.8 12 7.5Z"
        fill="#D94364"
        fillOpacity="0.25"
        stroke="#D94364"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 21C12 21 4.5 15.2 4.5 9.5C4.5 6.7 6.7 4.5 9.5 4.5C10.7 4.5 11.8 5 12.5 5.8C13.2 5 14.3 4.5 15.5 4.5C18.3 4.5 20.5 6.7 20.5 9.5C20.5 15.2 12 21 12 21Z"
        stroke="#D94364"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const CATEGORY_META = [
  { tagline: "Nature's goodness, on your table.", badge: 'Farm Fresh', Icon: LeafIcon },
  { tagline: 'Pure for a healthier you.', Icon: OilIcon },
  { tagline: 'Clean products. Cleaner tomorrows.', Icon: WashIcon },
  { tagline: 'Wholesome staples for every home.', Icon: GrainIcon },
];

const STATS = [
  {
    Icon: CheckStatIcon,
    title: 'Wide Selection',
    desc: 'Everything you need',
    bg: '#eaf4e7',
  },
  {
    Icon: QualityStatIcon,
    title: 'Quality You Can Trust',
    desc: 'Always fresh & safe',
    bg: '#fbe7da',
  },
  {
    Icon: DeliveryStatIcon,
    title: 'Fast Delivery',
    desc: 'To your doorstep',
    bg: '#e2edfb',
  },
  {
    Icon: HealthStatIcon,
    title: 'A Healthier Tomorrow',
    desc: 'For you & your family',
    bg: '#fbe2e6',
  },
];

const FALLBACK_IMGS = [
  'https://images.unsplash.com/photo-1757627550652-30788bfce978?fm=jpg&q=80&w=1200&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1611211301828-be4b317d0707?fm=jpg&q=80&w=900&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1725297952102-ab28892a31ab?fm=jpg&q=80&w=900&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1705475388190-775066fd69a5?fm=jpg&q=80&w=1200&auto=format&fit=crop',
];

const DEFAULT_CATEGORIES = [
  { name: 'Fruits & Vegetables', slug: 'fruits-vegetables' },
  { name: 'Cooking Oils', slug: 'cooking-oils' },
  { name: 'Detergent & Wash', slug: 'detergent-wash' },
  { name: 'Grains, Rice & Pulses', slug: 'grains-rice-pulses' },
];

export default function ShopByAisle({ categories = [] }) {
  const cat0 = categories[0] || DEFAULT_CATEGORIES[0];
  const cat1 = categories[1] || DEFAULT_CATEGORIES[1];
  const cat2 = categories[2] || DEFAULT_CATEGORIES[2];
  const cat3 = categories[3] || DEFAULT_CATEGORIES[3];

  return (
    <section
      className="relative bg-[#fdf3ea] py-[38px] pb-[26px] sm:py-14 sm:pb-11 lg:py-16 lg:pb-[52px] overflow-hidden isolate border-b border-[#e8672a]/[0.12]"
      id="shop-by-aisle"
    >
      <div className="relative max-w-[1320px] mx-auto px-4 sm:px-7 lg:px-9 z-[2]">
        {/* ── Background Organic Blobs (Anchored to Container for Perfect Scaling) ── */}
        <div
          className="absolute z-0 pointer-events-none top-[140px] -left-[120px] w-[320px] h-[320px] [background:radial-gradient(circle_at_35%_35%,#e7f2df,#dcecd4_70%)] [border-radius:48%_52%_40%_60%_/_55%_45%_55%_45%] opacity-85"
          aria-hidden="true"
        />
        <div
          className="absolute z-0 pointer-events-none -top-[20px] -right-[80px] w-[420px] h-[280px] [background:radial-gradient(circle_at_40%_30%,#fbe3d3,#f8d7c0_75%)] [border-radius:45%_55%_60%_40%_/_50%_60%_40%_50%] opacity-75"
          aria-hidden="true"
        />
        <div
          className="absolute z-0 pointer-events-none -bottom-[60px] -right-[80px] w-[260px] h-[260px] [background:radial-gradient(circle_at_40%_40%,#f6cfa8,#f2b784_75%)] rounded-full opacity-45"
          aria-hidden="true"
        />

        {/* ── Container-Scoped Floating Leaves & Accent Curves ── */}
        <img
          src="/images/shop/leaf-orange-lg.svg"
          alt=""
          className="absolute pointer-events-none z-[1] -top-2 sm:-top-3 -left-3 sm:-left-5 w-[38px] h-[50px] sm:w-[52px] sm:h-[68px] -rotate-[35deg]"
          aria-hidden="true"
        />
        <img
          src="/images/shop/leaf-orange-sm.svg"
          alt=""
          className="hidden sm:block absolute pointer-events-none z-[1] top-[45px] left-[18px] w-[24px] h-[30px] rotate-[20deg]"
          aria-hidden="true"
        />
        <img
          src="/images/shop/leaf-green-sm.svg"
          alt=""
          className="hidden lg:block absolute pointer-events-none z-[1] top-[44%] -left-[18px] w-[22px] h-[28px] rotate-[32deg]"
          aria-hidden="true"
        />
        <img
          src="/images/shop/curve-orange.svg"
          alt=""
          className="hidden lg:block absolute pointer-events-none z-[1] top-[42%] -right-[10px] w-[110px] h-[36px]"
          aria-hidden="true"
        />
        <img
          src="/images/shop/leaf-green-sm.svg"
          alt=""
          className="hidden lg:block absolute pointer-events-none z-[1] top-[60%] -right-[16px] w-[24px] h-[30px] -rotate-[22deg]"
          aria-hidden="true"
        />

        {/* Floating Dots */}
        <div
          className="absolute z-0 pointer-events-none rounded-full bg-[#ef7f3b] opacity-80 w-[9px] h-[9px] top-[90px] left-[20px]"
          aria-hidden="true"
        />
        <div
          className="absolute z-0 pointer-events-none rounded-full bg-[#ef7f3b] opacity-80 w-[6px] h-[6px] top-[130px] left-[65px]"
          aria-hidden="true"
        />

        {/* ── Top Row: Header & Beautifully Framed Artistic Cluster ── */}
        <div className="relative z-[2] flex justify-between items-center gap-6 mb-[34px]">
          <div className="max-w-[520px]">
            <div className="inline-flex items-center gap-2.5 text-[#e8672a] font-poppins font-semibold text-[13px] tracking-[2px] uppercase mb-2 after:content-[''] after:w-[30px] after:h-[2px] after:bg-[#e8672a] after:inline-block after:rounded-sm">
              DEPARTMENTS
            </div>
            <h2 className="font-baloo font-extrabold text-[clamp(34px,4vw,52px)] leading-[1.05] text-[#1d2733] mb-2.5">
              Shop by aisle
            </h2>
            <p className="font-poppins text-[#7c8593] text-[15px] leading-[1.55] m-0">
              Everything you need, all in one place.
              <br className="hidden sm:inline" />
              Fresh picks for a happier, healthier you.
            </p>
          </div>

          {/* Right Artistic Area with Organic Framing */}
          <div
            className="hidden min-[860px]:flex relative items-center justify-center py-[18px] pr-8 pl-6 min-w-[340px] min-h-[140px] z-[2]"
            aria-hidden="true"
          >
            {/* Soft Ambient Glow */}
            <div className="absolute inset-0 rounded-[32px] [background:radial-gradient(circle_at_50%_50%,rgba(251,227,211,0.75),transparent_70%)] pointer-events-none z-0" />

            {/* Leaves crowning the handwritten text */}
            <img
              src="/images/shop/leaf-green.svg"
              alt=""
              className="absolute pointer-events-none z-[1] w-[38px] h-[48px] -top-2 left-[60px] rotate-[22deg]"
            />
            <img
              src="/images/shop/leaf-orange-sm.svg"
              alt=""
              className="absolute pointer-events-none z-[1] w-[22px] h-[28px] -top-1 right-[50px] rotate-[45deg]"
            />

            {/* Main Handwritten Statement */}
            <div className="relative z-[2] font-caveat font-bold text-[32px] text-[#1d2733] leading-[1.1] text-center mr-7">
              Good Food<br />
              Brighter<br />
              Days
              <span className="text-[#e8672a] text-[28px] align-[-2px] ml-1 inline-block">♥</span>
            </div>

            {/* Secondary Accent Phrase */}
            <div className="relative z-[2] font-caveat font-semibold text-[20px] text-[#2f8f83] leading-[1.2] text-left -rotate-3 opacity-90 border-l-[1.5px] border-dashed border-[#2f8f83]/35 pl-3.5">
              Small Choices<br />
              Healthier<br />
              Tomorrows
            </div>
          </div>
        </div>

        {/* ── Asymmetric Card Grid ── */}
        <div className="relative z-[3] grid grid-cols-1 min-[581px]:grid-cols-2 lg:grid-cols-[1.45fr_1fr_1fr] lg:grid-rows-[1fr_1fr] gap-3.5 sm:gap-4 lg:gap-5 mb-8">
          {/* Hero Feature Card (Fruits & Vegetables) */}
          <Link
            href={`/category/${cat0.slug}`}
            className="group relative rounded-[18px] sm:rounded-[26px] overflow-hidden text-white flex flex-col justify-end p-[18px_20px] sm:p-[24px_26px] no-underline shadow-[0_4px_16px_rgba(29,39,51,0.07)] transition-[transform,box-shadow] duration-400 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(29,39,51,0.15)] motion-reduce:transition-none col-span-1 min-[581px]:col-span-2 lg:col-span-1 lg:row-span-2 min-h-[260px] sm:min-h-[300px] lg:min-h-[420px]"
          >
            <div className="absolute inset-0 z-0">
              <Image
                src={cat0.image || FALLBACK_IMGS[0]}
                alt={cat0.name}
                fill
                sizes="(max-width: 980px) 100vw, 55vw"
                className="!w-full !h-full !object-cover transition-transform duration-600 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105 motion-reduce:transition-none"
                priority
              />
            </div>
            <div className="absolute inset-0 [background:linear-gradient(180deg,rgba(0,0,0,0)_30%,rgba(0,0,0,0.72)_100%)] z-[1]" />

            <div className="absolute top-5 left-5 z-[2] bg-white text-[#3d7a4e] font-poppins font-semibold text-[12.5px] py-[7px] pr-3.5 pl-2.5 rounded-full inline-flex items-center gap-1.5 shadow-[0_4px_12px_rgba(0,0,0,0.08)]">
              <LeafIcon className="w-3.5 h-3.5" stroke="#3d7a4e" />
              <span>Farm Fresh</span>
            </div>

            <div className="relative z-[2]">
              <h3 className="font-baloo font-bold text-[30px] m-0 mb-[3px] leading-[1.15] text-white">
                {cat0.name}
              </h3>
              <p className="font-poppins m-0 mb-2.5 text-[13px] text-[#f1f1f1] font-normal opacity-90 leading-[1.35]">
                {CATEGORY_META[0].tagline}
              </p>
              <span className="inline-flex items-center gap-1.5 text-white font-poppins font-semibold text-[13.5px] no-underline">
                Shop now{' '}
                <span className="inline-block transition-transform duration-300 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1 motion-reduce:transition-none">
                  →
                </span>
              </span>
            </div>
          </Link>

          {/* Cooking Oils */}
          <Link
            href={`/category/${cat1.slug}`}
            className="group relative rounded-[18px] sm:rounded-[26px] overflow-hidden text-white flex flex-col justify-end p-[18px_20px] sm:p-[24px_26px] no-underline shadow-[0_4px_16px_rgba(29,39,51,0.07)] transition-[transform,box-shadow] duration-400 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(29,39,51,0.15)] motion-reduce:transition-none col-span-1 min-h-[200px]"
          >
            <div className="absolute inset-0 z-0">
              <Image
                src={cat1.image || FALLBACK_IMGS[1]}
                alt={cat1.name}
                fill
                sizes="(max-width: 980px) 50vw, 25vw"
                className="!w-full !h-full !object-cover transition-transform duration-600 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105 motion-reduce:transition-none"
              />
            </div>
            <div className="absolute inset-0 [background:linear-gradient(180deg,rgba(0,0,0,0)_30%,rgba(0,0,0,0.72)_100%)] z-[1]" />

            <div className="absolute top-5 left-5 z-[2] w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-[0_4px_12px_rgba(0,0,0,0.08)] transition-transform duration-300 group-hover:scale-105">
              <OilIcon stroke="#ef7f3b" />
            </div>

            <div className="relative z-[2]">
              <h3 className="font-baloo font-bold text-[24px] m-0 mb-[3px] leading-[1.15] text-white">
                {cat1.name}
              </h3>
              <p className="font-poppins m-0 mb-2.5 text-[13px] text-[#f1f1f1] font-normal opacity-90 leading-[1.35]">
                {CATEGORY_META[1].tagline}
              </p>
              <span className="inline-flex items-center gap-1.5 text-white font-poppins font-semibold text-[13.5px] no-underline">
                Shop now{' '}
                <span className="inline-block transition-transform duration-300 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1 motion-reduce:transition-none">
                  →
                </span>
              </span>
            </div>
          </Link>

          {/* Detergent & Wash */}
          <Link
            href={`/category/${cat2.slug}`}
            className="group relative rounded-[18px] sm:rounded-[26px] overflow-hidden text-white flex flex-col justify-end p-[18px_20px] sm:p-[24px_26px] no-underline shadow-[0_4px_16px_rgba(29,39,51,0.07)] transition-[transform,box-shadow] duration-400 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(29,39,51,0.15)] motion-reduce:transition-none col-span-1 min-h-[200px]"
          >
            <div className="absolute inset-0 z-0">
              <Image
                src={cat2.image || FALLBACK_IMGS[2]}
                alt={cat2.name}
                fill
                sizes="(max-width: 980px) 50vw, 25vw"
                className="!w-full !h-full !object-cover transition-transform duration-600 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105 motion-reduce:transition-none"
              />
            </div>
            <div className="absolute inset-0 [background:linear-gradient(180deg,rgba(0,0,0,0)_30%,rgba(0,0,0,0.72)_100%)] z-[1]" />

            <div className="absolute top-5 left-5 z-[2] w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-[0_4px_12px_rgba(0,0,0,0.08)] transition-transform duration-300 group-hover:scale-105">
              <WashIcon stroke="#ef7f3b" />
            </div>

            <div className="relative z-[2]">
              <h3 className="font-baloo font-bold text-[24px] m-0 mb-[3px] leading-[1.15] text-white">
                {cat2.name}
              </h3>
              <p className="font-poppins m-0 mb-2.5 text-[13px] text-[#f1f1f1] font-normal opacity-90 leading-[1.35]">
                {CATEGORY_META[2].tagline}
              </p>
              <span className="inline-flex items-center gap-1.5 text-white font-poppins font-semibold text-[13.5px] no-underline">
                Shop now{' '}
                <span className="inline-block transition-transform duration-300 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1 motion-reduce:transition-none">
                  →
                </span>
              </span>
            </div>
          </Link>

          {/* Grains, Rice & Pulses */}
          <Link
            href={`/category/${cat3.slug}`}
            className="group relative rounded-[18px] sm:rounded-[26px] overflow-hidden text-white flex flex-col justify-end p-[18px_20px] sm:p-[24px_26px] no-underline shadow-[0_4px_16px_rgba(29,39,51,0.07)] transition-[transform,box-shadow] duration-400 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(29,39,51,0.15)] motion-reduce:transition-none col-span-1 min-[581px]:col-span-2 lg:col-span-2 min-h-[200px]"
          >
            <div className="absolute inset-0 z-0">
              <Image
                src={cat3.image || FALLBACK_IMGS[3]}
                alt={cat3.name}
                fill
                sizes="(max-width: 980px) 100vw, 45vw"
                className="!w-full !h-full !object-cover transition-transform duration-600 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105 motion-reduce:transition-none"
              />
            </div>
            <div className="absolute inset-0 [background:linear-gradient(180deg,rgba(0,0,0,0)_30%,rgba(0,0,0,0.72)_100%)] z-[1]" />

            <div className="absolute top-5 left-5 z-[2] w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-[0_4px_12px_rgba(0,0,0,0.08)] transition-transform duration-300 group-hover:scale-105">
              <GrainIcon stroke="#ef7f3b" />
            </div>

            <div className="relative z-[2]">
              <h3 className="font-baloo font-bold text-[24px] m-0 mb-[3px] leading-[1.15] text-white">
                {cat3.name}
              </h3>
              <p className="font-poppins m-0 mb-2.5 text-[13px] text-[#f1f1f1] font-normal opacity-90 leading-[1.35]">
                {CATEGORY_META[3].tagline}
              </p>
              <span className="inline-flex items-center gap-1.5 text-white font-poppins font-semibold text-[13.5px] no-underline">
                Shop now{' '}
                <span className="inline-block transition-transform duration-300 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1 motion-reduce:transition-none">
                  →
                </span>
              </span>
            </div>
          </Link>
        </div>

        {/* ── Stats Floating Bottom Bar ── */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:flex lg:items-center lg:justify-between bg-white rounded-[16px] sm:rounded-[22px] p-[18px] sm:p-6 lg:py-[22px] lg:px-[34px] shadow-[0_10px_30px_rgba(30,20,10,0.06)] gap-3.5 sm:gap-x-8 sm:gap-y-5 lg:gap-2 border border-[#e8e1d5]/60">
          {STATS.map((stat) => {
            const StatIcon = stat.Icon;
            return (
              <div
                key={stat.title}
                className="flex items-center gap-3.5 relative z-[2] lg:flex-1 lg:min-w-0 [&:not(:first-child)]:lg:border-l [&:not(:first-child)]:lg:border-[#ece5db] [&:not(:first-child)]:lg:pl-6 [&:not(:first-child)]:lg:ml-2"
              >
                <div
                  className="w-11 h-11 rounded-full flex items-center justify-center shrink-0"
                  style={{ background: stat.bg }}
                >
                  <StatIcon />
                </div>
                <div className="relative z-[2]">
                  <h4 className="m-0 mb-0.5 font-poppins font-semibold text-[14.5px] text-[#1d2733] leading-[1.25]">
                    {stat.title}
                  </h4>
                  <p className="m-0 font-poppins text-[12.5px] text-[#7c8593] leading-[1.3]">
                    {stat.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

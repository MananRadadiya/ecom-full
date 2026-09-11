'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

/* ── Precise Thin Vector Icons for Mini Benefit Strip ── */

function FreshPicksIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 21C7 21 3 17 3 12C3 8 6 4 12 3C12 9 16 11 20 11C20 16 16 21 12 21Z"
        stroke="#FFFFFF"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 21C12 17 14 13 18 11"
        stroke="#FFFFFF"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.6"
      />
    </svg>
  );
}

function BetterPricesIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M4 13L13 4H20V11L11 20C10.4 20.6 9.4 20.6 8.8 20L4 15.2C3.4 14.6 3.4 13.6 4 13Z"
        stroke="#FFFFFF"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="16.5" cy="7.5" r="1.8" fill="#FFFFFF" />
    </svg>
  );
}

function FasterDeliveryIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M3 6H14V16H3V6Z"
        stroke="#FFFFFF"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14 9H18L21 12V16H14V9Z"
        stroke="#FFFFFF"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="7" cy="18.5" r="2" stroke="#FFFFFF" strokeWidth="1.5" />
      <circle cx="17.5" cy="18.5" r="2" stroke="#FFFFFF" strokeWidth="1.5" />
    </svg>
  );
}

function BotanicalOrangeIllustration({ className = '' }) {
  return (
    <svg
      viewBox="0 0 145 150"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        {/* Warm Organic Citrus & Leaf Gradients */}
        <linearGradient id="wr_orange_grad" x1="45" y1="64" x2="88" y2="130" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D66B32" />
          <stop offset="60%" stopColor="#BC5824" />
          <stop offset="100%" stopColor="#A24618" />
        </linearGradient>
        <linearGradient id="wr_leaf_grad" x1="20" y1="16" x2="65" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#72A164" />
          <stop offset="50%" stopColor="#557F4A" />
          <stop offset="100%" stopColor="#3F6435" />
        </linearGradient>
        <linearGradient id="wr_subleaf_grad" x1="60" y1="36" x2="88" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7EA96F" />
          <stop offset="100%" stopColor="#537A47" />
        </linearGradient>
      </defs>

      {/* Small Companion Leaf (Branching softly to the right) */}
      <path
        d="M 66 54 C 70 44, 78 38, 88 36 C 90 44, 86 52, 78 58 C 73 61, 69 59, 66 54 Z"
        fill="url(#wr_subleaf_grad)"
      />
      <path
        d="M 68 54 C 74 48, 80 44, 86 38"
        stroke="#35522B"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.4"
      />

      {/* Botanical Stem */}
      <path
        d="M 65 68 C 64 58, 61 50, 55 44"
        stroke="#335028"
        strokeWidth="3.2"
        strokeLinecap="round"
      />

      {/* Main Botanical Leaf (Fully complete, lush, natural curve) */}
      <path
        d="M 55 46 C 46 42, 34 33, 24 20 C 21 16, 22 12, 26 11 C 32 10, 43 16, 50 26 C 57 36, 59 43, 57 47 Z"
        fill="url(#wr_leaf_grad)"
      />
      {/* Gentle Leaf Midrib Vein */}
      <path
        d="M 54 45 C 46 36, 37 28, 26 13"
        stroke="#FFFFFF"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeOpacity="0.35"
      />

      {/* Whole Organic Clementine / Orange Fruit (100% Uncut, Plump & Juicy Curves) */}
      <path
        d="M 32 96 C 31 76, 45 64, 65 64 C 85 64, 99 76, 98 96 C 97 116, 84 128, 65 128 C 45 128, 33 116, 32 96 Z"
        fill="url(#wr_orange_grad)"
      />
      {/* Subtle Soft Fruit Glow */}
      <ellipse cx="58" cy="82" rx="16" ry="8" fill="#FFFFFF" opacity="0.14" />

      {/* Radiant Freshness Sparks (Dancing Sunlight) */}
      <line x1="96" y1="76" x2="110" y2="64" stroke="#EE7E32" strokeWidth="3.6" strokeLinecap="round" />
      <line x1="86" y1="53" x2="97" y2="39" stroke="#EE7E32" strokeWidth="3.6" strokeLinecap="round" />
      <line x1="70" y1="34" x2="76" y2="22" stroke="#EE7E32" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export default function WeeklyResetSection() {
  return (
    <section
      className="relative bg-[#281A10] overflow-hidden isolate border-t border-b border-black/[0.08] flex flex-col min-[981px]:flex-row min-[981px]:items-center min-[981px]:min-h-[440px]"
      id="weekly-reset"
      aria-label="The Weekly Reset campaign"
    >
      {/* ── Top-Left Full-Bleed Organic Wave Accent (Anchored to Section 0,0) ── */}
      <img
        src="/images/shop/wr-top-left-curve.svg"
        alt=""
        className="hidden min-[981px]:block absolute top-0 left-0 w-[clamp(140px,14vw,260px)] h-auto pointer-events-none z-0 opacity-90"
        aria-hidden="true"
      />

      {/* ── Right-Side Full-Bleed High-Quality Artwork ── */}
      <div
        className="relative -order-1 w-full h-[180px] min-[421px]:h-[220px] sm:h-[260px] pointer-events-none z-[1] min-[981px]:order-none min-[981px]:absolute min-[981px]:top-0 min-[981px]:right-0 min-[981px]:bottom-0 min-[981px]:h-auto min-[981px]:w-[48%] min-[1201px]:w-[55%] min-[1201px]:max-w-[880px] min-[1400px]:w-[58%] min-[1400px]:max-w-[960px] flex justify-end"
        aria-hidden="true"
      >
        <img
          src="/images/shop/weekly-reset-hq.png"
          alt=""
          className="w-full h-full object-cover block [object-position:center_30%] min-[981px]:[object-position:right_center] [mask-image:linear-gradient(to_bottom,#000000_70%,transparent_100%)] [-webkit-mask-image:linear-gradient(to_bottom,#000000_70%,transparent_100%)] min-[981px]:[mask-image:linear-gradient(to_right,transparent_0%,rgba(0,0,0,0.5)_40px,#000000_90px,#000000_100%)] min-[981px]:[-webkit-mask-image:linear-gradient(to_right,transparent_0%,rgba(0,0,0,0.5)_40px,#000000_90px,#000000_100%)]"
        />
      </div>

      {/* ── Left Content & Botanical Layer (Anchored to Container) ── */}
      <div className="relative max-w-[1380px] w-full mx-auto z-[3] px-4 py-6 pb-7 min-[421px]:px-6 min-[421px]:py-8 min-[421px]:pb-9 text-center min-[981px]:text-left min-[981px]:py-10 min-[981px]:pr-6 min-[981px]:pl-20 min-[1201px]:py-[50px] min-[1201px]:px-9 min-[1201px]:pl-[135px]">
        {/* ── Bottom-Left Bespoke Botanical Orange Fruit with Leaf & Sparks (100% Complete & Uncut) ── */}
        <BotanicalOrangeIllustration className="hidden min-[981px]:block absolute pointer-events-none z-[2] [filter:drop-shadow(0_6px_18px_rgba(0,0,0,0.28))] transition-transform duration-300 bottom-[10px] left-1 w-20 min-[1025px]:bottom-3.5 min-[1025px]:left-1.5 min-[1025px]:w-[clamp(80px,8vw,120px)] h-auto" />

        <div className="w-full max-w-full mx-auto min-[981px]:max-w-[490px] min-[981px]:mx-0 z-[3]">
          <div className="inline-flex items-center gap-2 font-poppins font-bold uppercase text-[#EE7E32] text-[11px] tracking-[1.6px] mb-2 sm:text-[13px] sm:tracking-[2px] sm:mb-3">
            THE WEEKLY RESET <span className="text-[#EE7E32] opacity-80">—</span>
          </div>

          <h2 className="font-baloo font-extrabold text-[28px] sm:text-[clamp(32px,4vw,56px)] leading-[1.02] text-white tracking-[-0.02em] mb-2.5 sm:mb-3.5">
            Pantry,<br />
            <span className="text-[#EE7E32] inline-block">restocked.</span>
          </h2>

          <p className="font-poppins text-[#D6CCC2] text-[13px] leading-[1.55] mb-[18px] sm:text-[15px] sm:leading-[1.6] sm:mb-6 max-w-full min-[981px]:max-w-[44ch] mx-auto min-[981px]:mx-0">
            Build your week in one order. Staples, fresh produce and household basics, bundled to save you up to{' '}
            <span className="font-bold text-white">25%</span>.
          </p>

          <div className="mb-[22px] sm:mb-[30px]">
            <Link
              href="/offers"
              className="inline-flex items-center gap-2.5 bg-[#FAF6F0] text-[#1D2733] font-poppins font-bold text-[13px] sm:text-[14.5px] py-[11px] px-[22px] sm:py-[13px] sm:px-7 rounded-full no-underline shadow-[0_4px_16px_rgba(0,0,0,0.25)] transition-[transform,background-color,box-shadow,color] duration-300 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] hover:bg-white hover:text-[#EE7E32] hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(0,0,0,0.35)] motion-reduce:transition-none group"
            >
              <span>Shop the reset</span>
              <ArrowRight
                size={16}
                className="transition-transform duration-300 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1 motion-reduce:transition-none"
                strokeWidth={2.2}
              />
            </Link>
          </div>

          {/* ── 3-Part Benefit Strip ── */}
          <div className="flex items-center gap-2.5 min-[421px]:gap-4 pt-4 sm:pt-5 border-t border-white/12 flex-wrap min-[641px]:flex-nowrap justify-center min-[981px]:justify-start">
            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              <div className="w-[22px] h-[22px] sm:w-7 sm:h-7 flex items-center justify-center shrink-0 opacity-95">
                <FreshPicksIcon />
              </div>
              <div className="text-left">
                <h4 className="font-poppins font-semibold text-white m-0 leading-[1.2] text-[12px] sm:text-[13px]">
                  Fresh Picks
                </h4>
                <p className="font-poppins text-[#9E968D] m-0 leading-[1.3] text-[10.5px] sm:text-[11.5px]">
                  Farm to home
                </p>
              </div>
            </div>

            <div className="hidden sm:block w-[1px] h-[30px] bg-white/[0.14] shrink-0" aria-hidden="true" />

            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              <div className="w-[22px] h-[22px] sm:w-7 sm:h-7 flex items-center justify-center shrink-0 opacity-95">
                <BetterPricesIcon />
              </div>
              <div className="text-left">
                <h4 className="font-poppins font-semibold text-white m-0 leading-[1.2] text-[12px] sm:text-[13px]">
                  Better Prices
                </h4>
                <p className="font-poppins text-[#9E968D] m-0 leading-[1.3] text-[10.5px] sm:text-[11.5px]">
                  More savings
                </p>
              </div>
            </div>

            <div className="hidden sm:block w-[1px] h-[30px] bg-white/[0.14] shrink-0" aria-hidden="true" />

            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              <div className="w-[22px] h-[22px] sm:w-7 sm:h-7 flex items-center justify-center shrink-0 opacity-95">
                <FasterDeliveryIcon />
              </div>
              <div className="text-left">
                <h4 className="font-poppins font-semibold text-white m-0 leading-[1.2] text-[12px] sm:text-[13px]">
                  Faster Delivery
                </h4>
                <p className="font-poppins text-[#9E968D] m-0 leading-[1.3] text-[10.5px] sm:text-[11.5px]">
                  Right to your door
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

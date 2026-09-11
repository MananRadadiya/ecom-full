'use client';

import Image from 'next/image';
import Link from 'next/link';

/* ═══════════════════════════════════════════════════════════════
   PREMIUM NOTION-INSPIRED VECTOR ICONS (Matching Reference)
   ═══════════════════════════════════════════════════════════════ */

function BuyAgainIcon({ className = 'w-6 h-6 md:w-7 md:h-7' }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      {/* Clipboard frame */}
      <rect x="7" y="6.5" width="18" height="21.5" rx="3.5" stroke="#1F1E1D" strokeWidth="2.2" fill="#FFFFFF" />
      {/* Top Clip */}
      <path d="M12 6.5V4.5C12 3.95 12.45 3.5 13 3.5H19C19.55 3.5 20 3.95 20 4.5V6.5" stroke="#1F1E1D" strokeWidth="2" strokeLinecap="round" />
      {/* 3 Checkmarks with list lines */}
      <path d="M10.5 12.5L12 14L15.5 10.5" stroke="#EE7E32" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="17.5" y1="12" x2="22" y2="12" stroke="#1F1E1D" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M10.5 17.5L12 19L15.5 15.5" stroke="#EE7E32" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="17.5" y1="17" x2="22" y2="17" stroke="#1F1E1D" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M10.5 22.5L12 24L15.5 20.5" stroke="#EE7E32" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="17.5" y1="22" x2="22" y2="22" stroke="#1F1E1D" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function FreshTodayIcon({ className = 'w-6 h-6 md:w-7 md:h-7' }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      {/* Apple body */}
      <path
        d="M16 10.5C12.5 6.5 6 9 6 15.5C6 23.5 13 28 16 28.5C19 28 26 23.5 26 15.5C26 9 19.5 6.5 16 10.5Z"
        fill="#FFFFFF"
        stroke="#1F1E1D"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Stem */}
      <path d="M16 10.5C16 8 16.8 5.5 18 4.2" stroke="#1F1E1D" strokeWidth="2" strokeLinecap="round" />
      {/* Leaf */}
      <path d="M17.5 6.5C20.5 4.5 23.5 5.5 24 8C21.5 8.5 19 8 17.5 6.5Z" fill="#558C5D" stroke="#1F1E1D" strokeWidth="1.2" />
    </svg>
  );
}

function Under99Icon({ className = 'w-6 h-6 md:w-7 md:h-7' }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <path
        d="M6.5 15L15 6.5H24.5C25.33 6.5 26 7.17 26 8V17.5L17.5 26C16.9 26.6 15.9 26.6 15.3 26L6.5 17.2C5.9 16.6 5.9 15.6 6.5 15Z"
        fill="#FFFFFF"
        stroke="#1F1E1D"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="21.5" cy="11" r="2" fill="#1F1E1D" />
      {/* Rupee symbol */}
      <path d="M12 14H17.5M12 16.5H16.8M14.2 14C16.5 14 17 17 13.8 17.8L17.2 21.5" stroke="#EE7E32" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function WeeklyStaplesIcon({ className = 'w-6 h-6 md:w-7 md:h-7' }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      {/* Bottle 1 */}
      <rect x="6.5" y="11" width="8.5" height="15" rx="2" fill="#FFFFFF" stroke="#1F1E1D" strokeWidth="2" />
      <path d="M8 11V8.5C8 8 8.5 7.5 9 7.5H12.5C13 7.5 13.5 8 13.5 8.5V11" stroke="#1F1E1D" strokeWidth="1.8" />
      <line x1="6.5" y1="18" x2="15" y2="18" stroke="#EE7E32" strokeWidth="1.5" />
      {/* Bottle 2 */}
      <rect x="17" y="13" width="9" height="13" rx="2" fill="#FFFFFF" stroke="#1F1E1D" strokeWidth="2" />
      <path d="M18.8 13V10.5C18.8 10 19.3 9.5 19.8 9.5H23.2C23.7 9.5 24.2 10 24.2 10.5V13" stroke="#1F1E1D" strokeWidth="1.8" />
      <path d="M19.5 19C20.8 18.2 22.2 18.2 23.5 19" stroke="#EE7E32" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function ReadyInMinutesIcon({ className = 'w-6 h-6 md:w-7 md:h-7' }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      {/* Soup Bowl */}
      <path d="M6 16C6 22.6 10.5 27 16 27C21.5 27 26 22.6 26 16H6Z" fill="#FFFFFF" stroke="#1F1E1D" strokeWidth="2.2" strokeLinejoin="round" />
      <line x1="4.5" y1="16" x2="27.5" y2="16" stroke="#1F1E1D" strokeWidth="2.2" strokeLinecap="round" />
      {/* 3 Steam waves */}
      <path d="M11 12.5C10 10 12 7.5 11 5" stroke="#EE7E32" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M16 12.5C15 9.5 17 7 16 4.5" stroke="#EE7E32" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M21 12.5C20 10 22 7.5 21 5" stroke="#EE7E32" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

/* ═══════════════════════════════════════════════════════════════
   DECORATIVE SPARKLES & LEAVES
   ═══════════════════════════════════════════════════════════════ */

function SparkleLines({ className = '' }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <line x1="10" y1="2" x2="10" y2="6" stroke="#EE7E32" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="3" y1="5" x2="6.5" y2="8.5" stroke="#EE7E32" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="17" y1="5" x2="13.5" y2="8.5" stroke="#EE7E32" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function GreenLeafPair({ className = '' }) {
  return (
    <svg viewBox="0 0 30 30" fill="none" className={className} aria-hidden="true">
      <path d="M14 26C14 26 4 20 4 11C4 5 11 2 15 5C19 8 18 18 14 26Z" fill="#558C5D" />
      <path d="M14 24C14 24 22 23 26 18C29 14 28 8 25 8C21 8 18 16 14 24Z" fill="#6EA675" opacity="0.9" />
    </svg>
  );
}

const STEP_DATA = [
  {
    n: '01',
    title: 'Buy again',
    sub: 'Your regular list',
    href: '/orders',
    icon: BuyAgainIcon,
    sparkle: true,
  },
  {
    n: '02',
    title: 'Fresh today',
    sub: 'Picked this morning',
    href: '/shop?sort=-createdAt',
    icon: FreshTodayIcon,
    sparkle: true,
  },
  {
    n: '03',
    title: 'Under ₹99',
    sub: 'Everyday value',
    href: '/shop?maxPrice=99',
    icon: Under99Icon,
    sparkle: false,
  },
  {
    n: '04',
    title: 'Weekly staples',
    sub: 'Never run out',
    href: '/shop?category=staples',
    icon: WeeklyStaplesIcon,
    sparkle: false,
  },
  {
    n: '05',
    title: 'Ready in minutes',
    sub: 'Quick meals',
    href: '/shop?category=ready',
    icon: ReadyInMinutesIcon,
    sparkle: false,
  },
];

export default function QuickEntrySection() {
  return (
    <section
      className="relative bg-[#F8F5EE] border-t border-b border-[#E8E1D5] py-6 pb-[22px] lg:py-[30px] lg:pb-[26px] overflow-hidden z-10"
      id="quick-entry-banner"
      aria-label="Quick shopping options"
    >
      {/* ─── Background Peach Ambient Glows ─── */}
      <div
        className="hidden md:block absolute rounded-full bg-[#FCD8C4] pointer-events-none blur-[36px] z-0 w-[130px] h-[130px] left-[9%] top-[24%] opacity-65"
        aria-hidden="true"
      />
      <div
        className="hidden md:block absolute rounded-full bg-[#FCD8C4] pointer-events-none blur-[36px] z-0 w-[110px] h-[110px] left-[27%] top-[18%] opacity-55"
        aria-hidden="true"
      />
      <div
        className="hidden md:block absolute rounded-full bg-[#FCD8C4] pointer-events-none blur-[36px] z-0 w-[100px] h-[100px] left-[47%] top-[15%] opacity-45"
        aria-hidden="true"
      />
      <div
        className="hidden md:block absolute rounded-full bg-[#FCD8C4] pointer-events-none blur-[36px] z-0 w-[115px] h-[115px] left-[67%] top-[20%] opacity-55"
        aria-hidden="true"
      />
      <div
        className="hidden md:block absolute rounded-full bg-[#FCD8C4] pointer-events-none blur-[36px] z-0 w-[130px] h-[130px] left-[85%] top-[18%] opacity-55"
        aria-hidden="true"
      />
      {/* Mobile Ambient Glow: Smooth center warm glow */}
      <div
        className="md:hidden absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(252,216,196,0.55)_0%,rgba(248,245,238,0)_72%)] pointer-events-none z-0"
        aria-hidden="true"
      />

      {/* ─── Left Grocery Bag Illustration ─── */}
      <div
        className="hidden sm:block absolute bottom-0 left-0 pointer-events-none z-[2] leading-none w-20 min-[901px]:w-[105px] min-[1201px]:w-[130px] max-w-[11vw]"
        aria-hidden="true"
      >
        <Image
          src="/images/shop/left-grocery-illustration.png"
          alt=""
          width={180}
          height={140}
          className="w-full h-auto object-contain align-bottom"
          priority
        />
      </div>

      {/* ─── Right Grocery Bag Illustration ─── */}
      <div
        className="hidden sm:block absolute bottom-0 right-0 pointer-events-none z-[2] leading-none w-[75px] min-[901px]:w-[95px] min-[1201px]:w-[120px] max-w-[10vw]"
        aria-hidden="true"
      >
        <Image
          src="/images/shop/right-grocery-illustration.png"
          alt=""
          width={150}
          height={140}
          className="w-full h-auto object-contain align-bottom"
          priority
        />
      </div>

      {/* ─── Continuous Wavy Dashed Orange Connecting Path ─── */}
      <div className="hidden md:block absolute inset-0 pointer-events-none z-[1]" aria-hidden="true">
        <svg
          className="w-full h-full"
          viewBox="0 0 1568 226"
          preserveAspectRatio="none"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M 120 90 C 160 60, 220 110, 280 80 C 340 50, 390 100, 450 75 C 510 50, 560 105, 620 80 C 680 55, 730 100, 800 78 C 870 56, 920 105, 980 80 C 1040 55, 1090 100, 1150 78 C 1210 56, 1260 105, 1320 80 C 1380 55, 1430 100, 1460 85"
            stroke="#EE7E32"
            strokeWidth="2.5"
            strokeDasharray="8 6"
            strokeLinecap="round"
            fill="none"
            opacity="0.9"
          />
        </svg>
      </div>

      {/* ─── Decorative Leaves & Heart ─── */}
      <div className="hidden md:block absolute inset-0 pointer-events-none z-[3]" aria-hidden="true">
        <GreenLeafPair className="hidden lg:block absolute w-[22px] h-[22px] top-[16%] left-[5.5%] -rotate-[35deg]" />
        <GreenLeafPair className="absolute w-5 h-5 top-[18%] left-[23.5%] rotate-[20deg]" />
        <GreenLeafPair className="absolute w-[22px] h-[22px] top-[14%] left-[55.5%] -rotate-[15deg]" />
        <GreenLeafPair className="absolute w-5 h-5 top-[10%] left-[70%] rotate-[25deg]" />
        <GreenLeafPair className="hidden lg:block absolute w-[22px] h-[22px] top-[15%] right-[5.5%] rotate-[40deg]" />
        {/* Heart */}
        <div className="absolute top-1/2 right-[6.8%] -rotate-[10deg]">
          <svg viewBox="0 0 24 24" fill="#EE7E32" className="w-4 h-4">
            <path d="M12 20.5C12 20.5 3.5 14.5 3.5 8.5C3.5 5 6 3 9 3C10.7 3 12 4 12.5 5C13 4 14.3 3 16 3C19 3 21.5 5 21.5 8.5C21.5 14.5 13 20.5 12 20.5Z" />
          </svg>
        </div>
      </div>

      {/* Mobile Whimsical Corner Leaves */}
      <img
        src="/images/shop/leaf-orange-sm.svg"
        alt=""
        className="md:hidden absolute top-2.5 left-2.5 w-[18px] h-[22px] pointer-events-none opacity-50 -rotate-[25deg] z-[1]"
        aria-hidden="true"
      />
      <img
        src="/images/shop/leaf-green.svg"
        alt=""
        className="md:hidden absolute bottom-2.5 right-2.5 w-[20px] h-[24px] pointer-events-none opacity-50 rotate-[30deg] z-[1]"
        aria-hidden="true"
      />

      {/* ─── Main Interactive Content ─── */}
      <div className="relative max-w-[1240px] mx-auto px-3.5 sm:px-6 lg:px-10 z-[4]">
        <div className="grid grid-cols-2 md:flex md:items-stretch md:justify-between gap-2.5 sm:gap-3.5 md:gap-2">
          {STEP_DATA.map((step, idx) => {
            const IconComp = step.icon;
            const isLast = idx === STEP_DATA.length - 1;

            return (
              <div
                key={step.n}
                className={`block md:flex md:items-center md:flex-1 md:min-w-0 ${
                  isLast ? 'col-span-2 flex justify-center md:col-span-1' : ''
                }`}
              >
                <Link
                  href={step.href}
                  className={`group relative flex flex-col items-center text-center no-underline transition-all duration-250 [transition-timing-function:cubic-bezier(0.2,0,0,1)] hover:-translate-y-0.5 motion-reduce:transition-none bg-white/95 rounded-[18px] sm:rounded-[20px] p-3.5 sm:p-4 border border-[#ECE2D2] shadow-[0_4px_16px_rgba(40,28,18,0.04),0_1px_3px_rgba(40,28,18,0.03)] hover:shadow-[0_8px_22px_rgba(40,28,18,0.08)] hover:border-[#EE7E32]/35 active:scale-[0.98] md:bg-transparent md:rounded-xl md:border-0 md:shadow-none md:p-0 md:py-2 md:px-1.5 md:active:scale-100 ${
                    isLast ? 'w-full max-w-[200px] sm:max-w-[220px] md:max-w-none' : 'w-full'
                  }`}
                >
                  {/* Top Flow: Pill + Card */}
                  <div className="relative flex flex-col md:flex-row items-center justify-center gap-1.5 md:gap-2.5 mb-1.5 sm:mb-2 md:mb-2.5">
                    {/* Number Pill */}
                    <span className="inline-flex items-center justify-center bg-[#FFF6EE] md:bg-white border-[1.5px] border-[#EE7E32] text-[#EE7E32] font-sans font-bold text-[10px] md:text-[11px] leading-none tracking-[0.02em] py-[2px] md:py-[2.5px] px-2 rounded-full shadow-[0_1px_4px_rgba(0,0,0,0.04)] z-[3] shrink-0">
                      {step.n}
                    </span>

                    {/* White Rounded Square Icon Card */}
                    <div className="relative flex items-center justify-center">
                      <div className="w-[46px] h-[46px] sm:w-[50px] sm:h-[50px] md:w-[58px] md:h-[58px] bg-[#FAF7F2] md:bg-white border border-[#EDE4D6] md:border-[#ECE4DA] rounded-[13px] sm:rounded-[14px] md:rounded-[16px] flex items-center justify-center shadow-[inset_0_1px_2px_rgba(255,255,255,0.8),0_2px_8px_rgba(33,30,27,0.05)] transition-[transform,box-shadow,border-color] duration-350 [transition-timing-function:cubic-bezier(0.34,1.56,0.64,1)] group-hover:scale-108 group-hover:-rotate-2 group-hover:shadow-[0_6px_18px_rgba(33,30,27,0.09)] group-hover:border-[#E2D3C4] z-[3] motion-reduce:transition-none">
                        <IconComp className="w-[22px] h-[22px] sm:w-6 sm:h-6 md:w-7 md:h-7" />
                      </div>
                      {/* Orange Sparkles */}
                      {step.sparkle && (
                        <SparkleLines className="absolute -top-[7px] -right-[10px] w-[18px] h-[18px] pointer-events-none z-[4]" />
                      )}
                    </div>
                  </div>

                  {/* Titles */}
                  <div className="flex flex-col items-center gap-0.5">
                    <h3 className="font-sans font-bold text-[13px] sm:text-[13.5px] md:text-[14.5px] text-[#1F1E1D] leading-[1.25] transition-colors duration-200 group-hover:text-[#EE7E32] m-0">
                      {step.title}
                    </h3>
                    <p className="font-sans font-normal text-[10.5px] sm:text-[11px] md:text-[11.5px] text-[#78716A] leading-[1.3] m-0">
                      {step.sub}
                    </p>
                  </div>
                </Link>

                {/* Vertical Hairline Divider between steps */}
                {!isLast && (
                  <div className="hidden md:block w-[1px] h-14 bg-[#E6DDD0] my-auto shrink-0 opacity-80" aria-hidden="true" />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

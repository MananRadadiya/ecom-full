'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import bannerService from '@/services/bannerService';

const FALLBACK_BANNERS = [
  {
    id: 'fb-1',
    title: 'Fresh groceries.\nBetter everyday.',
    subtitle: 'Farm-fresh produce, pantry essentials and more — delivered to your doorstep, with care.',
    image: 'https://images.pexels.com/photos/10202985/pexels-photo-10202985.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    link: '/shop',
  },
  {
    id: 'fb-2',
    title: 'Crisp & Vibrant\nFarm Harvest',
    subtitle: 'Crisp heirloom produce, seasonal fruits, and pantry staples picked every morning.',
    image: 'https://images.pexels.com/photos/9705821/pexels-photo-9705821.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    link: '/shop',
  },
  {
    id: 'fb-3',
    title: 'Good Food,\nMade Easy',
    subtitle: 'Everything you need, thoughtfully selected and delivered to your door with care.',
    image: 'https://images.pexels.com/photos/32542769/pexels-photo-32542769.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    link: '/shop',
  },
];

function normalizeBanner(b, index) {
  if (!b) return null;
  const rawTitle = b.title || 'Fresh groceries.\nBetter everyday.';
  const subtitle = b.subtitle || b.description || 'Farm-fresh produce, pantry essentials and more — delivered to your doorstep, with care.';
  const image = b.image || b.imageUrl || b.bannerUrl || FALLBACK_BANNERS[index % FALLBACK_BANNERS.length].image;
  const link = b.link || b.targetUrl || b.url || '/shop';
  const id = b.id || b._id || `banner-${index}`;
  return { id, title: rawTitle, subtitle, image, link };
}

function formatTitleLines(title) {
  if (!title) return ['Fresh groceries.', 'Better everyday.'];
  const cleaned = title.replace(/<br\s*\/?>/gi, '\n');
  if (cleaned.includes('\n')) {
    return cleaned.split('\n').map((s) => s.trim()).filter(Boolean);
  }
  const words = cleaned.trim().split(/\s+/);
  if (words.length >= 3) {
    const mid = Math.ceil(words.length / 2);
    return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
  }
  return [cleaned];
}

const PARTICLES = Array.from({ length: 10 }, (_, i) => ({
  id: i,
  left: `${(i * 37) % 100}%`,
  top: `${(i * 53 + 7) % 100}%`,
  size: 3 + ((i * 5) % 6),
  delay: `${(i * 1.3) % 8}s`,
  duration: `${10 + (i % 4) * 3}s`,
}));

export default function HeroBanner({ banners: initialBanners = [] }) {
  // Normalize initial banners from server
  const [slides, setSlides] = useState(() => {
    if (Array.isArray(initialBanners) && initialBanners.length > 0) {
      const parsed = initialBanners.map(normalizeBanner).filter(Boolean);
      if (parsed.length > 0) return parsed;
    }
    return FALLBACK_BANNERS;
  });

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  const [isReducedMotion, setIsReducedMotion] = useState(false);
  const heroRef = useRef(null);

  // Sync with incoming prop changes
  useEffect(() => {
    if (Array.isArray(initialBanners) && initialBanners.length > 0) {
      const parsed = initialBanners.map(normalizeBanner).filter(Boolean);
      if (parsed.length > 0) {
        setSlides(parsed);
      }
    }
  }, [initialBanners]);

  // Live client-side fetch so changes made in Admin Panel reflect immediately
  const refreshBanners = useCallback(async () => {
    try {
      const res = await bannerService.getActive('homepage');
      if (res && Array.isArray(res.data) && res.data.length > 0) {
        const live = res.data.map(normalizeBanner).filter(Boolean);
        if (live.length > 0) {
          setSlides(live);
        }
      }
    } catch {
      // Keep existing slides on error
    }
  }, []);

  useEffect(() => {
    refreshBanners();
    const handleFocus = () => refreshBanners();
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [refreshBanners]);

  // Motion preference
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleMotionPreference = () => setIsReducedMotion(mediaQuery.matches);
    handleMotionPreference();
    mediaQuery.addEventListener('change', handleMotionPreference);
    return () => mediaQuery.removeEventListener('change', handleMotionPreference);
  }, []);

  // Viewport intersection observer
  useEffect(() => {
    const hero = heroRef.current;
    if (!hero || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { threshold: 0.15 }
    );
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  // Auto rotation timer (6s per slide)
  useEffect(() => {
    if (!isVisible || isReducedMotion || slides.length < 2) return;
    const timer = window.setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [isReducedMotion, isVisible, slides.length]);

  // Scroll parallax
  useEffect(() => {
    const hero = heroRef.current;
    if (!hero || isReducedMotion) return;

    const handleScroll = () => {
      const rect = hero.getBoundingClientRect();
      const offset = Math.max(-14, Math.min(14, rect.top * -0.02));
      hero.style.setProperty('--hero-parallax', `${offset}px`);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isReducedMotion]);

  const selectSlide = (index) => {
    setCurrentIndex((index + slides.length) % slides.length);
  };

  const nextSlide = () => selectSlide(currentIndex + 1);
  const prevSlide = () => selectSlide(currentIndex - 1);

  // Touch swipe support for mobile
  const touchStartX = useRef(0);
  const touchStartY = useRef(0);
  const touchDeltaX = useRef(0);

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
    touchDeltaX.current = 0;
  };

  const handleTouchMove = (e) => {
    touchDeltaX.current = e.touches[0].clientX - touchStartX.current;
  };

  const handleTouchEnd = () => {
    if (Math.abs(touchDeltaX.current) > 40) {
      if (touchDeltaX.current < 0) {
        nextSlide();
      } else {
        prevSlide();
      }
    }
  };

  const safeIndex = slides.length > 0 ? currentIndex % slides.length : 0;

  return (
    <section
      ref={heroRef}
      className="relative min-h-[calc(100vh-70px)] max-lg:min-h-0 flex max-md:block items-center px-4 sm:px-5 lg:px-[clamp(20px,5vw,64px)] pt-9 sm:pt-10 md:pt-[72px] lg:pt-[88px] pb-10 sm:pb-12 md:pb-[60px] lg:pb-[68px] bg-[#FFFDF9] border-b border-[#e2dcd4]/[0.65] overflow-hidden"
      aria-label="GroceryHub highlights"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Subtle warm background backdrop with paper texture */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden bg-[radial-gradient(ellipse_70%_60%_at_72%_46%,rgba(254,238,226,0.45)_0%,transparent_72%)] bg-[#FFFDF9]" aria-hidden="true">
        <div className="absolute inset-0 opacity-[0.028] pointer-events-none bg-[image:url('data:image/svg+xml,%3Csvg_viewBox=%220_0_200_200%22_xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter_id=%22noiseFilter%22%3E%3CfeTurbulence_type=%22fractalNoise%22_baseFrequency=%220.8%22_numOctaves=%223%22_stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect_width=%22100%25%22_height=%22100%25%22_filter=%22url(%23noiseFilter)%22/%3E%3C/svg%3E')]" />
        <div className="absolute w-[min(54vw,560px)] h-[min(54vw,560px)] top-[6%] right-[6%] rounded-full bg-[radial-gradient(circle,rgba(251,146,60,0.10)_0%,rgba(253,186,116,0.04)_55%,transparent_75%)] blur-[60px] pointer-events-none" />
        {!isReducedMotion && (
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {PARTICLES.map((p) => (
              <span
                key={p.id}
                className="absolute rounded-full bg-[radial-gradient(circle,rgba(234,88,12,0.5)_0%,rgba(251,146,60,0.2)_60%,transparent_80%)] opacity-0 pointer-events-none animate-hero-particle-float"
                style={{
                  left: p.left,
                  top: p.top,
                  width: `${p.size}px`,
                  height: `${p.size}px`,
                  animationDelay: p.delay,
                  animationDuration: p.duration,
                }}
              />
            ))}
          </div>
        )}
      </div>

      <div className="relative z-[2] w-full max-w-[1280px] mx-auto grid max-md:flex max-md:flex-col max-md:items-stretch md:items-center grid-cols-1 md:grid-cols-2 xl:grid-cols-[minmax(360px,0.92fr)_minmax(460px,1.08fr)] gap-6 sm:gap-8 md:gap-8 xl:gap-[clamp(36px,5.5vw,84px)]">
        {/* Left Column: Stable text stack crossfade & subtle doodle interaction */}
        <div className="relative z-[3] pt-2 max-md:pt-0">
          <p className="m-0 mb-4 sm:mb-5 lg:mb-[22px] text-[#c25e2e] text-[11px] font-bold tracking-[0.12em] uppercase inline-flex items-center gap-2">
            <span className="inline-block w-[18px] h-0.5 bg-[#c25e2e] rounded-[2px]" aria-hidden="true" />
            Groceries, done properly
          </p>

          <div className="grid grid-cols-1 items-start min-h-0 md:min-h-[260px]">
            {slides.map((banner, index) => {
              const lines = formatTitleLines(banner.title);
              const isActive = index === safeIndex;
              return (
                <div
                  key={banner.id || index}
                  className={`[grid-area:1/1] transition-[opacity,transform,visibility] duration-600 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] ${
                    isActive
                      ? 'opacity-100 visible translate-y-0 pointer-events-auto z-[2]'
                      : 'opacity-0 invisible translate-y-3 pointer-events-none'
                  }`}
                  aria-hidden={!isActive}
                >
                  <h1 className="max-w-[560px] m-0 font-display text-[clamp(2.2rem,8vw,3.2rem)] md:text-[clamp(2.4rem,4.5vw,3.6rem)] lg:text-[clamp(2.8rem,5.2vw,4.6rem)] font-bold tracking-[-0.045em] leading-[1.02] text-[#1c1917]">
                    {lines.map((line, lIdx) => (
                      <span key={`${line}-${lIdx}`} className="block">{line}</span>
                    ))}
                  </h1>
                  <p className="max-w-[440px] mt-4 sm:mt-5 lg:mt-[22px] mb-6 sm:mb-7 lg:mb-[28px] text-[#57534e] text-[15px] lg:text-[clamp(15px,1.25vw,17px)] leading-[1.55] font-normal">
                    {banner.subtitle}
                  </p>
                  <div className="flex flex-wrap items-center gap-4 sm:gap-5">
                    <Link
                      className="group/cta h-12 inline-flex items-center justify-center gap-2.5 px-7 text-[#FAF7F2] bg-[#1c1917] text-sm font-semibold rounded-full no-underline shadow-[0_4px_14px_rgba(28,25,23,0.12)] transition-all duration-250 hover:bg-accent hover:text-white hover:-translate-y-0.5 hover:shadow-[0_8px_22px_oklch(0.585_0.146_42/0.25)] active:translate-y-0 active:scale-[0.98]"
                      href={banner.link || '/shop'}
                      prefetch={false}
                      tabIndex={isActive ? 0 : -1}
                    >
                      <span>{banner.buttonText || 'Start shopping'}</span>
                      <ArrowRight size={17} strokeWidth={2} className="transition-transform duration-250 group-hover/cta:translate-x-1" aria-hidden="true" />
                    </Link>
                    <span className="text-[12.5px] sm:text-[13px] text-muted font-medium shrink-0">
                      Over 10,000 products
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Indicators with subtle editorial 01 ━━━ 02 03 */}
          <div className="flex items-center gap-3.5 mt-6 sm:mt-8 lg:mt-9" role="tablist" aria-label="Hero slides">
            {slides.map((banner, index) => (
              <button
                key={`ind-${banner.id || index}`}
                className={`group/ind inline-flex items-center gap-2 py-1.5 border-0 bg-transparent cursor-pointer font-display text-xs font-semibold tracking-[0.04em] transition-colors duration-200 outline-none ${
                  index === safeIndex ? 'text-[#1c1917]' : 'text-[#a8a29e] hover:text-[#1c1917] focus-visible:text-[#1c1917]'
                }`}
                type="button"
                role="tab"
                aria-selected={index === safeIndex}
                aria-label={`Show slide ${index + 1}: ${banner.title.replace('\n', ' ')}`}
                tabIndex={index === safeIndex ? 0 : -1}
                onClick={() => selectSlide(index)}
                suppressHydrationWarning
                onKeyDown={(event) => {
                  if (event.key === 'ArrowRight') {
                    event.preventDefault();
                    selectSlide((index + 1) % slides.length);
                  }
                  if (event.key === 'ArrowLeft') {
                    event.preventDefault();
                    selectSlide((index - 1 + slides.length) % slides.length);
                  }
                }}
              >
                <span className="inline-block [font-variant-numeric:tabular-nums]">{String(index + 1).padStart(2, '0')}</span>
                <span className={`relative h-[2.5px] bg-[#e5dfd7] rounded-[3px] overflow-hidden transition-[width] duration-350 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] ${
                  index === safeIndex ? 'w-12' : 'w-0'
                }`}>
                  <span className={`block w-full h-full bg-[#1c1917] rounded-[3px] -translate-x-full ${
                    index === safeIndex ? 'animate-hero-progress' : ''
                  }`} />
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Right Column: Organic orange wash + dynamic image carousel + editorial doodles */}
        <div className="group/visual relative w-full min-w-0 z-[2] max-md:mt-5">
          {/* Large soft organic orange background wash behind hero image */}
          <div className="absolute -top-[35px] -left-[35px] -right-[30px] -bottom-[35px] md:-top-[85px] md:-left-[85px] md:-right-[75px] md:-bottom-[60px] z-[1] pointer-events-none drop-shadow-[0_16px_44px_rgba(249,115,22,0.08)] transition-transform duration-400" aria-hidden="true">
            <svg
              className="w-full h-full block"
              viewBox="0 0 900 680"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="heroOrganicPeach" x1="14%" y1="8%" x2="86%" y2="92%">
                  <stop offset="0%" stopColor="#FFF2EA" stopOpacity="0.96" />
                  <stop offset="35%" stopColor="#FEE6D6" stopOpacity="0.86" />
                  <stop offset="70%" stopColor="#FED7AA" stopOpacity="0.68" />
                  <stop offset="100%" stopColor="#FDBA74" stopOpacity="0.36" />
                </linearGradient>
              </defs>
              <path
                d="M 380 20
                   C 500 5, 620 15, 710 65
                   C 800 120, 890 180, 895 290
                   C 900 410, 820 500, 720 560
                   C 610 625, 470 610, 340 575
                   C 210 540, 90 535, 35 435
                   C -15 330, 20 220, 90 140
                   C 170 50, 250 35, 380 20 Z"
                fill="url(#heroOrganicPeach)"
              />
            </svg>
          </div>

          {/* Peeker boy resting hands directly on top edge of hero image frame */}
          <div className="absolute top-0 left-[63%] -translate-x-1/2 -translate-y-[91.8%] [transform-origin:50%_91.8%] z-[3] pointer-events-none select-none leading-none w-[95px] min-[361px]:w-[110px] sm:w-[135px] md:w-[165px] lg:w-[190px]" aria-hidden="true">
            <img
              src="/images/hero/hero-peeker-boy.png"
              alt=""
              width={190}
              height={93}
              className="block w-full h-auto object-contain drop-shadow-[0_4px_10px_rgba(35,30,25,0.04)] [transform-origin:50%_91.8%] animate-hero-peeker-sway will-change-transform group-hover/visual:rotate-[-1.5deg] group-hover/visual:scale-102 transition-transform duration-350"
            />
          </div>

          {/* Dynamic Banner Image Frame */}
          <div className="relative z-[2] w-full h-[56vw] min-h-[210px] max-h-[290px] sm:min-h-[250px] sm:max-h-[380px] md:h-[44vh] md:min-h-[330px] md:max-h-none lg:h-[min(53vh,490px)] lg:min-h-[390px] overflow-hidden rounded-[14px] sm:rounded-[16px] md:rounded-[20px] border-[1.5px] border-[#2c221a]/[0.09] bg-[#FAF7F2] shadow-[0_4px_14px_rgba(44,34,26,0.04),0_18px_44px_-12px_rgba(60,42,24,0.11),0_30px_65px_-20px_rgba(60,42,24,0.07)] after:content-[''] after:absolute after:inset-0 after:bg-gradient-to-br after:from-[#1e1712]/[0.04] after:to-transparent after:pointer-events-none after:z-[2]">
            {slides.map((banner, index) => (
              <img
                key={`img-${banner.id || index}`}
                className={`absolute inset-0 w-full h-full block object-cover will-change-[opacity,transform] transition-[opacity,transform,visibility] duration-850 [transition-timing-function:cubic-bezier(0.4,0,0.2,1)] ${
                  index === safeIndex
                    ? 'opacity-100 visible pointer-events-auto z-[1]'
                    : 'opacity-0 invisible pointer-events-none'
                }`}
                style={{
                  transform: `translateY(var(--hero-parallax, 0px)) scale(${index === safeIndex ? 1.04 : 1.02})`,
                }}
                src={banner.image}
                alt={banner.title.replace('\n', ' ')}
                loading={index === 0 ? 'eager' : 'lazy'}
              />
            ))}
            <div className="absolute -inset-6 bg-[radial-gradient(circle_at_65%_55%,rgba(251,146,60,0.18)_0%,rgba(253,186,116,0.08)_50%,transparent_75%)] blur-[30px] -z-[1] pointer-events-none" aria-hidden="true" />
          </div>

          {/* Cart boy pushing grocery cart on the lower right */}
          <div className="absolute right-[-8px] min-[361px]:right-[-10px] sm:right-[-16px] md:right-[-36px] xl:right-[-45px] 2xl:right-[-82px] bottom-[-15px] min-[361px]:bottom-[-18px] sm:bottom-[-24px] md:bottom-[-36px] lg:bottom-[-46px] w-[110px] min-[361px]:w-[125px] sm:w-[155px] md:w-[185px] xl:w-[195px] 2xl:w-[235px] z-[3] pointer-events-none select-none leading-none animate-hero-cart-float" aria-hidden="true">
            <img
              src="/images/hero/hero-cart-boy.png"
              alt=""
              width={240}
              height={172}
              className="block w-full h-auto object-contain drop-shadow-[0_4px_10px_rgba(35,30,25,0.04)]"
            />
          </div>
        </div>

        {/* Transition Doodle: Girl carrying tote + "Good Food Brighter Days" loop */}
        <div className="absolute bottom-[-15px] min-[361px]:bottom-[-18px] sm:bottom-[-24px] md:bottom-[-34px] lg:bottom-[-40px] left-[-6px] min-[361px]:left-[-8px] sm:left-[-12px] md:left-[calc(50%-90px)] xl:left-[30%] 2xl:left-[31%] w-[135px] min-[361px]:w-[155px] sm:w-[200px] md:w-[255px] xl:w-[295px] 2xl:w-[clamp(280px,27vw,365px)] z-[4] md:z-[3] pointer-events-none select-none leading-none animate-hero-girl-float" aria-hidden="true">
          <img
            src="/images/hero/hero-girl-composite.png"
            alt=""
            width={350}
            height={226}
            className="block w-full h-auto object-contain drop-shadow-[0_4px_10px_rgba(35,30,25,0.04)]"
          />
        </div>
      </div>
    </section>
  );
}

export { HeroBanner };

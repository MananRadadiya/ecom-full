'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Clock } from 'lucide-react';

export default function HeroBanner({ banners = [] }) {
  const [currentIndex, setCurrentIndex] = useState(0);

  const [isVisible, setIsVisible] = useState(true);
  const sectionRef = useRef(null);

  useEffect(() => {
    if (!sectionRef.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { threshold: 0 }
    );
    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (banners.length <= 1 || !isVisible) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % banners.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [banners.length, isVisible]);

  if (!banners || banners.length === 0) {

    return (
      <section className="border-b border-line">
        <div className="container">
          <div className="grid lg:grid-cols-[1fr_1.15fr] min-h-0 lg:min-h-[520px]">
            <div className="flex flex-col justify-center gap-5 sm:gap-6 py-10 sm:py-12 lg:py-16 lg:pr-16 order-2 lg:order-1">
              <span className="eyebrow">Groceries, done properly</span>
              <h1 className="text-[clamp(2rem,8vw,4.2rem)] leading-[1.05] font-medium">Fresh,<br />without the wait.</h1>
              <p className="text-[0.9375rem] md:text-base text-ink-2 max-w-[42ch] leading-relaxed">Real produce, everyday staples, and the brands you trust. Picked this morning, at your door by evening.</p>
              <div className="flex flex-wrap items-center gap-4 md:gap-6 mt-1">
                <Link href="/shop" prefetch={false} className="btn btn-primary group">Start shopping <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" strokeWidth={1.5} /></Link>
                <span className="text-meta text-muted shrink-0">Over 10,000 products</span>
              </div>
            </div>
            <div className="relative overflow-hidden bg-surface-2 order-1 lg:order-2 aspect-[16/9] sm:aspect-[16/10] lg:aspect-auto">
              <Image src="https://images.unsplash.com/photo-1610348725531-843dff563e2c?auto=format&fit=crop&w=1200&q=80" alt="A cotton bag of fresh produce on a kitchen counter" fill priority className="object-cover" sizes="(max-width:1024px) 100vw, 55vw" />
              <div className="absolute left-3 bottom-3 sm:left-6 sm:bottom-6 bg-paper px-3 py-2 sm:px-4 sm:py-2.5 rounded-sm flex items-center gap-2.5 shadow-delivery">
                <Clock size={15} className="text-accent shrink-0" strokeWidth={1.5} />
                <div className="text-xs sm:text-[13px]"><b className="font-semibold">Delivered in 2 hours</b> <span className="text-muted">across the city</span></div>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const currentBanner = banners[currentIndex];

  return (
    <section className="border-b border-line" ref={sectionRef}>
      <div className="container">
        <div className="grid lg:grid-cols-[1fr_1.15fr] min-h-0 lg:min-h-[520px] m-8 ">
          <div className="flex flex-col justify-center gap-5 sm:gap-6 py-10 sm:py-12 lg:py-16 lg:pr-16 order-2 lg:order-1">
            <span className="eyebrow">Groceries, done properly</span>
            <h1 className="text-[clamp(2rem,8vw,4.2rem)] leading-[1.05] whitespace-pre-line font-medium">{currentBanner.title.replace('<br />', '\n').replace('<br>', '\n')}</h1>
            <p className="text-[0.9375rem] md:text-base text-ink-2 max-w-[42ch] leading-relaxed">{currentBanner.subtitle}</p>
            <div className="flex flex-wrap items-center gap-4 md:gap-6 mt-1">
              <Link href={currentBanner.link || '/shop'} prefetch={false} className="btn btn-primary group">
                Start shopping <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" strokeWidth={1.5} />
              </Link>
              <span className="text-meta text-muted shrink-0">Over 10,000 products</span>
            </div>

            {/* Carousel indicators — design system colors */}
            {banners.length > 1 && (
              <div className="flex items-center gap-2 mt-4" role="tablist" aria-label="Banner slides">
                {banners.map((_, i) => (
                  <button
                    suppressHydrationWarning
                    key={i}
                    role="tab"
                    aria-selected={i === currentIndex}
                    onClick={() => setCurrentIndex(i)}
                    className={`rounded-full transition-all duration-300 touch-target ${i === currentIndex
                        ? 'w-8 h-2 bg-ink'
                        : 'w-2 h-2 bg-line-strong hover:bg-muted'
                      }`}
                    aria-label={`Go to slide ${i + 1}`}
                    style={{ minWidth: i === currentIndex ? '32px' : '8px', minHeight: '8px' }}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="relative overflow-hidden bg-surface-2 order-1 lg:order-2 aspect-[16/9] sm:aspect-[16/10] lg:aspect-auto  group">
            <Image
              src={currentBanner.image}
              alt={currentBanner.title}
              fill
              priority
              className="object-cover transition-opacity duration-700 banner-image hover:blur-sm"
              sizes="(max-width:1024px) 100vw, 55vw"
            />
            <div className="absolute left-3 bottom-3 sm:left-6 sm:bottom-6 bg-paper px-3 py-2 sm:px-4 sm:py-2.5 rounded-sm items-center gap-2.5 hidden group-hover:flex shadow-delivery">
              <Clock size={15} className="text-accent shrink-0" strokeWidth={1.5} />
              <div className="text-xs sm:text-[13px]"><b className="font-semibold">Delivered in 2 hours</b> <span className="text-muted">across the city</span></div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

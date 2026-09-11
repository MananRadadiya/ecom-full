'use client';

import { useState } from 'react';
import { ArrowRight } from 'lucide-react';

export default function Newsletter() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    // In production, this would call an API
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 4000);
    setEmail('');
  };

  return (
    <section className="bg-newsletter text-paper relative overflow-hidden group">
      <div className="container py-16 sm:py-20 lg:py-24 relative">
        <div className="max-w-2xl mx-auto text-center">
          <span className="inline-block text-[10px] font-semibold uppercase tracking-[0.16em] mb-4" style={{ color: 'oklch(0.70 0.08 45)' }}>
            Stay in the loop
          </span>
          <h2 className="font-display text-[clamp(1.6rem,3vw,2.4rem)] tracking-tight mb-3">
            Fresh deals, weekly recipes<br className="hidden sm:block" /> & seasonal picks.
          </h2>
          <p className="text-sm sm:text-[0.9375rem] leading-relaxed max-w-[42ch] mx-auto mb-8" style={{ color: 'oklch(0.62 0.010 55)' }}>
            Join 12,000+ home cooks who get our curated newsletter every week. No spam, just good food finds.
          </p>

          <form onSubmit={handleSubmit} className="flex flex-row gap-2 sm:gap-3 w-full max-w-md mx-auto" suppressHydrationWarning>
            <input
              suppressHydrationWarning
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              className="bg-[oklch(0.30_0.018_42)] border border-[oklch(0.40_0.015_45)] text-paper rounded-[10px] px-4 h-12 text-sm font-sans outline-none transition-colors duration-200 w-full placeholder:text-[oklch(0.55_0.012_50)] focus:border-[oklch(0.60_0.10_42)] flex-1 min-w-0"
              pattern="[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$"
              title="Please enter a valid email address"
              required
            />
            <button
              suppressHydrationWarning
              type="submit"
              className="bg-paper text-newsletter h-12 px-4 sm:px-7 rounded-[10px] text-sm font-semibold font-sans tracking-[-0.01em] transition-all duration-150 whitespace-nowrap cursor-pointer border-0 shrink-0 hover:bg-[oklch(0.95_0.008_60)] hover:-translate-y-px active:scale-[0.98]"
              disabled={submitted}
            >
              {submitted ? (
                'Subscribed ✓'
              ) : (
                <span className="flex items-center justify-center gap-2">
                  Subscribe <ArrowRight size={15} strokeWidth={1.5} />
                </span>
              )}
            </button>
          </form>

          <p className="text-[11px] mt-4" style={{ color: 'oklch(0.45 0.008 50)' }}>
            Unsubscribe anytime. We respect your inbox.
          </p>
        </div>

        {/* Left: Notion-style happy grocery shopper */}
        <div className="hidden min-[961px]:block absolute bottom-0 left-4 min-[1201px]:left-[max(20px,calc(50%-530px))] w-[110px] min-[1201px]:w-[135px] pointer-events-none select-none z-[2] transition-transform duration-400 ease-[cubic-bezier(0.34,1.56,0.64,1)]" aria-hidden="true">
          <img
            src="/images/notion-peekers/newsletter-shopper-white.png"
            alt=""
            width={135}
            height={225}
            loading="lazy"
            className="block w-full h-auto opacity-95 group-hover:opacity-100 drop-shadow-[0_4px_18px_rgba(0,0,0,0.45)] transition-all duration-300 animate-newsletter-char-walk motion-reduce:animate-none"
          />
        </div>

        {/* Right: Notion-style cozy recipe reader */}
        <div className="hidden min-[961px]:block absolute bottom-0 right-4 min-[1201px]:right-[max(20px,calc(50%-520px))] w-[115px] min-[1201px]:w-[140px] pointer-events-none select-none z-[2] transition-transform duration-400 ease-[cubic-bezier(0.34,1.56,0.64,1)]" aria-hidden="true">
          <img
            src="/images/notion-peekers/newsletter-reader-white.png"
            alt=""
            width={140}
            height={224}
            loading="lazy"
            className="block w-full h-auto opacity-95 group-hover:opacity-100 drop-shadow-[0_4px_18px_rgba(0,0,0,0.45)] transition-all duration-300 animate-newsletter-char-bob motion-reduce:animate-none"
          />
        </div>
      </div>
    </section>
  );
}

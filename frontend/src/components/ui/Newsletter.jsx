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
    <section className="bg-newsletter text-paper">
      <div className="container py-16 sm:py-20 lg:py-24">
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

          <form onSubmit={handleSubmit} className="flex flex-row gap-2 sm:gap-3 w-full max-w-md mx-auto">
            <input
              suppressHydrationWarning
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              className="newsletter-input flex-1 min-w-0"
              pattern="[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$"
              title="Please enter a valid email address"
              required
            />
            <button suppressHydrationWarning type="submit" className="newsletter-btn shrink-0 px-4 sm:px-7" disabled={submitted}>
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
      </div>
    </section>
  );
}

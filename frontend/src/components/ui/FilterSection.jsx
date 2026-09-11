'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

/**
 * FilterSection — Animated accordion group for sidebar filters
 * Uses CSS grid transition instead of <details> for smooth open/close
 */
export default function FilterSection({ title, defaultOpen = false, children }) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="border-b border-[var(--section-rule)] last:border-b-0">
      <button
        suppressHydrationWarning
        type="button"
        className="flex items-center justify-between w-full py-3.5 bg-transparent border-none cursor-pointer [-webkit-tap-highlight-color:transparent] text-left"
        onClick={() => setIsOpen(v => !v)}
        aria-expanded={isOpen}
      >
        <h3 className="text-[15px] font-[650] text-ink tracking-[-0.02em] leading-[1.4] m-0">{title}</h3>
        <ChevronDown
          size={14}
          strokeWidth={2}
          className={`text-muted shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>
      <div className={`grid transition-[grid-template-rows] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
        <div className="overflow-hidden min-h-0 [&>div]:pb-3.5">
          <div>{children}</div>
        </div>
      </div>
    </div>
  );
}

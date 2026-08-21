'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { X, SlidersHorizontal } from 'lucide-react';

export default function MobileFilterDrawer({ children }) {
  const [isOpen, setIsOpen] = useState(false);
  const searchParams = useSearchParams();

  useEffect(() => {
    setIsOpen(false);
  }, [searchParams]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  return (
    <div className="contents">
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="btn btn-ghost h-10 px-3 lg:hidden flex items-center gap-2 rounded-sm text-sm touch-target"
      >
        <SlidersHorizontal className="w-4 h-4" strokeWidth={1.5} />
        Filters
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-[100] flex lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          {/* Backdrop */}
          <div
            className="absolute inset-0 transition-opacity duration-300 backdrop-dark"
            onClick={() => setIsOpen(false)}
            onTouchEnd={(e) => { e.preventDefault(); setIsOpen(false); }}
          />
          {/* Drawer */}
          <div className="relative w-full max-w-sm bg-paper h-full flex flex-col ml-auto animate-slide-in overscroll-contain">
            <div className="flex items-center justify-between px-5 py-4 border-b border-line sticky top-0 bg-paper z-10">
              <h2 className="text-base font-semibold">Filters</h2>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="w-10 h-10 grid place-items-center -mr-2 text-muted hover:text-ink transition-colors touch-target"
                aria-label="Close filters"
              >
                <X className="w-5 h-5" strokeWidth={1.5} />
              </button>
            </div>
            <div className="px-5 py-6 flex-1 overflow-y-auto">
              {children}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

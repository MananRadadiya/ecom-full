'use client';

import Link from 'next/link';
import { ChevronLeft, ChevronRight, MoreHorizontal } from 'lucide-react';

export default function Pagination({ currentPage, totalPages, searchParams }) {
  if (totalPages <= 1) return null;

  const createURL = (pageNumber) => {
    const params = new URLSearchParams(searchParams);
    if (pageNumber != null) {
      params.set('page', pageNumber.toString());
    }
    return `/shop?${params.toString()}`;
  };

  const getPageNumbers = () => {
    const pages = [];

    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 4) {
        pages.push(1, 2, 3, 4, 5, '...', totalPages);
      } else if (currentPage >= totalPages - 3) {
        pages.push(1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages);
      }
    }
    return pages;
  };

  const pages = getPageNumbers();

  return (
    <div className="flex items-center gap-1 sm:gap-2 mt-16 justify-center flex-wrap" role="navigation" aria-label="Pagination">
      {/* Prev Button */}
      <Link
        href={currentPage > 1 ? createURL(currentPage - 1) : '#'}
        className={`w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-sm transition-colors ${currentPage === 1
            ? 'text-muted pointer-events-none'
            : 'text-ink-2 hover:bg-surface-2 hover:text-ink'
          }`}
        style={{ boxShadow: currentPage === 1 ? undefined : '0 0 0 1px var(--line)' }}
        aria-disabled={currentPage === 1}
        aria-label="Previous page"
      >
        <ChevronLeft size={18} />
      </Link>

      {/* Page Numbers */}
      {pages.map((page, i) => {
        if (page === '...') {
          return (
            <span key={`ellipsis-${i}`} className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center text-muted">
              <MoreHorizontal size={16} />
            </span>
          );
        }

        const active = currentPage === page;

        return (
          <Link
            key={`page-${page}-${i}`}
            href={createURL(page)}
            aria-current={active ? 'page' : undefined}
            className={`w-9 h-9 sm:w-10 sm:h-10 grid place-items-center rounded-sm text-sm font-semibold tnum transition-colors touch-target ${active
                ? 'bg-ink text-paper'
                : 'text-ink-2 hover:bg-surface-2 hover:text-ink'
              }`}
            style={{ boxShadow: active ? undefined : '0 0 0 1px var(--line)' }}
          >
            {page}
          </Link>
        );
      })}

      {/* Next Button */}
      <Link
        href={currentPage < totalPages ? createURL(currentPage + 1) : '#'}
        className={`w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-sm transition-colors ${currentPage === totalPages
            ? 'text-muted pointer-events-none'
            : 'text-ink-2 hover:bg-surface-2 hover:text-ink'
          }`}
        style={{ boxShadow: currentPage === totalPages ? undefined : '0 0 0 1px var(--line)' }}
        aria-disabled={currentPage === totalPages}
        aria-label="Next page"
      >
        <ChevronRight size={18} />
      </Link>
    </div>
  );
}

'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

function CategoryNode({ cat, activeCat, level = 0 }) {
  const isActive = activeCat === cat.slug;
  const hasChildren = cat.children && cat.children.length > 0;

  const isDescendantActive = (node) => {
    if (node.slug === activeCat) return true;
    return node.children?.some(isDescendantActive) || false;
  };

  const [expanded, setExpanded] = useState(isActive || isDescendantActive(cat));

  const href = cat.slug === 'all' ? '/shop' : `/shop?category=${cat.slug}`;

  const linkActiveClasses = "bg-[oklch(0.950_0.016_45/0.6)] text-accent font-[650] before:content-[''] before:absolute before:left-0 before:top-1/2 before:-translate-y-1/2 before:w-[3px] before:h-[18px] before:bg-accent before:rounded hover:bg-[oklch(0.950_0.016_45/0.8)]";
  const linkInactiveClasses = "text-ink-2 font-medium hover:bg-surface-2 hover:text-ink hover:translate-x-0.5";

  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-1">
        <Link
          href={href}
          className={`flex items-center gap-2.5 py-2 px-3 rounded-[10px] no-underline text-[13.5px] relative cursor-pointer [-webkit-tap-highlight-color:transparent] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] flex-1 min-w-0 ${isActive ? linkActiveClasses : linkInactiveClasses}`}
        >
          <span className="flex-1 min-w-0 truncate">{cat.name}</span>
          {cat.productCount != null && (
            <span className={`text-[11px] font-semibold py-0.5 px-1.75 rounded-md shrink-0 leading-[1.4] ${isActive ? 'text-accent bg-[oklch(0.920_0.020_42)]' : 'text-muted bg-surface-2'}`}>
              {cat.productCount}
            </span>
          )}
        </Link>

        {hasChildren && (
          <button
            suppressHydrationWarning
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setExpanded(!expanded);
            }}
            className="w-7 h-7 flex items-center justify-center border-none bg-transparent text-muted cursor-pointer rounded-lg shrink-0 [-webkit-tap-highlight-color:transparent] transition-all duration-200 ease-out hover:bg-surface-3 hover:text-ink"
            aria-label={expanded ? `Collapse ${cat.name}` : `Expand ${cat.name}`}
            aria-expanded={expanded}
          >
            <ChevronRight
              size={14}
              strokeWidth={2}
              className={`transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${expanded ? 'rotate-90' : ''}`}
            />
          </button>
        )}
      </div>

      {/* Animated children container */}
      {hasChildren && (
        <div className={`grid transition-[grid-template-rows] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] ${expanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
          <div className="overflow-hidden min-h-0">
            <div className="ml-4 pl-3.5 border-l-[1.5px] border-[var(--line)] flex flex-col gap-px">
              {cat.children.map(child => (
                <CategoryNode
                  key={child.id}
                  cat={child}
                  activeCat={activeCat}
                  level={level + 1}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CategoryTree({ categories, activeCat }) {
  return (
    <nav aria-label="Product categories" className="flex flex-col gap-px">
      {categories.map((cat) => (
        <CategoryNode key={cat.id} cat={cat} activeCat={activeCat} />
      ))}
    </nav>
  );
}

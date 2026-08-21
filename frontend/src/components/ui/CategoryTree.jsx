'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronDown, ChevronRight } from 'lucide-react';

function CategoryNode({ cat, activeCat, level = 0 }) {
  const isActive = activeCat === cat.slug;
  const hasChildren = cat.children && cat.children.length > 0;

  const isDescendantActive = (node) => {
    if (node.slug === activeCat) return true;
    return node.children?.some(isDescendantActive) || false;
  };

  const [expanded, setExpanded] = useState(isDescendantActive(cat));

  return (
    <div className="flex flex-col">
      <div
        className="flex items-center justify-between group"
        style={{ paddingLeft: `${level * 16}px` }}
      >
        <Link
          href={cat.slug === 'all' ? '/shop' : `/shop?category=${cat.slug}`}
          className={`flex-1 text-sm py-3 transition-colors touch-target min-h-[44px] flex items-center ${isActive
              ? 'text-ink font-semibold'
              : 'text-ink-2 hover:text-ink'
            }`}
        >
          {isActive && (
            <span
              className="w-1 h-4 rounded-full mr-2.5 shrink-0 bg-accent"
            />
          )}
          {cat.name}
        </Link>
        {hasChildren && (
          <button
            suppressHydrationWarning
            onClick={(e) => {
              e.preventDefault();
              setExpanded(!expanded);
            }}
            className="w-10 h-10 flex items-center justify-center text-muted hover:text-ink transition-colors rounded-sm hover:bg-surface-2 -mr-2 touch-target"
            aria-label={expanded ? `Collapse ${cat.name}` : `Expand ${cat.name}`}
            aria-expanded={expanded}
          >
            <ChevronDown
              size={14}
              strokeWidth={1.5}
              className="transition-transform duration-200"
              style={{ transform: expanded ? 'rotate(0deg)' : 'rotate(-90deg)' }}
            />
          </button>
        )}
      </div>
      {hasChildren && expanded && (
        <div className="flex flex-col">
          {cat.children.map(child => (
            <CategoryNode key={child.id} cat={child} activeCat={activeCat} level={level + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function CategoryTree({ categories, activeCat }) {
  return (
    <nav aria-label="Product categories" className="flex flex-col">
      {categories.map((cat) => (
        <CategoryNode key={cat.id} cat={cat} activeCat={activeCat} />
      ))}
    </nav>
  );
}

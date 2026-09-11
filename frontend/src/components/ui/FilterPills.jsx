'use client';

import { useCallback } from 'react';

/**
 * FilterPills — Reusable chip toggle for Weight, Discount, Price presets
 * 
 * @param {Array} options - [{ value, label }]
 * @param {string} name - form field name
 * @param {string} value - currently selected value
 * @param {function} onChange - (newValue) => void
 * @param {string} variant - 'default' | 'discount'
 */
export default function FilterPills({ options, name, value, onChange, variant = 'default' }) {
  const handleClick = useCallback((optValue) => {
    // Toggle: if already selected, deselect
    if (typeof document !== 'undefined' && document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    const newValue = value === optValue ? '' : optValue;
    onChange?.(newValue);
  }, [value, onChange]);

  const pillBase = "inline-flex items-center justify-center py-1.75 px-3.5 rounded-[10px] text-[13px] cursor-pointer [-webkit-tap-highlight-color:transparent] whitespace-nowrap select-none transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:translate-y-0 active:scale-[0.97]";
  const pillInactive = "border-[1.5px] border-[var(--line)] bg-[var(--paper)] text-ink-2 font-medium hover:border-[var(--line-strong)] hover:bg-surface-2 hover:text-ink hover:-translate-y-px";
  const pillActiveDefault = "border-[1.5px] border-ink bg-ink text-paper font-semibold shadow-[0_2px_8px_oklch(0.2_0.01_55/0.15)] hover:bg-[oklch(0.30_0.014_55)] hover:border-[oklch(0.30_0.014_55)] hover:text-paper hover:-translate-y-px";
  const pillActiveDiscount = "border-[1.5px] border-accent bg-accent text-white font-semibold shadow-[0_2px_10px_oklch(0.585_0.146_42/0.25)] hover:bg-accent-hover hover:border-accent-hover hover:-translate-y-px";

  return (
    <div className="flex flex-wrap gap-2">
      {/* Hidden input for form submission */}
      <input suppressHydrationWarning type="hidden" name={name} value={value || ''} />
      {options.map((opt) => {
        const isActive = value === opt.value;
        const stateClass = isActive
          ? (variant === 'discount' ? pillActiveDiscount : pillActiveDefault)
          : pillInactive;

        return (
          <button
            suppressHydrationWarning
            key={opt.value}
            type="button"
            className={`${pillBase} ${stateClass}`}
            onClick={() => handleClick(opt.value)}
            aria-pressed={isActive}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

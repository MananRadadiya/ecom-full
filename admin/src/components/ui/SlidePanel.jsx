import { useEffect, useState, useCallback } from 'react';
import { X } from 'lucide-react';

/**
 * Full-height slide-in panel from the right edge.
 * Replaces modals for complex forms. Glassmorphic backdrop, spring animation.
 *
 * @param {boolean}  open       - Whether the panel is visible
 * @param {function} onClose    - Called when backdrop/X/Escape is pressed
 * @param {string}   title      - Panel header title
 * @param {string}   subtitle   - Optional subtitle under title
 * @param {string}   width      - CSS width (default: 'w-full max-w-lg')
 * @param {React.ReactNode} children - Panel body content
 * @param {React.ReactNode} footer   - Footer content (buttons)
 */
export default function SlidePanel({ open, onClose, title, subtitle, width = 'w-full max-w-lg', children, footer }) {
  const [closing, setClosing] = useState(false);

  const handleClose = useCallback(() => {
    setClosing(true);
    setTimeout(() => {
      setClosing(false);
      onClose();
    }, 220);
  }, [onClose]);

  // Escape key
  useEffect(() => {
    if (!open) return;
    const handler = (e) => { if (e.key === 'Escape') handleClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open, handleClose]);

  // Lock body scroll
  useEffect(() => {
    if (open) document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  if (!open && !closing) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className={`slide-panel-backdrop ${closing ? 'opacity-0' : ''}`}
        style={{ transition: 'opacity 0.2s' }}
        onClick={handleClose}
      />

      {/* Panel */}
      <div className={`slide-panel ${width} ${closing ? 'closing' : ''}`}>
        {/* Header */}
        <div className="slide-panel-header">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-ink truncate">{title}</h2>
            {subtitle && <p className="text-xs text-muted mt-0.5 truncate">{subtitle}</p>}
          </div>
          <button
            onClick={handleClose}
            className="w-9 h-9 grid place-items-center rounded-lg text-muted hover:text-ink hover:bg-surface-2 transition-colors shrink-0"
            aria-label="Close panel"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="slide-panel-body">
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div className="slide-panel-footer">
            {footer}
          </div>
        )}
      </div>
    </>
  );
}

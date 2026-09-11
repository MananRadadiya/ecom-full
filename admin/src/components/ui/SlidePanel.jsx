import { useEffect, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

/**
 * Full-height slide-in panel from the right edge.
 * Replaces modals for complex forms. Glassmorphic backdrop, spring animation.
 * Uses createPortal to mount directly to document.body so the backdrop blurs the
 * entire screen (including sidebar, header, and all layout components).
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

  return createPortal(
    <div className="fixed inset-0 z-[100] overflow-hidden" aria-modal="true" role="dialog">
      {/* Full-Screen Glassmorphic Backdrop */}
      <div
        className={`fixed inset-0 z-[100] transition-opacity duration-200 cursor-pointer ${closing ? 'opacity-0' : 'opacity-100'}`}
        style={{
          background: 'rgba(20, 14, 10, 0.65)',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
        }}
        onClick={handleClose}
      />

      {/* Slide-in Panel */}
      <div
        className={`fixed right-0 top-0 bottom-0 h-full max-h-screen z-[101] flex flex-col overflow-hidden bg-paper border-l border-line shadow-2xl ${width} ${closing ? 'closing' : ''}`}
        style={{
          boxShadow: '-12px 0 40px -4px rgba(20, 14, 10, 0.28)',
          animation: closing ? 'slideOutRight 0.22s var(--ease) both' : 'slideInRight 0.3s var(--ease-premium) both',
        }}
      >
        {/* Header */}
        <div className="slide-panel-header shrink-0 flex items-center justify-between px-6 h-16 border-b border-line bg-paper">
          <div className="min-w-0 pr-4">
            <h2 className="text-lg font-bold text-ink truncate">{title}</h2>
            {subtitle && <p className="text-xs text-muted mt-0.5 truncate">{subtitle}</p>}
          </div>
          <button
            onClick={handleClose}
            className="w-9 h-9 grid place-items-center rounded-lg text-muted hover:text-ink hover:bg-surface-2 transition-colors shrink-0 cursor-pointer"
            aria-label="Close panel"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="slide-panel-body flex-1 overflow-y-auto px-6 py-5 custom-scrollbar bg-paper">
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div className="slide-panel-footer shrink-0 flex items-center justify-end gap-2 px-6 py-4 border-t border-line bg-surface-2">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

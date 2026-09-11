import { X, ArrowRight, CheckCircle2, AlertTriangle } from 'lucide-react';
import { createPortal } from 'react-dom';

/**
 * A premium diff-style modal that shows:
 * - A list of changed fields with old → new values
 * - Confirm / Cancel actions
 * @param {Object}  props
 * @param {boolean} props.isOpen
 * @param {string}  props.title
 * @param {string}  props.message
 * @param {Array}   props.changes  — [{ label, from, to }]
 * @param {string}  props.confirmText
 * @param {string}  props.confirmStyle
 * @param {boolean} props.isDanger  — when true uses red styling (for navigate-away)
 * @param {Function} props.onConfirm
 * @param {Function} props.onCancel
 */
export default function ChangesSummaryModal({
  isOpen,
  title,
  message,
  changes = [],
  confirmText = 'Confirm',
  confirmStyle = 'btn-primary',
  onConfirm,
  onCancel,
}) {
  if (!isOpen) return null;

  const formatValue = (val) => {
    if (val === '' || val === null || val === undefined) return <em className="text-muted italic">Empty</em>;
    if (val === 'true') return <span className="text-emerald-500 font-medium">Yes</span>;
    if (val === 'false') return <span className="text-red-400 font-medium">No</span>;
    return <span className="text-ink">{val}</span>;
  };

  return createPortal(
    <div
      className="fixed inset-0 overflow-y-auto"
      onClick={onCancel}
      style={{ zIndex: 200000 }}
    >
      <div
        className="fixed inset-0 animate-fade-in pointer-events-none"
        style={{ background: 'rgba(20, 15, 12, 0.65)', backdropFilter: 'blur(6px)', zIndex: 200000 }}
      />
      <div className="flex min-h-full items-center justify-center p-4 relative" style={{ zIndex: 200001 }}>
        <div
          onClick={(e) => e.stopPropagation()}
          className="bg-surface-3 rounded-xl w-full max-w-lg relative shadow-2xl border border-line animate-scale-in overflow-hidden"
        >
          {/* Header */}
          <div className="px-6 pt-6 pb-4 border-b border-line">
            <div className="flex items-start gap-3 pr-8">
              <div className="w-9 h-9 rounded-lg bg-amber-500/10 flex items-center justify-center shrink-0 mt-0.5">
                <AlertTriangle size={18} className="text-amber-500" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-ink">{title}</h3>
                <p className="text-sm text-muted mt-0.5">{message}</p>
              </div>
            </div>
            <button onClick={onCancel} className="absolute right-4 top-4 text-muted hover:text-ink transition-colors p-1 rounded-md hover:bg-surface-2">
              <X size={18} />
            </button>
          </div>

          {/* Diff list */}
          {changes.length > 0 && (
            <div className="p-6 max-h-[60vh] overflow-y-auto space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                Changes ({changes.length})
              </p>
              <div className="divide-y divide-line rounded-lg border border-line overflow-hidden bg-surface-2/40">
                {changes.map((c, i) => {
                  if (c.type === 'image-diff') {
                    return (
                      <div key={i} className="p-3 text-xs">
                        <span className="font-medium text-ink block mb-1.5">{c.label}</span>
                        <div className="flex items-center gap-3">
                          {c.removedImages?.length > 0 && (
                            <div className="flex items-center gap-1.5 opacity-60">
                              <span className="text-[10px] uppercase font-bold text-red-400 bg-red-400/10 px-1.5 py-0.5 rounded">Removed</span>
                              <div className="flex gap-1">
                                {c.removedImages.map((src, imgI) => (
                                  <img key={imgI} src={src} alt="" className="w-8 h-8 rounded object-cover border border-line line-through" />
                                ))}
                              </div>
                            </div>
                          )}
                          {c.removedImages?.length > 0 && c.addedImages?.length > 0 && (
                            <ArrowRight size={14} className="text-muted shrink-0" />
                          )}
                          {c.addedImages?.length > 0 && (
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] uppercase font-bold text-emerald-500 bg-emerald-500/10 px-1.5 py-0.5 rounded">Added</span>
                              <div className="flex gap-1">
                                {c.addedImages.map((src, imgI) => (
                                  <img key={imgI} src={src} alt="" className="w-8 h-8 rounded object-cover border border-line shadow-sm" />
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  }

                  if (c.type === 'array-diff') {
                    return (
                      <div key={i} className="p-3 text-xs">
                        <span className="font-medium text-ink block mb-1.5">{c.label}</span>
                        <div className="flex flex-col gap-1">
                          {c.removed?.length > 0 && (
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] uppercase font-bold text-red-400 bg-red-400/10 px-1.5 py-0.5 rounded">Removed</span>
                              <span className="text-muted line-through">{c.removed.join(', ')}</span>
                            </div>
                          )}
                          {c.added?.length > 0 && (
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] uppercase font-bold text-emerald-500 bg-emerald-500/10 px-1.5 py-0.5 rounded">Added</span>
                              <span className="text-ink font-medium">{c.added.join(', ')}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div key={i} className="p-3 text-xs flex items-center justify-between gap-4">
                      <span className="font-medium text-ink shrink-0">{c.label}</span>
                      <div className="flex items-center gap-2 text-right">
                        <span className="text-muted line-through truncate max-w-[140px]">{formatValue(c.from)}</span>
                        <ArrowRight size={12} className="text-muted shrink-0" />
                        <span className="text-ink font-semibold truncate max-w-[140px]">{formatValue(c.to)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="px-6 pb-6 pt-4 flex justify-end gap-2 border-t border-line bg-surface-2/50">
            <button onClick={onCancel} className="btn btn-secondary">
              Cancel
            </button>
            <button onClick={onConfirm} className={`btn ${confirmStyle} gap-1.5`}>
              <CheckCircle2 size={15} />
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

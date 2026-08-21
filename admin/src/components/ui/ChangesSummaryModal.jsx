import { X, ArrowRight, CheckCircle2, AlertTriangle } from 'lucide-react';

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

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" onClick={onCancel}>
      <div className="fixed inset-0 bg-surface-2/80 backdrop-blur-sm animate-fade-in pointer-events-none" />
      <div className="flex min-h-full items-center justify-center p-4">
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

          {/* Changes List */}
          {changes.length > 0 && (
            <div className="px-6 py-4 max-h-[340px] overflow-y-auto">
              <p className="text-[11px] font-semibold text-muted uppercase tracking-widest mb-3">
                {changes.length} field{changes.length !== 1 ? 's' : ''} changed
              </p>
              <div className="flex flex-col gap-2">
                {changes.map((change) => {
                  const { key, label, from, to } = change;
                  return (
                  <div
                    key={key}
                    className="rounded-lg border border-line bg-surface-2 overflow-hidden"
                  >
                    <div className="px-3 py-1.5 bg-surface-3 border-b border-line">
                      <span className="text-[11px] font-semibold text-muted uppercase tracking-wide">{label}</span>
                    </div>
                    {change.type === 'image-diff' ? (
                      <div className="px-3 py-3 flex flex-col gap-3">
                        {change.addedImages?.length > 0 && (
                          <div>
                            <div className="text-[10px] text-emerald-600 mb-2 uppercase tracking-widest font-bold flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-sm"></span>
                              {change.addedImages.length} Image{change.addedImages.length > 1 ? 's' : ''} Added
                            </div>
                            <div className="flex gap-3 overflow-x-auto pb-2 px-0.5">
                              {change.addedImages.map((src, i) => (
                                <img key={i} src={src} alt="" className="h-20 w-auto min-w-[5rem] object-cover rounded-lg border-2 border-emerald-500 shadow-sm shrink-0" />
                              ))}
                            </div>
                          </div>
                        )}
                        {change.removedImages?.length > 0 && (
                          <div className={change.addedImages?.length > 0 ? 'mt-1' : ''}>
                            <div className="text-[10px] text-red-500 mb-2 uppercase tracking-widest font-bold flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-red-500 shadow-sm"></span>
                              {change.removedImages.length} Image{change.removedImages.length > 1 ? 's' : ''} Removed
                            </div>
                            <div className="flex gap-3 overflow-x-auto pb-2 px-0.5">
                              {change.removedImages.map((src, i) => (
                                <div key={i} className="relative shrink-0 rounded-lg overflow-hidden border-2 border-red-500 shadow-sm">
                                  <img src={src} alt="" className="h-20 w-auto min-w-[5rem] object-cover" />
                                  <div className="absolute inset-0 flex items-center justify-center bg-red-500/20 pointer-events-none">
                                    <X size={28} strokeWidth={3} className="text-red-500 drop-shadow-md" />
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="px-3 py-2.5 flex items-center gap-3 flex-wrap">
                        <div className="flex-1 min-w-0">
                          <div className="text-[10px] text-muted mb-0.5 uppercase tracking-wider">Before</div>
                          <div className="text-sm truncate line-through text-muted/70">
                            {formatValue(from)}
                          </div>
                        </div>
                        <ArrowRight size={14} className="text-muted shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="text-[10px] text-emerald-500 mb-0.5 uppercase tracking-wider font-medium">After</div>
                          <div className="text-sm truncate font-medium">
                            {formatValue(to)}
                          </div>
                        </div>
                      </div>
                    )}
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
    </div>
  );
}

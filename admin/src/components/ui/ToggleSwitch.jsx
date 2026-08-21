/**
 * Animated toggle switch.
 * Terracotta accent when active, warm gray when off.
 *
 * @param {boolean}  checked   - Current state
 * @param {function} onChange  - Called with new boolean value
 * @param {string}   label    - Optional label text
 * @param {boolean}  disabled - Disabled state
 * @param {string}   size     - 'sm' | 'md' (default: 'md')
 */
export default function ToggleSwitch({ checked, onChange, label, disabled = false, size = 'md' }) {
  const isSm = size === 'sm';
  return (
    <label className={`inline-flex items-center gap-2.5 ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => !disabled && onChange(!checked)}
        className={`toggle-switch ${checked ? 'active' : ''}`}
        style={isSm ? { width: 36, height: 20 } : undefined}
      >
        <span
          className="toggle-switch-knob"
          style={isSm ? { width: 14, height: 14, top: 3, left: 3, ...(checked ? { transform: 'translateX(16px)' } : {}) } : undefined}
        />
      </button>
      {label && <span className="text-sm text-ink select-none">{label}</span>}
    </label>
  );
}

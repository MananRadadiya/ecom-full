/**
 * Horizontal bar showing stock level relative to threshold.
 * Color-coded: green (>50%), amber (20-50%), red (<20%).
 *
 * @param {number} current   - Current stock
 * @param {number} threshold - Low stock threshold (used as reference max)
 * @param {number} max       - Optional absolute maximum (defaults to threshold * 5)
 * @param {boolean} showLabel - Show numeric label (default: false)
 */
export default function StockLevelBar({ current = 0, threshold = 10, max, showLabel = false }) {
  const absMax = max || Math.max(threshold * 5, current * 1.2, 1);
  const pct = Math.min(Math.max((current / absMax) * 100, 0), 100);

  let zone = 'healthy';
  if (current <= 0) zone = 'critical';
  else if (current <= threshold) zone = 'critical';
  else if (current <= threshold * 2) zone = 'warning';

  return (
    <div className="flex items-center gap-2">
      <div className="stock-bar flex-1">
        <div
          className={`stock-bar-fill ${zone}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      {showLabel && (
        <span className={`text-xs font-semibold tnum ${
          zone === 'healthy' ? 'text-ok' : zone === 'warning' ? 'text-warn' : 'text-bad'
        }`}>
          {current}
        </span>
      )}
    </div>
  );
}

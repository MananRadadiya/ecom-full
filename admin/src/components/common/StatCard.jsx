// admin/src/components/common/StatCard.jsx
import { ArrowUp, ArrowDown } from 'lucide-react';

/**
 * Dashboard stat: label-led, number-dominant, one hairline border.
 * `icon` accepts a Lucide component (not an emoji). `color` tints only the small icon.
 */
const ICON_TINT = {
  primary: 'text-accent',
  success: 'text-ok',
  warning: 'text-warn',
  danger:  'text-bad',
  info:    'text-ink-2',
};

export default function StatCard({ icon: Icon, label, value, trend, trendValue, color = 'primary' }) {
  return (
    <div className="stat-card">
      <div className="flex items-center justify-between">
        <span className="stat-card-label">{label}</span>
        {Icon && <Icon size={18} className={ICON_TINT[color] || ICON_TINT.primary} />}
      </div>
      <span className="stat-card-value">{value}</span>
      {trend && (
        <span className={`inline-flex items-center gap-1 text-meta font-semibold ${trend === 'up' ? 'text-ok' : 'text-bad'}`}>
          {trend === 'up' ? <ArrowUp size={13} /> : <ArrowDown size={13} />}
          {trendValue}
        </span>
      )}
    </div>
  );
}
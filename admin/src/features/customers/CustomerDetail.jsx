import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft, Mail, Phone, MapPin, Package, Home, Shield, ShieldOff,
  UserCheck, UserX, Clock, IndianRupee, ShoppingBag, TrendingUp,
  Calendar, Star, Copy, ExternalLink, ChevronRight, Sparkles,
} from 'lucide-react';
import apiClient from '../../lib/apiClient';
import toast from 'react-hot-toast';
import { useConfirm } from '../../context/ConfirmContext';
import { usePermissions } from '../../hooks/usePermissions';

const inr = (n) => `₹${(n ?? 0).toLocaleString('en-IN')}`;

const timeAgo = (dateStr) => {
  if (!dateStr) return 'Never';
  const diff = Date.now() - new Date(dateStr).getTime();
  const absDays = Math.abs(Math.floor(diff / 86400000));
  if (absDays === 0) return 'Today';
  if (absDays === 1) return 'Yesterday';
  if (absDays < 7) return `${absDays} days ago`;
  if (absDays < 30) return `${Math.floor(absDays / 7)} weeks ago`;
  if (absDays < 365) return `${Math.floor(absDays / 30)} months ago`;
  return `${Math.floor(absDays / 365)} years ago`;
};

const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' }) : '—';

const formatDateFull = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';

const STATUS_CONFIG = {
  active:   { dot: 'bg-emerald-500', label: 'Active',   badge: 'bg-emerald-50 text-emerald-700 border border-emerald-200' },
  inactive: { dot: 'bg-red-400',     label: 'Inactive', badge: 'bg-red-50 text-red-600 border border-red-200' },
  pending:  { dot: 'bg-amber-400',   label: 'Pending',  badge: 'bg-amber-50 text-amber-700 border border-amber-200' },
};

const ORDER_STATUS_BADGE = {
  pending:          { bg: 'bg-amber-50 text-amber-700 border border-amber-200' },
  confirmed:        { bg: 'bg-blue-50 text-blue-700 border border-blue-200' },
  packed:           { bg: 'bg-violet-50 text-violet-700 border border-violet-200' },
  readyForDispatch: { bg: 'bg-cyan-50 text-cyan-700 border border-cyan-200' },
  outForDelivery:   { bg: 'bg-indigo-50 text-indigo-700 border border-indigo-200' },
  delivered:        { bg: 'bg-emerald-50 text-emerald-700 border border-emerald-200' },
  cancelled:        { bg: 'bg-red-50 text-red-600 border border-red-200' },
  returned:         { bg: 'bg-orange-50 text-orange-600 border border-orange-200' },
  refunded:         { bg: 'bg-rose-50 text-rose-600 border border-rose-200' },
};

const GRADIENT_PALETTES = [
  'from-[#C46B2C] to-[#D4956A]',
  'from-[#2B5F8E] to-[#5A9FD4]',
  'from-[#6B4FA0] to-[#9C82C4]',
  'from-[#2D7D6B] to-[#5BB5A0]',
  'from-[#8E5C2B] to-[#D49B5A]',
];

function getGradient(name) {
  let h = 0;
  for (let i = 0; i < (name?.length || 0); i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return GRADIENT_PALETTES[Math.abs(h) % GRADIENT_PALETTES.length];
}

function copyToClipboard(text) {
  navigator.clipboard.writeText(text);
  toast.success('Copied!', { duration: 1500 });
}

/* ── Animated number counter ── */
function AnimatedNum({ value, prefix = '', suffix = '' }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    if (!value) { setDisplay(0); return; }
    let start = 0;
    const step = value / 30;
    const timer = setInterval(() => {
      start += step;
      if (start >= value) { setDisplay(value); clearInterval(timer); }
      else setDisplay(Math.floor(start));
    }, 20);
    return () => clearInterval(timer);
  }, [value]);
  return <>{prefix}{display.toLocaleString('en-IN')}{suffix}</>;
}

/* ══════════════════════════════════════════════════════════ */
export default function CustomerDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const { can } = usePermissions();
  const canUpdate = can('customers', 'update');

  const [customer, setCustomer] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchCustomer = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get(`/users/customers/${id}`);
      setCustomer(res.data);

      // Fetch recent orders for this customer
      try {
        const ordersRes = await apiClient.get('/orders', { userId: id, limit: 10 });
        setOrders(ordersRes.data || []);
      } catch {
        // Silently fail — orders section will show empty state
      }
    } catch (err) {
      toast.error('Failed to load customer');
      navigate('/customers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchCustomer(); }, [id]);

  const toggleStatus = async () => {
    const action = customer.status === 'active' ? 'Deactivate' : 'Activate';
    const ok = await confirm({
      title: `${action} Customer`,
      message: `Are you sure you want to ${action.toLowerCase()} "${customer.name}"? ${customer.status === 'active' ? 'They will no longer be able to place orders.' : 'They will be able to place orders again.'}`,
      confirmText: action,
      confirmStyle: customer.status === 'active' ? 'btn-danger' : 'btn-primary',
    });
    if (!ok) return;
    try {
      const res = await apiClient.patch(`/users/customers/${customer.id}/toggle-active`);
      setCustomer(res.data || { ...customer, status: customer.status === 'active' ? 'inactive' : 'active' });
      toast.success(`${action}d "${customer.name}" successfully`);
    } catch (err) {
      toast.error(err.message || 'Failed to update status');
    }
  };

  const toggleBlock = async () => {
    const action = customer.isBlocked ? 'Unblock' : 'Block';
    const ok = await confirm({
      title: `${action} Customer`,
      message: customer.isBlocked
        ? `Are you sure you want to unblock "${customer.name}"? They will regain full access to the platform.`
        : `Are you sure you want to block "${customer.name}"? They will be immediately logged out and unable to access the platform.`,
      confirmText: action,
      confirmStyle: customer.isBlocked ? 'btn-primary' : 'btn-danger',
    });
    if (!ok) return;
    try {
      const res = await apiClient.patch(`/users/customers/${customer.id}/toggle-blocked`);
      setCustomer(res.data || { ...customer, isBlocked: !customer.isBlocked });
      toast.success(`${action}ed "${customer.name}" successfully`);
    } catch (err) {
      toast.error(err.message || 'Failed to update block status');
    }
  };

  /* ── Loading skeleton ── */
  if (loading) {
    return (
      <div className="max-w-6xl mx-auto space-y-6 animate-pulse">
        <div className="h-48 rounded-2xl bg-line/40" />
        <div className="grid grid-cols-4 gap-4">
          {[1,2,3,4].map(i => <div key={i} className="h-28 rounded-xl bg-line/40" />)}
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          <div className="h-72 rounded-xl bg-line/40" />
          <div className="md:col-span-2 h-72 rounded-xl bg-line/40" />
        </div>
      </div>
    );
  }
  if (!customer) return null;

  const c = customer;
  const st = STATUS_CONFIG[c.status] || STATUS_CONFIG.pending;
  const grad = getGradient(c.name);
  const aov = c.orderCount ? Math.round(c.totalSpent / c.orderCount) : 0;
  const memberDays = Math.max(1, Math.floor((Date.now() - new Date(c.createdAt).getTime()) / 86400000));
  const tier = c.totalSpent >= 10000 ? 'Gold' : c.totalSpent >= 5000 ? 'Silver' : 'Bronze';
  const tierColors = {
    Gold:   { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', icon: '\u{1F451}' },
    Silver: { bg: 'bg-slate-50', text: 'text-slate-600', border: 'border-slate-200', icon: '\u{1F948}' },
    Bronze: { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200', icon: '\u{1F949}' },
  };
  const tc = tierColors[tier];

  return (
    <div className="max-w-6xl mx-auto space-y-6">

      {/* ═══════════════ HERO BANNER ═══════════════ */}
      <div className="relative overflow-hidden rounded-2xl shadow-lg">
        {/* Gradient background with subtle pattern */}
        <div className={`absolute inset-0 bg-gradient-to-r ${grad}`} />
        <div className="absolute inset-0" style={{
          backgroundImage: 'radial-gradient(circle at 20% 50%, rgba(255,255,255,0.1) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(255,255,255,0.08) 0%, transparent 50%)',
        }} />
        {/* Decorative circles */}
        <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-white/10 blur-sm" />
        <div className="absolute -right-4 bottom-0 w-32 h-32 rounded-full bg-white/5" />
        <div className="absolute left-1/3 -bottom-8 w-24 h-24 rounded-full bg-black/10" />

        <div className="relative z-10 px-6 sm:px-8 py-6 sm:py-8">
          {/* Top row: Back + Actions */}
          <div className="flex items-center justify-between mb-6">
            <Link
              to="/customers"
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white/90 text-sm font-medium transition-all duration-200"
            >
              <ArrowLeft size={16} />
              <span className="hidden sm:inline">Customers</span>
            </Link>
            {canUpdate && (
              <div className="flex items-center gap-2">
                <button
                  onClick={toggleStatus}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white text-sm font-medium transition-all duration-200"
                >
                  {c.status === 'active' ? <UserX size={15} /> : <UserCheck size={15} />}
                  <span className="hidden sm:inline">{c.status === 'active' ? 'Deactivate' : 'Activate'}</span>
                </button>
                <button
                  onClick={toggleBlock}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg backdrop-blur-sm text-sm font-medium transition-all duration-200 ${
                    c.isBlocked ? 'bg-white/15 hover:bg-white/25 text-white' : 'bg-red-500/30 hover:bg-red-500/50 text-white'
                  }`}
                >
                  {c.isBlocked ? <Shield size={15} /> : <ShieldOff size={15} />}
                  <span className="hidden sm:inline">{c.isBlocked ? 'Unblock' : 'Block'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Profile row */}
          <div className="flex flex-col sm:flex-row sm:items-end gap-5">
            {/* Avatar */}
            <div className="relative">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white/20 backdrop-blur-sm grid place-items-center text-white text-3xl sm:text-4xl font-bold shadow-lg border-2 border-white/20">
                {c.name?.[0]?.toUpperCase()}
              </div>
              {/* Status indicator */}
              <div className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-full ${st.dot} border-[3px] border-white shadow-md`} />
            </div>

            {/* Name & Meta */}
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2.5 mb-1.5">
                <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">{c.name}</h1>
                <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${st.badge} bg-opacity-90 backdrop-blur-sm`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                  {st.label}
                </span>
                {c.isBlocked && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-50/90 text-red-600 border border-red-200 backdrop-blur-sm">
                    <ShieldOff size={11} /> Blocked
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-white/70 text-sm">
                <span className="flex items-center gap-1.5">
                  <Mail size={14} /> {c.email}
                </span>
                {c.mobile && (
                  <span className="flex items-center gap-1.5">
                    <Phone size={14} /> {c.mobile}
                  </span>
                )}
                <span className="flex items-center gap-1.5">
                  <Calendar size={14} /> Member since {formatDateFull(c.createdAt)}
                </span>
              </div>
            </div>

            {/* Tier badge */}
            <div className={`hidden md:flex items-center gap-2 px-4 py-2.5 rounded-xl ${tc.bg} ${tc.border} border backdrop-blur-sm shadow-sm`}>
              <span className="text-xl">{tc.icon}</span>
              <div>
                <div className={`text-xs font-bold ${tc.text} uppercase tracking-wider`}>{tier} Member</div>
                <div className="text-[11px] text-muted">{memberDays} days</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ═══════════════ STAT CARDS ═══════════════ */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          {
            label: 'Total Orders', value: c.orderCount || 0, prefix: '',
            icon: ShoppingBag, accent: 'bg-blue-50', iconColor: 'text-blue-600',
            sub: `${(c.orderCount / Math.max(memberDays, 1) * 30).toFixed(1)} / month`,
          },
          {
            label: 'Total Spent', value: c.totalSpent || 0, prefix: '\u20B9',
            icon: IndianRupee, accent: 'bg-emerald-50', iconColor: 'text-emerald-600',
            sub: `${inr(Math.round((c.totalSpent || 0) / Math.max(memberDays, 1) * 30))} / month`,
          },
          {
            label: 'Avg. Order Value', value: aov, prefix: '\u20B9',
            icon: TrendingUp, accent: 'bg-violet-50', iconColor: 'text-violet-600',
            sub: c.orderCount ? `over ${c.orderCount} orders` : 'No orders yet',
          },
          {
            label: 'Last Order', value: null, prefix: '',
            icon: Clock, accent: 'bg-amber-50', iconColor: 'text-amber-600',
            displayValue: c.lastOrderAt ? timeAgo(c.lastOrderAt) : 'Never',
            sub: c.lastOrderAt ? formatDate(c.lastOrderAt) : 'No activity',
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="card !p-4 sm:!p-5 group hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 relative overflow-hidden"
            >
              {/* Subtle accent glow */}
              <div className={`absolute -top-6 -right-6 w-16 h-16 rounded-full ${stat.accent} opacity-50 group-hover:opacity-80 transition-opacity duration-500`} />
              <div className="relative z-10">
                <div className="flex items-center gap-2 mb-3">
                  <span className={`w-9 h-9 rounded-xl ${stat.accent} grid place-items-center ${stat.iconColor}`}>
                    <Icon size={17} />
                  </span>
                  <span className="text-[11px] uppercase tracking-wider text-muted font-bold">{stat.label}</span>
                </div>
                <div className="text-2xl sm:text-[28px] font-bold text-ink tnum leading-none">
                  {stat.displayValue || <AnimatedNum value={stat.value} prefix={stat.prefix} />}
                </div>
                <div className="text-[11px] text-muted mt-1.5">{stat.sub}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ═══════════════ MAIN CONTENT ═══════════════ */}
      <div className="grid md:grid-cols-3 gap-4 sm:gap-6">

        {/* ─── Left Column ─── */}
        <div className="space-y-4 sm:space-y-5">

          {/* Contact Card */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-ink flex items-center gap-2">
                <span className="w-1.5 h-5 rounded-full bg-accent" />
                Contact Information
              </h3>
            </div>
            <div className="space-y-3.5">
              {[
                { icon: Mail, label: 'Email', value: c.email, copyable: true },
                { icon: Phone, label: 'Mobile', value: c.mobile || '\u2014', copyable: !!c.mobile },
                { icon: MapPin, label: 'City', value: c.addresses?.[0]?.city || '\u2014' },
                { icon: Calendar, label: 'Joined', value: formatDateFull(c.createdAt) },
              ].map((item) => {
                const Ic = item.icon;
                return (
                  <div key={item.label} className="flex items-center gap-3 group/item">
                    <div className="w-9 h-9 rounded-xl bg-surface-2 grid place-items-center text-muted group-hover/item:bg-accent/10 group-hover/item:text-accent transition-colors duration-200">
                      <Ic size={16} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] text-muted uppercase tracking-wider font-semibold">{item.label}</p>
                      <p className="text-sm font-medium text-ink truncate mt-0.5">{item.value}</p>
                    </div>
                    {item.copyable && item.value !== '\u2014' && (
                      <button
                        onClick={() => copyToClipboard(item.value)}
                        className="opacity-0 group-hover/item:opacity-100 w-7 h-7 rounded-lg bg-surface-2 hover:bg-surface-3 grid place-items-center text-muted transition-all duration-200"
                        title="Copy"
                      >
                        <Copy size={13} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Customer Insights Card */}
          <div className="card">
            <h3 className="text-sm font-bold text-ink flex items-center gap-2 mb-4">
              <span className="w-1.5 h-5 rounded-full bg-violet-500" />
              Customer Insights
            </h3>
            <div className="space-y-0">
              {[
                { label: 'Last Order', value: c.lastOrderAt ? timeAgo(c.lastOrderAt) : 'Never' },
                { label: 'Avg. Order Value', value: c.orderCount ? inr(aov) : '\u2014' },
                { label: 'Customer Tier', value: `${tc.icon} ${tier}` },
                { label: 'Member For', value: `${memberDays} days` },
              ].map((row, i, arr) => (
                <div
                  key={row.label}
                  className={`flex justify-between items-center py-3 ${i < arr.length - 1 ? 'border-b border-line' : ''}`}
                >
                  <span className="text-sm text-muted">{row.label}</span>
                  <span className="text-sm font-semibold text-ink">{row.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="card !p-3 space-y-1">
            <button
              onClick={() => navigate(`/orders?userId=${c.id}`)}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-surface-2 transition-colors text-left group/qa"
            >
              <span className="w-8 h-8 rounded-lg bg-blue-50 grid place-items-center text-blue-600">
                <Package size={15} />
              </span>
              <span className="flex-1 text-sm font-medium text-ink">View All Orders</span>
              <ChevronRight size={15} className="text-muted group-hover/qa:text-ink transition-colors" />
            </button>
            <button
              onClick={() => copyToClipboard(c.email)}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-surface-2 transition-colors text-left group/qa"
            >
              <span className="w-8 h-8 rounded-lg bg-emerald-50 grid place-items-center text-emerald-600">
                <Mail size={15} />
              </span>
              <span className="flex-1 text-sm font-medium text-ink">Copy Email</span>
              <ChevronRight size={15} className="text-muted group-hover/qa:text-ink transition-colors" />
            </button>
          </div>
        </div>

        {/* ─── Right Column — Orders & Addresses ─── */}
        <div className="md:col-span-2 space-y-4 sm:space-y-5">

          {/* Recent Orders */}
          <div className="card p-0 overflow-hidden">
            <div className="px-5 py-4 border-b border-line flex items-center justify-between">
              <h3 className="text-sm font-bold text-ink flex items-center gap-2">
                <span className="w-1.5 h-5 rounded-full bg-blue-500" />
                Recent Orders
                {orders.length > 0 && (
                  <span className="ml-1 px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 text-[11px] font-bold">
                    {orders.length}
                  </span>
                )}
              </h3>
              {orders.length > 0 && (
                <button
                  onClick={() => navigate(`/orders?userId=${c.id}`)}
                  className="text-xs font-semibold text-accent hover:text-accent-hover flex items-center gap-1 transition-colors"
                >
                  View All <ExternalLink size={12} />
                </button>
              )}
            </div>

            {orders.length === 0 ? (
              <div className="py-14 text-center">
                <div className="w-16 h-16 rounded-2xl bg-surface-3 grid place-items-center mx-auto mb-4">
                  <Package size={28} className="text-line-strong" />
                </div>
                <p className="text-sm font-semibold text-ink mb-1">No orders yet</p>
                <p className="text-xs text-muted max-w-[200px] mx-auto">This customer hasn't placed any orders.</p>
              </div>
            ) : (
              <div className="divide-y divide-line">
                {orders.slice(0, 8).map((o) => {
                  const oStatus = ORDER_STATUS_BADGE[o.status] || ORDER_STATUS_BADGE.pending;
                  return (
                    <div
                      key={o.id}
                      onClick={() => navigate(`/orders/${o.id}`)}
                      className="flex items-center gap-4 px-5 py-3.5 hover:bg-surface-2/50 cursor-pointer transition-colors group/row"
                    >
                      {/* Order icon */}
                      <div className="w-10 h-10 rounded-xl bg-surface-2 group-hover/row:bg-accent/10 grid place-items-center transition-colors">
                        <Package size={17} className="text-muted group-hover/row:text-accent transition-colors" />
                      </div>
                      {/* Details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-ink font-mono">#{o.orderId}</span>
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold capitalize ${oStatus.bg}`}>
                            {o.status}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-muted mt-0.5">
                          <span>{formatDate(o.createdAt)}</span>
                          <span className="text-line-strong">\u2022</span>
                          <span>{o.items?.length || o.itemCount || 0} items</span>
                        </div>
                      </div>
                      {/* Amount */}
                      <div className="text-right shrink-0">
                        <div className="text-sm font-bold text-ink tnum">{inr(o.total)}</div>
                        <div className="text-[11px] text-muted capitalize">{o.paymentMethod || 'COD'}</div>
                      </div>
                      <ChevronRight size={16} className="text-line-strong group-hover/row:text-muted transition-colors shrink-0" />
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Saved Addresses */}
          <div className="card p-0 overflow-hidden">
            <div className="px-5 py-4 border-b border-line">
              <h3 className="text-sm font-bold text-ink flex items-center gap-2">
                <span className="w-1.5 h-5 rounded-full bg-emerald-500" />
                Saved Addresses
                {c.addresses?.length > 0 && (
                  <span className="ml-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 text-[11px] font-bold">
                    {c.addresses.length}
                  </span>
                )}
              </h3>
            </div>

            {(!c.addresses || c.addresses.length === 0) ? (
              <div className="py-14 text-center">
                <div className="w-16 h-16 rounded-2xl bg-surface-3 grid place-items-center mx-auto mb-4">
                  <Home size={28} className="text-line-strong" />
                </div>
                <p className="text-sm font-semibold text-ink mb-1">No saved addresses</p>
                <p className="text-xs text-muted max-w-[200px] mx-auto">No delivery addresses on file yet.</p>
              </div>
            ) : (
              <div className="p-5 grid gap-3 sm:grid-cols-2">
                {c.addresses.map((a) => (
                  <div
                    key={a.id}
                    className="relative rounded-xl p-4 border border-line bg-surface-2/50 hover:bg-surface-2 hover:border-line-strong transition-all duration-200 group/addr"
                  >
                    {(a.isDefault || a.is_default) && (
                      <span className="absolute top-3 right-3 px-2 py-0.5 rounded-md text-[9px] font-bold tracking-wider bg-accent/10 text-accent uppercase border border-accent/20">
                        Default
                      </span>
                    )}
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-lg bg-emerald-50 grid place-items-center text-emerald-600 shrink-0 mt-0.5">
                        <Home size={16} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="text-sm font-semibold text-ink capitalize mb-1">{a.type || a.label || 'Address'}</h4>
                        <p className="text-xs text-muted leading-relaxed">
                          {a.name && <>{a.name}<br /></>}
                          {a.addressLine1 || a.address_line1 || a.line1}
                          {(a.addressLine2 || a.address_line2 || a.line2) ? <><br />{a.addressLine2 || a.address_line2 || a.line2}</> : ''}
                          <br />
                          {a.city}, {a.state} \u2014 {a.pincode}
                        </p>
                        {(a.mobile || a.address_mobile) && (
                          <p className="text-[11px] text-muted mt-1.5 flex items-center gap-1">
                            <Phone size={11} /> {a.mobile || a.address_mobile}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

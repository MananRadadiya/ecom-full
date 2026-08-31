import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Download, Search, Users, UserCheck, UserX, Clock,
  Mail, Phone, MapPin, ShoppingBag,
  ChevronLeft, ChevronRight, X, Package, Eye,
  Shield, ShieldOff, Home,
} from 'lucide-react';
import apiClient from '../../lib/apiClient';
import { useConfirm } from '../../context/ConfirmContext';
import toast from 'react-hot-toast';
import Pagination from '../../components/ui/Pagination';
import Highlight from '../../components/ui/Highlight';

const inr = (n) => `₹${(n ?? 0).toLocaleString('en-IN')}`;

const timeAgo = (dateStr) => {
  if (!dateStr) return 'Never';
  const diff = Date.now() - new Date(dateStr).getTime();
  const absDays = Math.abs(Math.floor(diff / 86400000));
  if (absDays === 0) return 'Today';
  if (absDays === 1) return '1 day ago';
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
  active:   { dot: 'bg-emerald-500', label: 'Active',   badge: 'bg-emerald-50 text-emerald-700' },
  inactive: { dot: 'bg-red-400',     label: 'Inactive', badge: 'bg-red-50 text-red-600' },
  pending:  { dot: 'bg-amber-400',   label: 'Pending',  badge: 'bg-amber-50 text-amber-700' },
};

const ORDER_STATUS_BADGE = {
  pending:   'bg-amber-50 text-amber-700',
  confirmed: 'bg-blue-50 text-blue-700',
  packed:    'bg-violet-50 text-violet-700',
  delivered: 'bg-emerald-50 text-emerald-700',
  cancelled: 'bg-red-50 text-red-600',
};

const AVATAR_COLORS = [
  'bg-blue-100 text-blue-700', 'bg-emerald-100 text-emerald-700',
  'bg-violet-100 text-violet-700', 'bg-amber-100 text-amber-700',
  'bg-rose-100 text-rose-700', 'bg-cyan-100 text-cyan-700',
  'bg-indigo-100 text-indigo-700', 'bg-orange-100 text-orange-700',
];

function avatarColor(name) {
  let h = 0;
  for (let i = 0; i < (name?.length || 0); i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
}


/* 
   Customer Detail Slide-over Panel
*/
function CustomerDetail({ customer, onClose, onToggleStatus, onToggleBlock }) {
  const [tab, setTab] = useState('overview');
  if (!customer) return null;

  const c = customer;
  const orders = []; // Will be populated when orders module is live
  const st = STATUS_CONFIG[c.status] || STATUS_CONFIG.pending;

  return (
    <>
      <div className="fixed inset-0 z-[60]" style={{ background: 'rgba(36,27,22,0.35)' }} onClick={onClose} />

      <div className="fixed right-0 top-0 z-[61] h-[100dvh] max-h-screen w-full max-w-[460px] flex flex-col shadow-elevated overflow-hidden"
        style={{ background: 'var(--paper)', borderLeft: '1px solid var(--line)' }}>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 shrink-0"
          style={{ background: 'var(--paper)', borderBottom: '1px solid var(--line)' }}>
          <h2 className="text-base font-semibold" style={{ color: 'var(--ink)' }}>Customer Details</h2>
          <button onClick={onClose} className="w-8 h-8 grid place-items-center rounded-lg hover:bg-[var(--surface-2)] transition-colors"
            style={{ color: 'var(--muted)' }}><X size={18} /></button>
        </div>

        {/* Profile */}
        <div className="px-5 py-4 shrink-0" style={{ borderBottom: '1px solid var(--line)' }}>
          <div className="flex items-start gap-3.5">
            <span className={`w-12 h-12 rounded-xl grid place-items-center text-base font-bold shrink-0 ${avatarColor(c.name)}`}>
              {c.name?.[0]?.toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-[15px] font-semibold" style={{ color: 'var(--ink)' }}>{c.name}</h3>
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold ${st.badge}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} /> {st.label}
                </span>
                {c.isBlocked && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-red-50 text-red-600">
                    <ShieldOff size={10} /> Blocked
                  </span>
                )}
              </div>
              <div className="mt-1 space-y-0.5 text-[13px]" style={{ color: 'var(--ink-2)' }}>
                <div className="flex items-center gap-1.5"><Mail size={12} style={{ color: 'var(--muted)' }} /> {c.email}</div>
                <div className="flex items-center gap-1.5"><Phone size={12} style={{ color: 'var(--muted)' }} /> {c.mobile || '—'}</div>
                <div className="flex items-center gap-1.5"><MapPin size={12} style={{ color: 'var(--muted)' }} /> {c.city}</div>
              </div>
            </div>
          </div>

          {/* Quick stats */}
          <div className="grid grid-cols-3 gap-2.5 mt-4">
            {[
              { label: 'Orders', value: c.orderCount },
              { label: 'Spent', value: inr(c.totalSpent) },
              { label: 'Joined', value: formatDate(c.createdAt) },
            ].map(s => (
              <div key={s.label} className="rounded-lg p-2.5 text-center"
                style={{ background: 'var(--surface-2)', border: '1px solid var(--line)' }}>
                <div className="text-[10px] font-semibold uppercase tracking-[0.1em]" style={{ color: 'var(--muted)' }}>{s.label}</div>
                <div className="text-[13px] font-semibold mt-0.5 tnum" style={{ color: 'var(--ink)' }}>{s.value}</div>
              </div>
            ))}
          </div>

          {/* Actions */}
          <div className="flex gap-2 mt-3">
            <button onClick={() => onToggleStatus(c.id, c.status, c.name)}
              className="btn btn-secondary btn-sm flex-1 gap-1.5">
              {c.status === 'active' ? <UserX size={14} /> : <UserCheck size={14} />}
              {c.status === 'active' ? 'Deactivate' : 'Activate'}
            </button>
            <button onClick={() => onToggleBlock(c.id, c.isBlocked, c.name)}
              className={`btn btn-sm flex-1 gap-1.5 ${c.isBlocked ? 'btn-secondary' : 'btn-danger'}`}>
              {c.isBlocked ? <Shield size={14} /> : <ShieldOff size={14} />}
              {c.isBlocked ? 'Unblock' : 'Block'}
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex px-5 shrink-0" style={{ borderBottom: '1px solid var(--line)' }}>
          {['overview', 'orders', 'addresses'].map(t => (
            <button key={t} onClick={() => setTab(t)}
              className="px-3 py-2.5 text-[13px] font-medium capitalize transition-colors relative"
              style={{ color: tab === t ? 'var(--ink)' : 'var(--muted)' }}>
              {t === 'orders' ? `Orders (${orders.length})` : t === 'addresses' ? `Addresses (${c.addresses?.length || 0})` : t}
              {tab === t && <span className="absolute bottom-0 left-0 right-0 h-[2px] rounded-t-full" style={{ background: 'var(--accent)' }} />}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {tab === 'overview' && (
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.12em] mb-3" style={{ color: 'var(--muted)' }}>Account Info</div>
              {[
                ['Customer ID', c.id],
                ['Email', c.email],
                ['Mobile', c.mobile || '—'],
                ['City', c.city],
                ['Status', st.label],
                ['Blocked', c.isBlocked ? 'Yes' : 'No'],
                ['Joined', formatDateFull(c.createdAt)],
                ['Last Order', c.lastOrderAt ? timeAgo(c.lastOrderAt) : 'Never'],
                ['Total Orders', c.orderCount],
                ['Total Spent', inr(c.totalSpent)],
                ['Avg. Order Value', c.orderCount ? inr(Math.round(c.totalSpent / c.orderCount)) : '—'],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between py-2"
                  style={{ borderBottom: '1px solid var(--line)' }}>
                  <span className="text-[13px]" style={{ color: 'var(--muted)' }}>{label}</span>
                  <span className="text-[13px] font-medium" style={{ color: 'var(--ink)' }}>{value}</span>
                </div>
              ))}
            </div>
          )}

          {tab === 'orders' && (
            <div className="space-y-2.5">
              {orders.length === 0 ? (
                <div className="text-center py-8">
                  <Package size={28} style={{ color: 'var(--line-strong)' }} className="mx-auto mb-2" />
                  <div className="text-sm font-medium" style={{ color: 'var(--ink)' }}>No orders yet</div>
                  <p className="text-[13px]" style={{ color: 'var(--muted)' }}>This customer hasn't placed any orders.</p>
                </div>
              ) : orders.map(o => (
                <div key={o.id} className="rounded-lg p-3.5" style={{ border: '1px solid var(--line)' }}>
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-semibold" style={{ color: 'var(--ink)' }}>{o.orderId}</span>
                    <span className={`px-2 py-0.5 rounded-md text-[11px] font-semibold capitalize ${ORDER_STATUS_BADGE[o.status] || ''}`}>{o.status}</span>
                  </div>
                  <div className="flex items-center justify-between mt-1.5">
                    <span className="text-[13px] tnum font-medium" style={{ color: 'var(--ink-2)' }}>{inr(o.total)}</span>
                    <span className="text-[11px]" style={{ color: 'var(--muted)' }}>{o.items} items · {formatDate(o.createdAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'addresses' && (
            <div className="space-y-2.5">
              {(!c.addresses || c.addresses.length === 0) ? (
                <div className="text-center py-8">
                  <Home size={28} style={{ color: 'var(--line-strong)' }} className="mx-auto mb-2" />
                  <div className="text-sm font-medium" style={{ color: 'var(--ink)' }}>No addresses</div>
                  <p className="text-[13px]" style={{ color: 'var(--muted)' }}>No saved addresses.</p>
                </div>
              ) : c.addresses.map(a => (
                <div key={a.id} className="rounded-lg p-3.5" style={{ border: '1px solid var(--line)' }}>
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="text-[13px] font-semibold" style={{ color: 'var(--ink)' }}>{a.label}</span>
                    {a.isDefault && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold"
                        style={{ background: 'var(--accent-wash)', color: 'var(--accent)' }}>Default</span>
                    )}
                  </div>
                  <div className="text-[13px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                    {a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />
                    {a.city}, {a.state} — {a.pincode}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}


/* ═══════════════════════════════════════════════════
   Customers Page
   ═══════════════════════════════════════════════════ */
export default function Customers() {
  const confirm = useConfirm();
  const navigate = useNavigate();
  const [customers, setCustomers] = useState([]);
  const [meta, setMeta] = useState({});
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    const s = searchParams.get('search');
    if (s !== null && s !== search) {
      setSearch(s);
      setSearchInput(s);
      setPage(1);
    }
  }, [searchParams]);

  const fetchCustomers = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/users/customers', { page, limit, search: search || undefined });
      setCustomers(res.data || []);
      setMeta(res.meta || {});
    } catch (err) { toast.error(err.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchCustomers(); }, [page, search]);

  const filtered = useMemo(() => {
    let list = customers;
    if (statusFilter !== 'all') list = list.filter(c => c.status === statusFilter);
    return list;
  }, [customers, statusFilter]);

  const totalCustomers = customers.length;
  const activeCount = customers.filter(c => c.status === 'active').length;
  const inactiveCount = customers.filter(c => c.status === 'inactive').length;
  const pendingCount = customers.filter(c => c.status === 'pending').length;

  const handleSearch = (e) => { e.preventDefault(); setPage(1); setSearchParams(prev => { if (searchInput) prev.set('search', searchInput); else prev.delete('search'); return prev; }); setSearch(searchInput); };

  /* Toggle status with confirmation */
  const toggleStatus = async (id, currentStatus, name) => {
    const action = currentStatus === 'active' ? 'Deactivate' : 'Activate';
    const ok = await confirm({
      title: `${action} Customer`,
      message: `Are you sure you want to ${action.toLowerCase()} "${name}"? ${currentStatus === 'active' ? 'They will no longer be able to place orders.' : 'They will be able to place orders again.'}`,
      confirmText: action,
      confirmStyle: currentStatus === 'active' ? 'btn-danger' : 'btn-primary',
    });
    if (!ok) return;
    try {
      const res = await apiClient.patch(`/users/customers/${id}/toggle-active`);
      const updated = res.data;
      setCustomers(prev => prev.map(c => c.id === id ? (updated || { ...c, status: currentStatus === 'active' ? 'inactive' : 'active' }) : c));
      toast.success(`${action}d "${name}" successfully`);
    } catch (err) {
      toast.error(err.message || 'Failed to update status');
    }
  };

  /* Toggle block with confirmation */
  const toggleBlock = async (id, currentlyBlocked, name) => {
    const action = currentlyBlocked ? 'Unblock' : 'Block';
    const ok = await confirm({
      title: `${action} Customer`,
      message: currentlyBlocked
        ? `Are you sure you want to unblock "${name}"? They will regain full access to the platform.`
        : `Are you sure you want to block "${name}"? They will be immediately logged out and unable to access the platform.`,
      confirmText: action,
      confirmStyle: currentlyBlocked ? 'btn-primary' : 'btn-danger',
    });
    if (!ok) return;
    try {
      const res = await apiClient.patch(`/users/customers/${id}/toggle-blocked`);
      const updated = res.data;
      setCustomers(prev => prev.map(c => c.id === id ? (updated || { ...c, isBlocked: !currentlyBlocked }) : c));
      toast.success(`${action}ed "${name}" successfully`);
    } catch (err) {
      toast.error(err.message || 'Failed to update block status');
    }
  };

  /* Export CSV */
  const exportCsv = () => {
    const data = filtered.length ? filtered : customers;
    if (!data.length) return toast.error('No customers to export');
    const headers = ['Name', 'Email', 'Mobile', 'City', 'Total Orders', 'Total Spent (₹)', 'Avg Order Value (₹)', 'Status', 'Blocked', 'Last Order', 'Joined'];
    const rows = data.map(c => [
      `"${c.name}"`, `"${c.email}"`, c.mobile || '', `"${c.city || ''}"`,
      c.orderCount || 0, c.totalSpent || 0,
      c.orderCount ? Math.round(c.totalSpent / c.orderCount) : 0,
      c.status, c.isBlocked ? 'Yes' : 'No',
      c.lastOrderAt ? new Date(c.lastOrderAt).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : 'Never',
      new Date(c.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' }),
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `customers_${new Date().toISOString().slice(0, 10)}.csv`; a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${data.length} customers`);
  };

  return (
    <div className="flex flex-col min-h-0 flex-1 gap-3.5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shrink-0">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight" style={{ color: 'var(--ink)' }}>Customers</h1>
          <p className="text-[13px] mt-0.5" style={{ color: 'var(--muted)' }}>
            Manage your {meta.totalItems || totalCustomers} registered users
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-center gap-2">
          <form onSubmit={handleSearch} className="flex gap-2 shrink-0 w-full sm:w-auto">
            <div className="relative w-full sm:w-[260px]">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted)' }} />
              <input type="search" value={searchInput} onChange={e => { 
                const val = e.target.value;
                setSearchInput(val);
                if (val === '') { setSearch(''); setPage(1); }
              }}
                placeholder="Search by name, email, or city..." className="form-input pl-9 !h-9 text-[13px] w-full" />
            </div>
            <button type="submit" className="btn btn-secondary !h-9 text-[13px]">Search</button>
          </form>
          <button onClick={exportCsv} className="btn btn-secondary gap-2 text-[13px] shrink-0 !h-9 w-full sm:w-auto">
            <Download size={15} /> Export CSV
          </button>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
        {[
          { key: 'all', label: 'Total', value: totalCustomers, icon: Users, accent: 'bg-blue-50 text-blue-600' },
          { key: 'active', label: 'Active', value: activeCount, icon: UserCheck, accent: 'bg-emerald-50 text-emerald-600' },
          { key: 'inactive', label: 'Inactive', value: inactiveCount, icon: UserX, accent: 'bg-red-50 text-red-500' },
          { key: 'pending', label: 'Pending', value: pendingCount, icon: Clock, accent: 'bg-amber-50 text-amber-600' },
        ].map((s) => {
          const Icon = s.icon;
          const sel = statusFilter === s.key;
          return (
            <button key={s.key} onClick={() => setStatusFilter(s.key)}
              className="card !p-3 flex items-center gap-3 text-left transition-all duration-200"
              style={{ borderColor: sel ? 'var(--accent)' : undefined, boxShadow: sel ? '0 0 0 1px var(--accent)' : undefined }}>
              <span className={`w-8 h-8 rounded-lg grid place-items-center shrink-0 ${s.accent}`}><Icon size={15} /></span>
              <div>
                <div className="text-[10px] uppercase tracking-[0.1em] font-semibold" style={{ color: 'var(--muted)' }}>{s.label}</div>
                <div className="text-base font-semibold tnum" style={{ color: 'var(--ink)' }}>{s.value}</div>
              </div>
            </button>
          );
        })}
      </div>



      {/* Table */}
      <div className="card !p-0 flex-1 min-h-0 flex flex-col overflow-hidden shadow-sm">
        {loading ? (
          <div className="space-y-4 p-5 flex-1 overflow-y-auto">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center gap-3 animate-pulse">
                <div className="w-9 h-9 rounded-full" style={{ background: 'var(--line)' }} />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-28 rounded" style={{ background: 'var(--line)' }} />
                  <div className="h-2 w-40 rounded" style={{ background: 'var(--line)' }} />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center flex-1 py-12 text-center gap-1.5">
            <Users size={32} style={{ color: 'var(--line-strong)' }} />
            <div className="text-sm font-medium mt-1" style={{ color: 'var(--ink)' }}>No customers found</div>
            <p className="text-[13px]" style={{ color: 'var(--muted)' }}>Try adjusting your search or filters.</p>
          </div>
        ) : (
          <div className="flex-1 overflow-auto max-h-[calc(100vh-280px)] custom-scrollbar">
            <table className="w-full" style={{ minWidth: 900 }}>
              <thead className="sticky top-0 z-10 shadow-sm" style={{ background: 'var(--surface-2)' }}>
                <tr style={{ borderBottom: '1px solid var(--line)', background: 'var(--surface-2)' }}>
                  {[
                    { label: 'Customer', w: '20%' },
                    { label: 'Contact', w: '22%' },
                    { label: 'Orders', w: '8%' },
                    { label: 'Spent', w: '11%' },
                    { label: 'Last Order', w: '10%' },
                    { label: 'Status', w: '10%' },
                    { label: 'Joined', w: '10%' },
                    { label: '', w: '9%' },
                  ].map((h, i) => (
                    <th key={i}
                      className="text-left text-[10px] uppercase tracking-[0.12em] font-semibold py-3 px-4"
                      style={{ color: 'var(--muted)', width: h.w, background: 'var(--surface-2)', ...(h.label === '' ? { textAlign: 'right' } : {}) }}>
                      {h.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => {
                  const st = STATUS_CONFIG[c.status] || STATUS_CONFIG.pending;
                  return (
                    <tr key={c.id}
                      className="transition-colors"
                      style={{ borderBottom: '1px solid var(--line)' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-2)'}
                      onMouseLeave={e => e.currentTarget.style.background = ''}>

                      {/* Customer */}
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-3">
                          <span className={`w-8 h-8 rounded-full grid place-items-center text-[12px] font-semibold shrink-0 ${avatarColor(c.name)}`}>
                            {c.name?.[0]?.toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <div className="text-[13px] font-medium truncate" style={{ color: 'var(--ink)' }}><Highlight text={c.name} highlight={search} /></div>
                            {c.city && (
                              <div className="flex items-center gap-1 text-[11px] mt-0.5" style={{ color: 'var(--muted)' }}>
                                <MapPin size={10} /> <Highlight text={c.city} highlight={search} />
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Contact */}
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-1.5 text-[13px]" style={{ color: 'var(--ink-2)' }}>
                          <Mail size={12} className="shrink-0" style={{ color: 'var(--muted)' }} />
                          <span className="truncate"><Highlight text={c.email} highlight={search} /></span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] mt-1" style={{ color: 'var(--muted)' }}>
                          <Phone size={11} className="shrink-0" /> {c.mobile || '—'}
                        </div>
                      </td>

                      {/* Orders */}
                      <td className="py-2.5 px-4">
                        <span className="text-[13px] font-medium tnum" style={{ color: 'var(--ink)' }}>{c.orderCount || 0}</span>
                      </td>

                      {/* Spent */}
                      <td className="py-2.5 px-4">
                        <span className="text-[13px] font-medium tnum" style={{ color: 'var(--ink)' }}>{inr(c.totalSpent)}</span>
                      </td>

                      {/* Last Order */}
                      <td className="py-2.5 px-4">
                        <span className="text-[13px]" style={{ color: 'var(--muted)' }}>{timeAgo(c.lastOrderAt)}</span>
                      </td>

                      {/* Status */}
                      <td className="py-2.5 px-4">
                        <span className="inline-flex items-center gap-1.5 text-[12px] font-medium" style={{ color: 'var(--ink-2)' }}>
                          <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} /> {st.label}
                        </span>
                        {c.isBlocked && (
                          <span className="block text-[10px] font-semibold mt-0.5 text-red-500">Blocked</span>
                        )}
                      </td>

                      {/* Joined */}
                      <td className="py-2.5 px-4">
                        <span className="text-[13px]" style={{ color: 'var(--muted)' }}>{formatDate(c.createdAt)}</span>
                      </td>

                      {/* Detail  */}
                      <td className="py-2.5 px-4 text-right">
                        <button
                          onClick={(e) => { e.stopPropagation(); navigate(`/customers/${c.id}`); }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[12px] font-medium transition-colors"
                          style={{ color: 'var(--accent)', border: '1px solid var(--line)' }}
                          onMouseEnter={e => { e.currentTarget.style.background = 'var(--accent-wash)'; e.currentTarget.style.borderColor = 'var(--accent)'; }}
                          onMouseLeave={e => { e.currentTarget.style.background = ''; e.currentTarget.style.borderColor = 'var(--line)'; }}
                        >
                          <Eye size={13} /> Detail
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Pagination 
        page={page} 
        setPage={setPage} 
        limit={limit} 
        setLimit={setLimit} 
        totalPages={meta.totalPages || 1} 
        totalItems={meta.totalItems} 
      />
    </div>
  );
}

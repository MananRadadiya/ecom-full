import { useState, useEffect, useMemo } from 'react';
import {
  Download, Search, Truck, UserCheck, UserX, Clock,
  Mail, Phone, Plus, X, Star, Package, MapPin,
  ChevronLeft, ChevronRight, Eye, Bike, Activity,
  IndianRupee, Zap, CircleDot,
} from 'lucide-react';
import apiClient from '../../lib/apiClient';
import { useConfirm } from '../../context/ConfirmContext';
import toast from 'react-hot-toast';
import Pagination from '../../components/ui/Pagination';

const inr = (n) => `₹${(n ?? 0).toLocaleString('en-IN')}`;

const timeAgo = (dateStr) => {
  if (!dateStr) return 'Never';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  return `${Math.floor(days / 30)}mo ago`;
};

const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' }) : '—';

const formatDateFull = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';

const STATUS_CONFIG = {
  active:   { dot: 'bg-emerald-500', label: 'Active',   badge: 'bg-emerald-50 text-emerald-700', pulse: true },
  inactive: { dot: 'bg-red-400',     label: 'Inactive', badge: 'bg-red-50 text-red-600',       pulse: false },
  pending:  { dot: 'bg-amber-400',   label: 'Pending',  badge: 'bg-amber-50 text-amber-700',   pulse: false },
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

function StarRating({ rating }) {
  if (!rating) return <span className="text-xs" style={{ color: 'var(--muted)' }}>No ratings</span>;
  return (
    <span className="inline-flex items-center gap-1">
      <Star size={12} className="text-amber-400 fill-amber-400" />
      <span className="text-[13px] font-semibold tnum" style={{ color: 'var(--ink)' }}>{rating.toFixed(1)}</span>
    </span>
  );
}


/* ═══════════════════════════════════════════════════
   Driver Detail Slide-over Panel
   ═══════════════════════════════════════════════════ */
function DriverDetail({ driver, onClose, onToggleStatus }) {
  if (!driver) return null;
  const p = driver;
  const st = STATUS_CONFIG[p.status] || STATUS_CONFIG.pending;

  return (
    <>
      <div className="fixed inset-0 z-[60]" style={{ background: 'rgba(36,27,22,0.35)' }} onClick={onClose} />

      <div className="fixed right-0 top-0 z-[61] h-[100dvh] max-h-screen w-full max-w-[460px] flex flex-col shadow-elevated overflow-hidden"
        style={{ background: 'var(--paper)', borderLeft: '1px solid var(--line)' }}>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 shrink-0"
          style={{ background: 'var(--paper)', borderBottom: '1px solid var(--line)' }}>
          <h2 className="text-base font-semibold" style={{ color: 'var(--ink)' }}>Driver Details</h2>
          <button onClick={onClose} className="w-8 h-8 grid place-items-center rounded-lg hover:bg-[var(--surface-2)] transition-colors"
            style={{ color: 'var(--muted)' }}><X size={18} /></button>
        </div>

        {/* Profile */}
        <div className="px-5 py-4 shrink-0" style={{ borderBottom: '1px solid var(--line)' }}>
          <div className="flex items-start gap-3.5">
            <span className={`w-12 h-12 rounded-xl grid place-items-center text-base font-bold shrink-0 ${avatarColor(p.name)}`}>
              {p.name?.[0]?.toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-[15px] font-semibold" style={{ color: 'var(--ink)' }}>{p.name}</h3>
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold ${st.badge}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} /> {st.label}
                </span>
              </div>
              <div className="mt-1 space-y-0.5 text-[13px]" style={{ color: 'var(--ink-2)' }}>
                <div className="flex items-center gap-1.5"><Mail size={12} style={{ color: 'var(--muted)' }} /> {p.email}</div>
                <div className="flex items-center gap-1.5"><Phone size={12} style={{ color: 'var(--muted)' }} /> +91 {p.mobile}</div>
                <div className="flex items-center gap-1.5"><Bike size={12} style={{ color: 'var(--muted)' }} /> {p.vehicle} · {p.vehicleNumber}</div>
              </div>
            </div>
          </div>

          {/* Quick stats */}
          <div className="grid grid-cols-3 gap-2.5 mt-4">
            {[
              { label: 'Deliveries', value: p.totalDeliveries },
              { label: 'Earnings', value: inr(p.totalEarnings) },
              { label: 'Rating', value: p.rating ? `${p.rating} ★` : '—' },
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
            <button onClick={() => onToggleStatus((p.id || p._id), p.status, p.name)}
              className="btn btn-secondary btn-sm flex-1 gap-1.5">
              {p.status === 'active' ? <UserX size={14} /> : <UserCheck size={14} />}
              {p.status === 'active' ? 'Deactivate' : 'Activate'}
            </button>
          </div>
        </div>

        {/* Detail info */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          <div className="text-[10px] font-semibold uppercase tracking-[0.12em] mb-3" style={{ color: 'var(--muted)' }}>Driver Info</div>
          {[
            ['Driver ID', (p.id || p._id)],
            ['Full Name', p.name],
            ['Email', p.email],
            ['Mobile', `+91 ${p.mobile}`],
            ['Vehicle', p.vehicle],
            ['Vehicle Number', p.vehicleNumber],
            ['Status', st.label],
            ['Rating', p.rating ? `${p.rating} / 5.0` : 'No ratings yet'],
            ['Total Deliveries', p.totalDeliveries],
            ['Today\'s Deliveries', p.todayDeliveries],
            ['Total Earnings', inr(p.totalEarnings)],
            ['Current Order', p.currentOrder || 'None (Available)'],
            ['Joined', formatDateFull(p.createdAt)],
            ['Last Active', p.lastActiveAt ? timeAgo(p.lastActiveAt) : 'Never'],
          ].map(([label, value]) => (
            <div key={label} className="flex items-center justify-between py-2"
              style={{ borderBottom: '1px solid var(--line)' }}>
              <span className="text-[13px]" style={{ color: 'var(--muted)' }}>{label}</span>
              <span className="text-[13px] font-medium text-right" style={{ color: 'var(--ink)' }}>{value}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}


/* ═══════════════════════════════════════════════════
   Delivery Partners Page
   ═══════════════════════════════════════════════════ */
export default function DeliveryPartners() {
  const confirm = useConfirm();
  const [partners, setPartners] = useState([]);
  const [meta, setMeta] = useState({});
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newDriver, setNewDriver] = useState({ name: '', email: '', mobile: '', vehicle: 'Bike', vehicleNumber: '' });
  const [submitting, setSubmitting] = useState(false);

  // Slide-over
  const [selectedDriver, setSelectedDriver] = useState(null);

  const fetchPartners = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/users/delivery-partners', { page, limit, search: search || undefined });
      setPartners(res.data || []);
      setMeta(res.meta || {});
    } catch (err) { toast.error(err.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchPartners(); }, [page, limit, search]);

  const filtered = useMemo(() => {
    let list = partners;
    if (statusFilter !== 'all') list = list.filter(c => c.status === statusFilter);
    return list;
  }, [partners, statusFilter]);

  const totalPartners = partners.length;
  const activeCount = partners.filter(c => c.status === 'active').length;
  const inactiveCount = partners.filter(c => c.status === 'inactive').length;
  const pendingCount = partners.filter(c => c.status === 'pending').length;
  const onDelivery = partners.filter(c => c.currentOrder).length;

  const handleSearch = (e) => { e.preventDefault(); setPage(1); setSearch(searchInput); };

  const toggleStatus = async (id, currentStatus, name) => {
    const action = currentStatus === 'active' ? 'Deactivate' : 'Activate';
    const ok = await confirm({
      title: `${action} Driver`,
      message: `Are you sure you want to ${action.toLowerCase()} "${name}"? ${currentStatus === 'active' ? 'They will no longer receive delivery assignments.' : 'They will start receiving delivery assignments again.'}`,
      confirmText: action,
      confirmStyle: currentStatus === 'active' ? 'btn-danger' : 'btn-primary',
    });
    if (!ok) return;
    const newStatus = currentStatus === 'active' ? 'inactive' : 'active';
    setPartners(prev => prev.map(c => (c.id || c._id) === id ? { ...c, status: newStatus } : c));
    if (selectedDriver?._id === id) setSelectedDriver(prev => ({ ...prev, status: newStatus }));
    toast.success(`${action}d "${name}" successfully`);
  };

  const handleAddDriver = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiClient.post('/users/delivery-partners', newDriver);
      toast.success('Delivery partner added successfully');
      setIsModalOpen(false);
      setNewDriver({ name: '', email: '', mobile: '', vehicle: 'Bike', vehicleNumber: '' });
      fetchPartners();
    } catch (err) {
      toast.error(err.message || 'Failed to add driver');
    } finally {
      setSubmitting(false);
    }
  };

  const exportCsv = () => {
    const data = filtered.length ? filtered : partners;
    if (!data.length) return toast.error('No partners to export');
    const headers = ['Name', 'Email', 'Mobile', 'Vehicle', 'Vehicle Number', 'Status', 'Rating', 'Total Deliveries', 'Total Earnings', 'Joined'];
    const rows = data.map(p => [
      `"${p.name}"`, `"${p.email}"`, p.mobile || '', `"${p.vehicle || ''}"`, `"${p.vehicleNumber || ''}"`,
      p.status, p.rating || 0, p.totalDeliveries || 0, p.totalEarnings || 0,
      p.createdAt ? new Date(p.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '',
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `delivery_partners_${new Date().toISOString().slice(0, 10)}.csv`; a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${data.length} partners`);
  };

  return (
    <div className="flex flex-col min-h-0 flex-1 gap-3.5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shrink-0">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight" style={{ color: 'var(--ink)' }}>Delivery Partners</h1>
          <p className="text-[13px] mt-0.5" style={{ color: 'var(--muted)' }}>
            Manage your {meta.totalItems || totalPartners} registered delivery drivers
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
                placeholder="Search by name or email..." className="form-input pl-9 !h-9 text-[13px] w-full" />
            </div>
            <button type="submit" className="btn btn-secondary !h-9 text-[13px]">Search</button>
          </form>
          <div className="flex gap-2 w-full sm:w-auto">
            <button onClick={() => setIsModalOpen(true)} className="btn btn-primary gap-2 text-[13px] shrink-0 !h-9 flex-1 sm:flex-initial">
              <Plus size={15} /> Add Driver
            </button>
            <button onClick={exportCsv} className="btn btn-secondary gap-2 text-[13px] shrink-0 !h-9 flex-1 sm:flex-initial">
              <Download size={15} /> Export
            </button>
          </div>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 shrink-0">
        {[
          { key: 'all',      label: 'Total',      value: totalPartners, icon: Truck,      accent: 'bg-blue-50 text-blue-600' },
          { key: 'active',   label: 'Active',     value: activeCount,   icon: UserCheck,  accent: 'bg-emerald-50 text-emerald-600' },
          { key: 'inactive', label: 'Inactive',   value: inactiveCount, icon: UserX,      accent: 'bg-red-50 text-red-500' },
          { key: 'pending',  label: 'Pending',    value: pendingCount,  icon: Clock,      accent: 'bg-amber-50 text-amber-600' },
          { key: 'delivery', label: 'On Delivery', value: onDelivery,   icon: Zap,        accent: 'bg-violet-50 text-violet-600' },
        ].map((s) => {
          const Icon = s.icon;
          const sel = statusFilter === s.key;
          return (
            <button key={s.key} onClick={() => setStatusFilter(s.key === 'delivery' ? 'all' : s.key)}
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
            <Truck size={36} style={{ color: 'var(--line-strong)' }} />
            <div className="text-sm font-medium" style={{ color: 'var(--ink)' }}>No delivery partners found</div>
            <p className="text-[13px]" style={{ color: 'var(--muted)' }}>Try adjusting your search or filters.</p>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto">
            <table className="w-full text-[13px]">
              <thead className="sticky top-0 z-[1]" style={{ background: 'var(--surface-2)' }}>
                <tr>
                  <th className="text-left px-4 py-2.5 font-semibold text-[11px] uppercase tracking-[0.08em]" style={{ color: 'var(--muted)' }}>Partner</th>
                  <th className="text-left px-4 py-2.5 font-semibold text-[11px] uppercase tracking-[0.08em] hidden lg:table-cell" style={{ color: 'var(--muted)' }}>Vehicle</th>
                  <th className="text-left px-4 py-2.5 font-semibold text-[11px] uppercase tracking-[0.08em]" style={{ color: 'var(--muted)' }}>Contact</th>
                  <th className="text-center px-4 py-2.5 font-semibold text-[11px] uppercase tracking-[0.08em] hidden md:table-cell" style={{ color: 'var(--muted)' }}>Rating</th>
                  <th className="text-center px-4 py-2.5 font-semibold text-[11px] uppercase tracking-[0.08em] hidden md:table-cell" style={{ color: 'var(--muted)' }}>Deliveries</th>
                  <th className="text-left px-4 py-2.5 font-semibold text-[11px] uppercase tracking-[0.08em]" style={{ color: 'var(--muted)' }}>Status</th>
                  <th className="text-right px-4 py-2.5 font-semibold text-[11px] uppercase tracking-[0.08em]" style={{ color: 'var(--muted)' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(p => {
                  const st = STATUS_CONFIG[p.status] || STATUS_CONFIG.pending;
                  return (
                    <tr key={(p.id || p._id)} className="group transition-colors hover:bg-[var(--surface-2)]" style={{ borderBottom: '1px solid var(--line)' }}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span className={`w-9 h-9 rounded-xl grid place-items-center text-xs font-bold shrink-0 ${avatarColor(p.name)}`}>
                            {p.name?.[0]?.toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <p className="font-medium truncate" style={{ color: 'var(--ink)' }}>{p.name}</p>
                            <p className="text-[11px] truncate" style={{ color: 'var(--muted)' }}>{p.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 hidden lg:table-cell">
                        <div className="flex items-center gap-1.5">
                          <Bike size={13} style={{ color: 'var(--muted)' }} />
                          <span style={{ color: 'var(--ink-2)' }}>{p.vehicle || '—'}</span>
                        </div>
                        <p className="text-[11px] mt-0.5" style={{ color: 'var(--muted)' }}>{p.vehicleNumber || '—'}</p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <Phone size={12} style={{ color: 'var(--muted)' }} />
                          <span style={{ color: 'var(--ink-2)' }}>{p.mobile || '—'}</span>
                        </div>
                        <p className="text-[11px] mt-0.5" style={{ color: 'var(--muted)' }}>
                          Joined {formatDate(p.createdAt)}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-center hidden md:table-cell">
                        <StarRating rating={p.rating} />
                      </td>
                      <td className="px-4 py-3 text-center hidden md:table-cell">
                        <span className="font-semibold tnum" style={{ color: 'var(--ink)' }}>{p.totalDeliveries}</span>
                        {p.todayDeliveries > 0 && (
                          <span className="ml-1 text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-full">+{p.todayDeliveries} today</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-1">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold w-fit ${st.badge}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} /> {st.label}
                          </span>
                          {p.currentOrder && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-violet-50 text-violet-600 w-fit">
                              <Zap size={9} /> {p.currentOrder}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button onClick={() => setSelectedDriver(p)}
                            className="w-8 h-8 rounded-lg grid place-items-center transition-colors hover:bg-[var(--surface-3)]"
                            style={{ color: 'var(--muted)' }} title="View details">
                            <Eye size={15} />
                          </button>
                          <button onClick={() => toggleStatus((p.id || p._id), p.status, p.name)}
                            className={`btn btn-sm ${p.status === 'active' ? 'btn-danger' : 'btn-primary'}`}>
                            {p.status === 'active' ? 'Deactivate' : 'Activate'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

      </div>

      {/* Pagination */}
      <Pagination 
        page={page} 
        setPage={setPage} 
        limit={limit} 
        setLimit={setLimit} 
        totalPages={meta?.totalPages || 1} 
        totalItems={meta?.totalItems || totalPartners} 
      />

      {/* Driver Detail Slide-over */}
      {selectedDriver && (
        <DriverDetail
          driver={selectedDriver}
          onClose={() => setSelectedDriver(null)}
          onToggleStatus={toggleStatus}
        />
      )}

      {/* Add Driver Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in" style={{ background: 'rgba(36,27,22,0.45)' }}>
          <div className="w-full max-w-md relative shadow-xl overflow-hidden rounded-2xl" style={{ background: 'var(--paper)', border: '1px solid var(--line)' }}>
            
            {/* Modal header */}
            <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: '1px solid var(--line)' }}>
              <div>
                <h3 className="text-lg font-semibold" style={{ color: 'var(--ink)' }}>Add New Driver</h3>
                <p className="text-[12px] mt-0.5" style={{ color: 'var(--muted)' }}>Onboard a new delivery partner</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="w-8 h-8 grid place-items-center rounded-lg hover:bg-[var(--surface-2)] transition-colors"
                style={{ color: 'var(--muted)' }}>
                <X size={18} />
              </button>
            </div>
            
            <form onSubmit={handleAddDriver} className="p-6 flex flex-col gap-4">
              <div>
                <label className="text-[13px] font-semibold mb-1.5 block" style={{ color: 'var(--ink)' }}>Full Name</label>
                <input required type="text" className="form-input w-full"
                  value={newDriver.name} onChange={e => setNewDriver(d => ({ ...d, name: e.target.value }))}
                  placeholder="e.g. Ramesh Kumar" />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[13px] font-semibold mb-1.5 block" style={{ color: 'var(--ink)' }}>Email Address</label>
                  <input required type="email" className="form-input w-full"
                    value={newDriver.email} onChange={e => setNewDriver(d => ({ ...d, email: e.target.value }))}
                    placeholder="driver@groceryhub.com" />
                </div>
                <div>
                  <label className="text-[13px] font-semibold mb-1.5 block" style={{ color: 'var(--ink)' }}>Mobile Number</label>
                  <input required type="tel" className="form-input w-full" pattern="[6-9][0-9]{9}"
                    value={newDriver.mobile} onChange={e => setNewDriver(d => ({ ...d, mobile: e.target.value }))}
                    placeholder="10-digit mobile" title="Valid Indian 10-digit mobile number starting with 6-9" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[13px] font-semibold mb-1.5 block" style={{ color: 'var(--ink)' }}>Vehicle Type</label>
                  <select className="form-input w-full" value={newDriver.vehicle} onChange={e => setNewDriver(d => ({ ...d, vehicle: e.target.value }))}>
                    <option value="Bike">Bike</option>
                    <option value="Scooter">Scooter</option>
                    <option value="Bicycle">Bicycle</option>
                    <option value="Car">Car</option>
                  </select>
                </div>
                <div>
                  <label className="text-[13px] font-semibold mb-1.5 block" style={{ color: 'var(--ink)' }}>Vehicle Number</label>
                  <input type="text" className="form-input w-full"
                    value={newDriver.vehicleNumber} onChange={e => setNewDriver(d => ({ ...d, vehicleNumber: e.target.value }))}
                    placeholder="MH-04-XX-0000" />
                </div>
              </div>
              
              <p className="text-[11px] rounded-lg p-3" style={{ color: 'var(--muted)', background: 'var(--surface-2)' }}>
                A secure password and login credentials will be auto-generated and sent to the driver's email and phone.
              </p>
              
              <div className="flex justify-end gap-3 mt-1">
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-secondary">Cancel</button>
                <button type="submit" disabled={submitting} className="btn btn-primary min-w-[120px]">
                  {submitting ? <span className="spinner" /> : 'Save Driver'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

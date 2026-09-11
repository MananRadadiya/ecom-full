import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Ticket, Plus, X, Edit2, Trash2, Pause, Play, Search, Percent, DollarSign, Truck, Clock, Users, Hash, CalendarDays, ShieldCheck, Zap, Copy, CheckCircle2, AlertCircle, ChevronLeft, ChevronRight, Eye, TrendingUp, Gift } from 'lucide-react';
import toast from 'react-hot-toast';
import { DatePicker } from '../../components/ui/date-picker';
import apiClient from '../../lib/apiClient';
import Pagination from '../../components/ui/Pagination';
import { useConfirm } from '../../context/ConfirmContext';



const TYPE_CONFIG = {
  flat: { label: 'Flat Discount', icon: DollarSign, color: '#C46B2C', bg: '#FDF4EC' },
  percentage: { label: 'Percentage', icon: Percent, color: '#22A06B', bg: '#E9F8F1' },
  freeDelivery: { label: 'Free Delivery', icon: Truck, color: '#5B68E4', bg: '#EEEFFE' },
};

export default function Coupons() {
  const confirm = useConfirm();
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null);
  const [formType, setFormType] = useState('percentage');
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  const fetchCoupons = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/coupons', { page, limit, search: search || undefined });
      setCoupons(res.data || []);
      setMeta(res.meta || null);
    } catch (err) {
      toast.error(err.message || 'Failed to load coupons');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { fetchCoupons(); }, [fetchCoupons]);

  // Listen for AI-suggested coupon creation
  useEffect(() => {
    const handleAiCreate = (e) => {
      const action = e.detail;
      if (!action) return;
      const validTypes = ['percentage', 'flat', 'freeDelivery'];
      let normalizedType = (action.type || 'percentage').toLowerCase();
      if (normalizedType === 'fixed') normalizedType = 'flat';
      if (!validTypes.includes(normalizedType)) normalizedType = 'percentage';

      setFormType(normalizedType);
      setModal({
        mode: 'create',
        data: {
          code: (action.code || '').toUpperCase(),
          type: normalizedType,
          value: action.value || 0,
          minOrderAmount: action.minOrderAmount || action.minPurchase || 0,
          maxDiscount: action.maxDiscount || null,
          maxUsageCount: action.maxUsageCount || null,
          perUserLimit: action.perUserLimit || 1,
          startsAt: action.startsAt || action.startDate || new Date().toISOString(),
          expiresAt: action.expiresAt || action.endDate || '',
          description: action.description || '',
          isActive: action.isActive !== false,
          isFirstOrderOnly: !!action.isFirstOrderOnly,
        },
      });
      toast.success(`✨ AI pre-filled coupon "${action.code || 'NEW'}"!`);
    };
    window.addEventListener('ai-create-coupon', handleAiCreate);
    return () => window.removeEventListener('ai-create-coupon', handleAiCreate);
  }, []);

  const isExpired = (d) => new Date(d) < new Date();

  const getStatus = (c) => {
    if (isExpired(c.expiresAt)) return { label: 'Expired', color: 'var(--bad)', bg: '#FDECEA' };
    if (!c.isActive) return { label: 'Inactive', color: 'var(--warn)', bg: '#FFF8EB' };
    return { label: 'Active', color: 'var(--ok)', bg: '#E9F8F1' };
  };

  const formatValue = (c) => {
    if (c.type === 'percentage') return `${c.value}% off`;
    if (c.type === 'flat') return `₹${c.value} off`;
    return 'Free delivery';
  };

  const copyCode = (code) => {
    navigator.clipboard?.writeText(code);
    toast.success(`"${code}" copied!`, { duration: 1500 });
  };

  const toggleActive = async (id) => {
    try {
      const res = await apiClient.patch(`/coupons/${id}/toggle`);
      setCoupons(prev => prev.map(c => (c.id || c._id) === id ? res.data : c));
      toast.success('Status toggled');
    } catch (err) { toast.error(err.message || 'Failed to toggle'); }
  };

  const handleDelete = async (id, code) => {
    const couponCode = code || coupons.find(c => (c.id || c._id) === id)?.code;
    const ok = await confirm({
      title: 'Delete Coupon',
      message: couponCode
        ? `Are you sure you want to delete coupon "${couponCode}"? This cannot be undone.`
        : 'Are you sure you want to delete this coupon? This cannot be undone.',
      confirmText: 'Delete Coupon',
      confirmStyle: 'btn-danger',
    });
    if (!ok) return;
    try {
      await apiClient.delete(`/coupons/${id}`);
      setCoupons(prev => prev.filter(c => (c.id || c._id) !== id));
      toast.success('Coupon deleted');
    } catch (err) { toast.error(err.message || 'Failed to delete'); }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const body = {
      code: fd.get('code')?.toUpperCase(),
      type: formType,
      value: Number(fd.get('value')) || 0,
      minOrderAmount: Number(fd.get('minOrderAmount')) || 0,
      maxDiscount: Number(fd.get('maxDiscount')) || null,
      maxUsageCount: Number(fd.get('maxUsageCount')) || null,
      perUserLimit: Number(fd.get('perUserLimit')) || 1,
      startsAt: fd.get('startsAt') || new Date().toISOString(),
      expiresAt: fd.get('expiresAt'),
      description: fd.get('description'),
      isActive: fd.get('isActive') === 'on',
      isFirstOrderOnly: fd.get('isFirstOrderOnly') === 'on',
    };
    try {
      if (modal.mode === 'edit') {
        const res = await apiClient.put(`/coupons/${modal.data.id || modal.data._id}`, body);
        setCoupons(prev => prev.map(c => (c.id || c._id) === (res.data.id || res.data._id) ? res.data : c));
        toast.success('Coupon updated');
      } else {
        const res = await apiClient.post('/coupons', body);
        setCoupons(prev => [res.data, ...prev]);
        toast.success('Coupon created');
      }
      setModal(null);
    } catch (err) { toast.error(err.message || 'Failed to save'); }
  };

  // ── Filtered list ──
  const filtered = coupons.filter(c =>
    c.code.toLowerCase().includes(search.toLowerCase()) ||
    c.description?.toLowerCase().includes(search.toLowerCase())
  );

  // ── Stats ──
  const stats = {
    total: coupons.length,
    active: coupons.filter(c => c.isActive && !isExpired(c.expiresAt)).length,
    expired: coupons.filter(c => isExpired(c.expiresAt)).length,
    firstOrder: coupons.filter(c => c.isFirstOrderOnly).length,
    totalUsage: coupons.reduce((s, c) => s + (c.usedCount || 0), 0),
  };

  const d = modal?.data || {};

  return (
    <div className="animate-fade-in">
      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl grid place-items-center" style={{ background: 'var(--accent-wash)', color: 'var(--accent)' }}>
            <Ticket size={22} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-ink tracking-tight">Coupons</h1>
            <p className="text-sm text-muted mt-0.5">Create and manage discount coupons</p>
          </div>
        </div>
        <button
          onClick={() => { setFormType('percentage'); setModal({ mode: 'create', data: {} }); }}
          className="btn btn-primary"
        >
          <Plus size={16} /> Create Coupon
        </button>
      </div>

      {/* ── Stats Bar ── */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6">
        {[
          { label: 'Total', value: stats.total, icon: Hash, color: 'var(--ink)', bg: 'var(--surface-2)' },
          { label: 'Active', value: stats.active, icon: Zap, color: 'var(--ok)', bg: '#E9F8F1' },
          { label: 'Expired', value: stats.expired, icon: Clock, color: 'var(--bad)', bg: '#FDECEA' },
          { label: 'First Order', value: stats.firstOrder, icon: Gift, color: '#5B68E4', bg: '#EEEFFE' },
          { label: 'Total Redeemed', value: stats.totalUsage.toLocaleString(), icon: TrendingUp, color: 'var(--accent)', bg: 'var(--accent-wash)' },
        ].map((s, i) => (
          <div key={i} className="bg-paper border border-line rounded-xl p-4 flex items-center gap-3" style={{ animation: `riseIn 0.3s ease ${i * 60}ms both` }}>
            <div className="w-9 h-9 rounded-lg grid place-items-center shrink-0" style={{ background: s.bg, color: s.color }}>
              <s.icon size={17} />
            </div>
            <div>
              <div className="text-lg font-bold text-ink leading-tight tnum">{s.value}</div>
              <div className="text-[11px] text-muted font-medium">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Search ── */}
      <div className="relative mb-5">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
        <input
          type="text"
          placeholder="Search by code or description…"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          className="form-input pl-9 w-full sm:w-80"
        />
      </div>

      {/* ── Coupon Cards ── */}
      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[1,2,3,4].map(i => (
            <div key={i} className="bg-paper border border-line rounded-xl p-5 animate-pulse">
              <div className="h-5 bg-surface-3 rounded w-32 mb-3" />
              <div className="h-4 bg-surface-2 rounded w-full mb-2" />
              <div className="h-4 bg-surface-2 rounded w-2/3" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-paper border border-line rounded-xl p-12 text-center">
          <div className="w-14 h-14 rounded-xl grid place-items-center mx-auto mb-4" style={{ background: 'var(--surface-2)', color: 'var(--muted)' }}>
            <Ticket size={28} />
          </div>
          <h3 className="text-base font-bold text-ink mb-1">
            {search ? 'No coupons match your search' : 'No coupons yet'}
          </h3>
          <p className="text-sm text-muted">
            {search ? 'Try a different search term' : 'Create your first coupon to start offering discounts'}
          </p>
        </div>
      ) : (
        <>
          <div className="card !p-0 overflow-hidden flex flex-col bg-transparent shadow-none border-none">
            <div className="overflow-auto max-h-[calc(100vh-320px)] custom-scrollbar pb-4 pr-2">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {filtered.map((c, i) => {
            const status = getStatus(c);
            const typeConf = TYPE_CONFIG[c.type] || TYPE_CONFIG.flat;
            const TypeIcon = typeConf.icon;
            const usagePercent = c.maxUsageCount ? Math.round((c.usedCount / c.maxUsageCount) * 100) : null;

            return (
              <div
                key={(c.id || c._id)}
                className="bg-paper border border-line rounded-xl overflow-hidden transition-all duration-200 hover:border-line-strong hover:shadow-sm group"
                style={{ animation: `riseIn 0.3s ease ${i * 50}ms both` }}
              >
                <div className="p-5">
                  {/* Top row: code + status */}
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="flex items-center gap-2.5">
                      {/* Ticket-style code badge */}
                      <div
                        className="relative px-4 py-2 rounded-lg border-2 border-dashed font-mono text-sm font-bold tracking-widest cursor-pointer transition-all hover:scale-[1.02] active:scale-[0.98]"
                        style={{ borderColor: typeConf.color, color: typeConf.color, background: typeConf.bg }}
                        onClick={() => copyCode(c.code)}
                        title="Click to copy"
                      >
                        {c.code}
                        <Copy size={11} className="absolute -top-1.5 -right-1.5 opacity-0 group-hover:opacity-100 transition-opacity" style={{ color: typeConf.color }} />
                      </div>
                      {c.isFirstOrderOnly && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold" style={{ background: '#EEEFFE', color: '#5B68E4' }}>
                          <ShieldCheck size={10} /> First Order
                        </span>
                      )}
                    </div>
                    <span
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0"
                      style={{ background: status.bg, color: status.color }}
                    >
                      <span className="w-1.5 h-1.5 rounded-full" style={{ background: status.color }} />
                      {status.label}
                    </span>
                  </div>

                  {/* Value + Type */}
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-8 h-8 rounded-md grid place-items-center" style={{ background: typeConf.bg, color: typeConf.color }}>
                      <TypeIcon size={16} />
                    </div>
                    <div>
                      <div className="text-base font-bold text-ink">{formatValue(c)}</div>
                      <div className="text-[11px] text-muted">{typeConf.label} • Min order ₹{c.minOrderAmount || 0}{c.maxDiscount ? ` • Max ₹${c.maxDiscount}` : ''}</div>
                    </div>
                  </div>

                  {/* Description */}
                  {c.description && (
                    <p className="text-xs text-muted mb-3 leading-relaxed">{c.description}</p>
                  )}

                  {/* Usage progress */}
                  <div className="flex items-center gap-3 mb-3">
                    <div className="flex-1">
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <span className="text-muted font-medium">Redemptions</span>
                        <span className="text-ink font-bold tnum">
                          {c.usedCount || 0}{c.maxUsageCount ? ` / ${c.maxUsageCount}` : ''}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--surface-3)' }}>
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: usagePercent !== null ? `${Math.min(usagePercent, 100)}%` : '30%',
                            background: usagePercent !== null && usagePercent >= 90 ? 'var(--bad)' : 'var(--accent)',
                          }}
                        />
                      </div>
                    </div>
                    <div className="text-[11px] text-muted flex items-center gap-1">
                      <Users size={11} /> {c.perUserLimit}/user
                    </div>
                  </div>

                  {/* Date range + Actions */}
                  <div className="flex items-center justify-between pt-3 border-t border-line">
                    <div className="text-[11px] text-muted flex items-center gap-1.5">
                      <CalendarDays size={12} />
                      {new Date(c.startsAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} — {new Date(c.expiresAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => toggleActive((c.id || c._id))} className="w-8 h-8 grid place-items-center rounded-lg hover:bg-surface-2 transition-colors text-muted hover:text-ink" title={c.isActive ? 'Pause' : 'Activate'}>
                        {c.isActive ? <Pause size={14} /> : <Play size={14} />}
                      </button>
                      <button onClick={() => { setFormType(c.type); setModal({ mode: 'edit', data: c }); }} className="w-8 h-8 grid place-items-center rounded-lg hover:bg-surface-2 transition-colors text-muted hover:text-ink" title="Edit">
                        <Edit2 size={14} />
                      </button>
                      <button onClick={() => handleDelete((c.id || c._id), c.code)} className="w-8 h-8 grid place-items-center rounded-lg hover:bg-surface-2 transition-colors text-muted hover:text-bad" title="Delete">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
                })}
              </div>
            </div>
          </div>
          <Pagination 
            page={page} 
            setPage={setPage} 
            limit={limit} 
            setLimit={setLimit} 
            totalPages={meta?.totalPages || 1} 
            totalItems={meta?.totalItems || coupons.length} 
          />
        </>
      )}

      {/* ══════════════════════════════════════════════ */}
      {/* ── Create / Edit Modal ──────────────────────  */}
      {/* ══════════════════════════════════════════════ */}
      {modal && createPortal(
        <div className="fixed inset-0 z-[9999] overflow-y-auto" onClick={() => setModal(null)}>
          <div className="fixed inset-0 bg-[#241B16]/50 backdrop-blur-sm" style={{ animation: 'fadeIn 0.2s ease both' }} />
          <div className="flex min-h-full items-center justify-center p-4">
            <form
              onSubmit={handleSave}
              onClick={(e) => e.stopPropagation()}
              className="bg-paper rounded-xl w-full max-w-xl relative border border-line animate-scale-in"
              style={{ boxShadow: '0 25px 60px -12px rgba(36,27,22,0.25)' }}
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between px-6 py-5 border-b border-line">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg grid place-items-center" style={{ background: 'var(--accent-wash)', color: 'var(--accent)' }}>
                    <Ticket size={18} />
                  </div>
                  <h2 className="text-lg font-bold text-ink">{modal.mode === 'edit' ? 'Edit Coupon' : 'Create Coupon'}</h2>
                </div>
                <button type="button" onClick={() => setModal(null)} className="w-9 h-9 grid place-items-center rounded-lg hover:bg-surface-2 transition-colors text-muted hover:text-ink">
                  <X size={18} />
                </button>
              </div>

              <div className="p-6 space-y-5" style={{ background: 'var(--surface-2)' }}>
                {/* Type Selector — Visual Cards */}
                <div>
                  <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-2">Coupon Type</label>
                  <div className="grid grid-cols-3 gap-2">
                    {Object.entries(TYPE_CONFIG).map(([key, conf]) => {
                      const Icon = conf.icon;
                      const isSelected = formType === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setFormType(key)}
                          className="flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all"
                          style={{
                            borderColor: isSelected ? conf.color : 'var(--line)',
                            background: isSelected ? conf.bg : 'var(--paper)',
                            color: isSelected ? conf.color : 'var(--muted)',
                            transform: isSelected ? 'scale(1.02)' : 'scale(1)',
                          }}
                        >
                          <Icon size={20} />
                          <span className="text-[11px] font-bold">{conf.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Code + Value */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1.5">Coupon Code *</label>
                    <input name="code" defaultValue={d.code || ''} className="form-input uppercase font-mono tracking-widest" required placeholder="e.g. SAVE20" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1.5">
                      {formType === 'freeDelivery' ? 'Value (ignored)' : formType === 'percentage' ? 'Percentage (%)' : 'Amount (₹)'}
                    </label>
                    <input name="value" type="number" defaultValue={d.value ?? ''} className="form-input" required={formType !== 'freeDelivery'} disabled={formType === 'freeDelivery'} placeholder={formType === 'percentage' ? 'e.g. 20' : 'e.g. 100'} />
                  </div>
                </div>

                {/* Limits */}
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1.5">Min Order (₹)</label>
                    <input name="minOrderAmount" type="number" defaultValue={d.minOrderAmount === 0 ? '' : (d.minOrderAmount ?? '')} placeholder="0" className="form-input" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1.5">Max Discount</label>
                    <input name="maxDiscount" type="number" defaultValue={d.maxDiscount ?? ''} className="form-input" placeholder="No cap" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1.5">Max Uses</label>
                    <input name="maxUsageCount" type="number" defaultValue={d.maxUsageCount ?? ''} className="form-input" placeholder="Unlimited" />
                  </div>
                </div>

                {/* Per user + Dates */}
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1.5">Per User</label>
                    <input name="perUserLimit" type="number" defaultValue={d.perUserLimit ?? 1} className="form-input" min="1" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1.5">Starts</label>
                    <DatePicker name="startsAt" defaultValue={d.startsAt ? d.startsAt.slice(0, 10) : ''} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1.5">Expires *</label>
                    <DatePicker name="expiresAt" defaultValue={d.expiresAt ? d.expiresAt.slice(0, 10) : ''} required />
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1.5">Description</label>
                  <input name="description" defaultValue={d.description || ''} className="form-input" placeholder="Shown to customers…" />
                </div>

                {/* Toggles */}
                <div className="flex items-center gap-6 pt-1">
                  <label className="flex items-center gap-2 text-sm text-ink cursor-pointer">
                    <input type="checkbox" name="isActive" defaultChecked={d.isActive ?? true} className="w-4 h-4 rounded accent-[var(--accent)]" />
                    <span className="font-medium">Active</span>
                  </label>
                  <label className="flex items-center gap-2 text-sm text-ink cursor-pointer">
                    <input type="checkbox" name="isFirstOrderOnly" defaultChecked={d.isFirstOrderOnly ?? false} className="w-4 h-4 rounded accent-[var(--accent)]" />
                    <span className="font-medium">First order only</span>
                  </label>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-4 border-t border-line flex justify-end gap-2">
                <button type="button" onClick={() => setModal(null)} className="btn btn-secondary">Cancel</button>
                <button type="submit" className="btn btn-primary">
                  <CheckCircle2 size={15} />
                  {modal.mode === 'edit' ? 'Update Coupon' : 'Create Coupon'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
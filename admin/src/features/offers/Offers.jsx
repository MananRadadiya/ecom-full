import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Zap, Plus, X, Edit2, Trash2, Pause, Play, Search, Percent, DollarSign, Tag, Gift, Flame, PartyPopper, ShoppingBag, Layers, Package, Crown, CalendarDays, CheckCircle2, Clock, ChevronLeft, ChevronRight, ArrowRight, Hash, TrendingUp, Eye, Target } from 'lucide-react';
import toast from 'react-hot-toast';
import apiClient from '../../lib/apiClient';
import Pagination from '../../components/ui/Pagination';

// ── Offer type configuration ──
const OFFER_TYPES = [
  { value: 'flashSale', label: 'Flash Sale', icon: Flame, color: '#D94C3D', bg: '#FDECEA', desc: 'Limited-time deals' },
  { value: 'festival', label: 'Festival', icon: PartyPopper, color: '#E79A2B', bg: '#FFF8EB', desc: 'Seasonal offers' },
  { value: 'bogo', label: 'BOGO', icon: Gift, color: '#22A06B', bg: '#E9F8F1', desc: 'Buy one get one' },
  { value: 'combo', label: 'Combo', icon: Layers, color: '#5B68E4', bg: '#EEEFFE', desc: 'Product combos' },
  { value: 'bundle', label: 'Bundle', icon: Package, color: '#9B59B6', bg: '#F5EEF8', desc: 'Bundle deals' },
  { value: 'categoryDiscount', label: 'Category', icon: Tag, color: '#C46B2C', bg: '#FDF4EC', desc: 'Category-wide' },
  { value: 'brandDiscount', label: 'Brand', icon: Crown, color: '#2C8FC4', bg: '#ECF5FD', desc: 'Brand-wide' },
];

const getTypeConf = (t) => OFFER_TYPES.find(o => o.value === t) || OFFER_TYPES[0];



// helpers
const parseIds = (str) => (str || '').split(',').map(s => s.trim()).filter(Boolean);
const joinIds = (arr) => (arr || []).join(', ');

export default function Offers() {
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('all');
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null);
  const [formType, setFormType] = useState('flashSale');
  const [mockKey, setMockKey] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);

  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);

  useEffect(() => {
    apiClient.get('/brands').then(res => setBrands(res.data || [])).catch(() => {});
    apiClient.get('/categories').then(res => setCategories(res.data || [])).catch(() => {});
    apiClient.get('/products?limit=1000').then(res => setProducts(res.data || [])).catch(() => {});
  }, []);

  const fetchOffers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/offers', { type: filterType !== 'all' ? filterType : undefined });
      setOffers(res.data || []);
      // if meta is returned, it would be in res.meta
    } catch (err) {
      toast.error(err.message || 'Failed to load offers');
    } finally {
      setLoading(false);
    }
  }, [filterType]);

  useEffect(() => { fetchOffers(); }, [fetchOffers]);

  const now = new Date();
  const isLive = (o) => o.isActive && new Date(o.startDate) <= now && new Date(o.endDate) >= now;
  const isUpcoming = (o) => o.isActive && new Date(o.startDate) > now;
  const isEnded = (o) => new Date(o.endDate) < now;

  const getStatusInfo = (o) => {
    if (isLive(o)) return { label: 'Live', color: 'var(--ok)', bg: '#E9F8F1', pulse: true };
    if (isUpcoming(o)) return { label: 'Scheduled', color: '#5B68E4', bg: '#EEEFFE', pulse: false };
    if (isEnded(o)) return { label: 'Ended', color: 'var(--bad)', bg: '#FDECEA', pulse: false };
    return { label: 'Inactive', color: 'var(--warn)', bg: '#FFF8EB', pulse: false };
  };

  const getTimelineProgress = (o) => {
    const start = new Date(o.startDate).getTime();
    const end = new Date(o.endDate).getTime();
    const current = now.getTime();
    if (current < start) return 0;
    if (current > end) return 100;
    return Math.round(((current - start) / (end - start)) * 100);
  };

  const formatDiscount = (o) => {
    if (o.type === 'bogo') return `Buy ${o.buyQuantity || 1} Get ${o.getQuantity || 1}`;
    if (o.discountType === 'percentage') return `${o.discountValue}% off`;
    return `₹${o.discountValue} off`;
  };

  const toggleActive = async (id) => {
    try {
      const res = await apiClient.patch(`/offers/${id}/toggle`);
      setOffers(prev => prev.map(o => (o.id || o._id) === id ? res.data : o));
      toast.success('Status updated');
    } catch (err) { toast.error(err.message || 'Failed to toggle'); }
  };

  const removeOffer = async (id) => {
    if (!confirm('Delete this offer?')) return;
    try {
      await apiClient.delete(`/offers/${id}`);
      setOffers(prev => prev.filter(o => (o.id || o._id) !== id));
      toast.success('Offer deleted');
    } catch (err) { toast.error(err.message || 'Failed to delete'); }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const body = {
      _id: modal.mode === 'edit' ? (modal.data.id || modal.data._id) : `${Date.now()}`,
      type: formType,
      title: fd.get('title'),
      description: fd.get('description') || '',
      discountType: fd.get('discountType') || 'percentage',
      discountValue: Number(fd.get('discountValue')) || 0,
      maxDiscount: fd.get('maxDiscount') ? Number(fd.get('maxDiscount')) : null,
      minPurchase: Number(fd.get('minPurchase')) || 0,
      startDate: fd.get('startDate'),
      endDate: fd.get('endDate'),
      isActive: fd.get('isActive') === 'on',
      sortOrder: Number(fd.get('sortOrder')) || 0,
      applicableBrands: parseIds(fd.get('applicableBrands')),
      applicableCategories: parseIds(fd.get('applicableCategories')),
      applicableProducts: parseIds(fd.get('applicableProducts')),
      bundleProducts: parseIds(fd.get('bundleProducts')),
    };
    if (formType === 'bogo') {
      body.buyQuantity = Number(fd.get('buyQuantity')) || 1;
      body.getQuantity = Number(fd.get('getQuantity')) || 1;
    }
    try {
      if (modal.mode === 'edit') {
        const res = await apiClient.put(`/offers/${modal.data.id || modal.data._id}`, body);
        setOffers(prev => prev.map(o => (o.id || o._id) === (res.data.id || res.data._id) ? res.data : o));
        toast.success('Offer updated');
      } else {
        const res = await apiClient.post('/offers', body);
        setOffers(prev => [res.data, ...prev]);
        toast.success('Offer created');
      }
      setModal(null);
    } catch (err) { toast.error(err.message || 'Failed to save'); }
  };

  const handleMockData = () => {
    const start = new Date();
    start.setMinutes(start.getMinutes() - start.getTimezoneOffset());
    const end = new Date(start);
    end.setDate(end.getDate() + 7);

    setModal(prev => ({
      ...prev,
      data: {
        ...prev.data,
        title: `Test ${OFFER_TYPES.find(t => t.value === formType)?.label} ${Math.floor(Math.random() * 1000)}`,
        description: 'Auto-generated mock offer for quick testing.',
        discountType: 'percentage',
        discountValue: Math.floor(Math.random() * 30) + 10,
        maxDiscount: 500,
        minPurchase: 499,
        startDate: start.toISOString().slice(0, 16),
        endDate: end.toISOString().slice(0, 16),
        isActive: true,
        sortOrder: 0,
        buyQuantity: 1,
        getQuantity: 1,
        applicableBrands: brands.length > 0 ? [brands[0].id || brands[0]._id] : [],
        applicableCategories: categories.length > 0 ? [categories[0].id || categories[0]._id] : [],
        bundleProducts: products.length >= 2 ? [products[0].id || products[0]._id, products[1].id || products[1]._id] : [],
        applicableProducts: products.length > 0 ? [products[0].id || products[0]._id] : [],
      }
    }));
    setMockKey(k => k + 1);
  };

  // ── Filters ──
  const filtered = offers
    .filter(o => filterType === 'all' || o.type === filterType)
    .filter(o => o.title.toLowerCase().includes(search.toLowerCase()));

  const paginated = filtered.slice((page - 1) * limit, page * limit);

  // ── Stats ──
  const stats = {
    total: offers.length,
    live: offers.filter(isLive).length,
    scheduled: offers.filter(isUpcoming).length,
    ended: offers.filter(isEnded).length,
  };

  const d = modal?.data || {};
  const showValue = ['flashSale', 'festival', 'categoryDiscount', 'brandDiscount', 'combo', 'bundle'].includes(formType);

  return (
    <div className="animate-fade-in">
      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl grid place-items-center" style={{ background: 'var(--accent-wash)', color: 'var(--accent)' }}>
            <Zap size={22} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-ink tracking-tight">Offers</h1>
            <p className="text-sm text-muted mt-0.5">Flash sales, BOGO, bundles & more</p>
          </div>
        </div>
        <button onClick={() => { setFormType('flashSale'); setModal({ mode: 'create', data: {} }); }} className="btn btn-primary">
          <Plus size={16} /> Create Offer
        </button>
      </div>

      {/* ── Stats ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Total Offers', value: stats.total, icon: Hash, color: 'var(--ink)', bg: 'var(--surface-2)' },
          { label: 'Live Now', value: stats.live, icon: Zap, color: 'var(--ok)', bg: '#E9F8F1' },
          { label: 'Scheduled', value: stats.scheduled, icon: Clock, color: '#5B68E4', bg: '#EEEFFE' },
          { label: 'Ended', value: stats.ended, icon: CalendarDays, color: 'var(--bad)', bg: '#FDECEA' },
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

      {/* ── Type Filter Tabs + Search ── */}
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <div className="flex items-center gap-1 flex-wrap">
          <button
            onClick={() => setFilterType('all')}
            className="px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
            style={{
              background: filterType === 'all' ? 'var(--accent)' : 'var(--paper)',
              color: filterType === 'all' ? 'var(--paper)' : 'var(--muted)',
              border: `1px solid ${filterType === 'all' ? 'var(--accent)' : 'var(--line)'}`,
            }}
          >
            All
          </button>
          {OFFER_TYPES.map(t => {
            const isActive = filterType === t.value;
            return (
              <button
                key={t.value}
                onClick={() => setFilterType(t.value)}
                className="px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1"
                style={{
                  background: isActive ? t.bg : 'var(--paper)',
                  color: isActive ? t.color : 'var(--muted)',
                  border: `1px solid ${isActive ? t.color : 'var(--line)'}`,
                }}
              >
                <t.icon size={12} /> {t.label}
              </button>
            );
          })}
        </div>
        <div className="flex-1" />
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
          <input
            type="text"
            placeholder="Search offers…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="form-input pl-8 w-56 text-sm"
          />
        </div>
      </div>

      {/* ── Offer Cards Grid ── */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1,2,3,4].map(i => (
            <div key={i} className="bg-paper border border-line rounded-xl p-5 animate-pulse">
              <div className="h-5 bg-surface-3 rounded w-40 mb-3" />
              <div className="h-4 bg-surface-2 rounded w-full mb-2" />
              <div className="h-3 bg-surface-2 rounded w-2/3" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-paper border border-line rounded-xl p-12 text-center">
          <div className="w-14 h-14 rounded-xl grid place-items-center mx-auto mb-4" style={{ background: 'var(--surface-2)', color: 'var(--muted)' }}>
            <Zap size={28} />
          </div>
          <h3 className="text-base font-bold text-ink mb-1">{search || filterType !== 'all' ? 'No matching offers' : 'No offers yet'}</h3>
          <p className="text-sm text-muted">Create your first offer to start attracting customers</p>
        </div>
      ) : (
        <>
          <div className="card !p-0 overflow-hidden flex flex-col bg-transparent shadow-none border-none">
            <div className="overflow-auto max-h-[calc(100vh-320px)] custom-scrollbar pb-4 pr-2">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {paginated.map((o, i) => {
            const conf = getTypeConf(o.type);
            const Icon = conf.icon;
            const status = getStatusInfo(o);
            const progress = getTimelineProgress(o);

            return (
              <div
                key={(o.id || o._id)}
                className="bg-paper border border-line rounded-xl overflow-hidden transition-all duration-200 hover:border-line-strong hover:shadow-sm group"
                style={{ animation: `riseIn 0.3s ease ${i * 50}ms both` }}
              >
                <div className="p-5">
                  {/* Type badge + status */}
                  <div className="flex items-center justify-between mb-3">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold" style={{ background: conf.bg, color: conf.color }}>
                      <Icon size={13} /> {conf.label}
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold" style={{ background: status.bg, color: status.color }}>
                      {status.pulse && (
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style={{ background: status.color }} />
                          <span className="relative inline-flex rounded-full h-2 w-2" style={{ background: status.color }} />
                        </span>
                      )}
                      {!status.pulse && <span className="w-1.5 h-1.5 rounded-full" style={{ background: status.color }} />}
                      {status.label}
                    </span>
                  </div>

                  {/* Title + Discount */}
                  <h3 className="text-base font-bold text-ink mb-1">{o.title}</h3>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-sm font-bold" style={{ color: conf.color }}>{formatDiscount(o)}</span>
                    {o.maxDiscount && <span className="text-[11px] text-muted">(max ₹{o.maxDiscount})</span>}
                    {o.minPurchase > 0 && <span className="text-[11px] text-muted">• Min ₹{o.minPurchase}</span>}
                  </div>

                  {/* Description */}
                  {o.description && <p className="text-xs text-muted mb-3 leading-relaxed">{o.description}</p>}

                  {/* Timeline progress bar */}
                  <div className="mb-3">
                    <div className="flex items-center justify-between text-[10px] text-muted mb-1">
                      <span>{new Date(o.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
                      <span className="font-bold tnum">{progress}% elapsed</span>
                      <span>{new Date(o.endDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
                    </div>
                    <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--surface-3)' }}>
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{
                          width: `${progress}%`,
                          background: progress >= 100 ? 'var(--bad)' : status.pulse ? 'var(--ok)' : 'var(--accent)',
                        }}
                      />
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-end gap-1 pt-3 border-t border-line">
                    <button onClick={() => toggleActive((o.id || o._id))} className="w-8 h-8 grid place-items-center rounded-lg hover:bg-surface-2 transition-colors text-muted hover:text-ink" title={o.isActive ? 'Pause' : 'Activate'}>
                      {o.isActive ? <Pause size={14} /> : <Play size={14} />}
                    </button>
                    <button onClick={() => { setFormType(o.type); setModal({ mode: 'edit', data: o }); }} className="w-8 h-8 grid place-items-center rounded-lg hover:bg-surface-2 transition-colors text-muted hover:text-ink" title="Edit">
                      <Edit2 size={14} />
                    </button>
                    <button onClick={() => removeOffer((o.id || o._id))} className="w-8 h-8 grid place-items-center rounded-lg hover:bg-surface-2 transition-colors text-muted hover:text-bad" title="Delete">
                      <Trash2 size={14} />
                    </button>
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
        totalPages={Math.ceil(filtered.length / limit) || 1} 
        totalItems={filtered.length} 
      />
      </>
    )}

      {/* ══════════════════════════════════════════════ */}
      {/* ── Create / Edit Modal                       */}
      {/* ══════════════════════════════════════════════ */}
      {modal && createPortal(
        <div className="fixed inset-0 z-[9999] overflow-y-auto" onClick={() => setModal(null)}>
          <div className="fixed inset-0 bg-[#241B16]/50 backdrop-blur-sm" style={{ animation: 'fadeIn 0.2s ease both' }} />
          <div className="flex min-h-full items-center justify-center p-4">
            <form
              key={mockKey}
              onSubmit={handleSave}
              onClick={(e) => e.stopPropagation()}
              className="bg-paper rounded-xl w-full max-w-2xl relative border border-line animate-scale-in"
              style={{ boxShadow: '0 25px 60px -12px rgba(36,27,22,0.25)' }}
            >
              {/* Header */}
              <div className="flex items-center justify-between px-6 py-5 border-b border-line">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg grid place-items-center" style={{ background: 'var(--accent-wash)', color: 'var(--accent)' }}>
                    <Zap size={18} />
                  </div>
                  <h2 className="text-lg font-bold text-ink">{modal.mode === 'edit' ? 'Edit Offer' : 'Create Offer'}</h2>
                </div>
                <button type="button" onClick={() => setModal(null)} className="w-9 h-9 grid place-items-center rounded-lg hover:bg-surface-2 transition-colors text-muted hover:text-ink">
                  <X size={18} />
                </button>
              </div>

              <div className="p-6 space-y-5" style={{ background: 'var(--surface-2)' }}>
                {/* Type Selector — Icon Grid */}
                <div>
                  <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-2">Offer Type</label>
                  <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                    {OFFER_TYPES.map(t => {
                      const isSelected = formType === t.value;
                      return (
                        <button
                          key={t.value}
                          type="button"
                          onClick={() => setFormType(t.value)}
                          className="flex flex-col items-center gap-1 p-2.5 rounded-xl border-2 transition-all"
                          style={{
                            borderColor: isSelected ? t.color : 'var(--line)',
                            background: isSelected ? t.bg : 'var(--paper)',
                            color: isSelected ? t.color : 'var(--muted)',
                            transform: isSelected ? 'scale(1.05)' : 'scale(1)',
                          }}
                        >
                          <t.icon size={18} />
                          <span className="text-[9px] font-bold leading-tight text-center">{t.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Title + Description */}
                <div className="grid grid-cols-1 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1.5">Title *</label>
                    <input name="title" defaultValue={d.title || ''} className="form-input" required placeholder="e.g. Summer Flash Sale" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1.5">Description</label>
                    <input name="description" defaultValue={d.description || ''} className="form-input" placeholder="Shown to customers…" />
                  </div>
                </div>

                {/* Discount Config (not for pure BOGO) */}
                {showValue && (
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1.5">Discount Type</label>
                      <select name="discountType" defaultValue={d.discountType || 'percentage'} className="form-input">
                        <option value="percentage">Percentage</option>
                        <option value="flat">Flat ₹</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1.5">Value *</label>
                      <input name="discountValue" type="number" defaultValue={d.discountValue ?? ''} className="form-input" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1.5">Max Discount (₹)</label>
                      <input name="maxDiscount" type="number" defaultValue={d.maxDiscount ?? ''} className="form-input" placeholder="No cap" />
                    </div>
                  </div>
                )}

                {/* BOGO fields */}
                {formType === 'bogo' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1.5">Buy Quantity *</label>
                      <input name="buyQuantity" type="number" min="1" defaultValue={d.buyQuantity ?? 1} className="form-input" required />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1.5">Get Free Quantity *</label>
                      <input name="getQuantity" type="number" min="1" defaultValue={d.getQuantity ?? 1} className="form-input" required />
                    </div>
                  </div>
                )}

                {/* Schedule + Min Purchase */}
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1.5">Min Purchase (₹)</label>
                    <input name="minPurchase" type="number" defaultValue={d.minPurchase === 0 ? '' : (d.minPurchase ?? '')} placeholder="0" className="form-input" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1.5">Start Date *</label>
                    <input name="startDate" type="datetime-local" defaultValue={d.startDate ? d.startDate.slice(0, 16) : ''} className="form-input" required />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1.5">End Date *</label>
                    <input name="endDate" type="datetime-local" defaultValue={d.endDate ? d.endDate.slice(0, 16) : ''} className="form-input" required />
                  </div>
                </div>

                {/* Targeting Configuration */}
                {['brandDiscount', 'categoryDiscount', 'combo', 'bundle', 'flashSale', 'festival', 'bogo'].includes(formType) && (
                  <div className="grid grid-cols-1 gap-4 border border-line rounded-lg p-4" style={{ background: 'var(--paper)' }}>
                    <h3 className="text-sm font-bold text-ink flex items-center gap-2"><Target size={16} /> Select Targets</h3>
                    {['brandDiscount', 'bogo'].includes(formType) && (
                      <div>
                        <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-2">Select Brands *</label>
                        <div className="max-h-48 overflow-y-auto border border-line rounded bg-surface-2 p-2 grid grid-cols-2 gap-1">
                          {brands.map(b => (
                            <label key={b.id || b._id} className="flex items-center gap-2 text-sm p-1.5 hover:bg-surface-3 cursor-pointer rounded">
                              <input type="checkbox" name="applicableBrands" value={b.id || b._id} defaultChecked={d.applicableBrands?.includes(b.id || b._id)} className="accent-[var(--accent)]" />
                              {b.name}
                            </label>
                          ))}
                        </div>
                      </div>
                    )}
                    {['categoryDiscount', 'bogo'].includes(formType) && (
                      <div>
                        <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-2">Select Categories *</label>
                        <div className="max-h-48 overflow-y-auto border border-line rounded bg-surface-2 p-2 grid grid-cols-2 gap-1">
                          {categories.map(c => (
                            <div key={c.id || c._id} className="flex flex-col gap-1">
                              <label className="flex items-center gap-2 text-sm p-1.5 hover:bg-surface-3 cursor-pointer rounded font-bold">
                                <input type="checkbox" name="applicableCategories" value={c.id || c._id} defaultChecked={d.applicableCategories?.includes(c.id || c._id)} className="accent-[var(--accent)]" />
                                {c.name}
                              </label>
                              {c.subs?.map(s => (
                                <label key={s.id || s._id} className="flex items-center gap-2 text-sm p-1.5 ml-4 hover:bg-surface-3 cursor-pointer rounded text-muted">
                                  <input type="checkbox" name="applicableCategories" value={s.id || s._id} defaultChecked={d.applicableCategories?.includes(s.id || s._id)} className="accent-[var(--accent)]" />
                                  {s.name}
                                </label>
                              ))}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {['combo', 'bundle', 'flashSale', 'festival', 'bogo'].includes(formType) && (
                      <div>
                        <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-2">
                          Select Products {['combo', 'bundle'].includes(formType) ? '*' : '(Optional)'}
                        </label>
                        <div className="max-h-60 overflow-y-auto border border-line rounded bg-surface-2 p-2 flex flex-col gap-1">
                          {products.map(p => (
                            <label key={p.id || p._id} className="flex items-center gap-3 text-sm p-1.5 hover:bg-surface-3 cursor-pointer rounded">
                              <input type="checkbox" name={['combo', 'bundle'].includes(formType) ? 'bundleProducts' : 'applicableProducts'} value={p.id || p._id} defaultChecked={d.bundleProducts?.includes(p.id || p._id) || d.applicableProducts?.includes(p.id || p._id)} className="accent-[var(--accent)]" />
                              {p.image && <img src={p.image} alt="" className="w-8 h-8 rounded object-cover" />}
                              <span className="font-medium text-ink flex-1 truncate">{p.name}</span>
                              <span className="text-muted text-xs whitespace-nowrap">₹{p.price}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Toggles */}
                <div className="flex items-center gap-6">
                  <label className="flex items-center gap-2 text-sm text-ink cursor-pointer">
                    <input type="checkbox" name="isActive" defaultChecked={d.isActive ?? true} className="w-4 h-4 rounded accent-[var(--accent)]" />
                    <span className="font-medium">Active</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <label className="text-xs font-bold text-muted uppercase tracking-wider">Sort</label>
                    <input name="sortOrder" type="number" defaultValue={d.sortOrder === 0 ? '' : (d.sortOrder ?? '')} placeholder="0" className="form-input w-20" />
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="px-6 py-4 border-t border-line flex justify-between gap-2">
                <button type="button" onClick={handleMockData} className="btn btn-secondary text-accent" style={{ background: 'var(--accent-wash)' }}>
                  <Zap size={14} /> Mock Data
                </button>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setModal(null)} className="btn btn-secondary">Cancel</button>
                  <button type="submit" className="btn btn-primary">
                    <CheckCircle2 size={15} />
                    {modal.mode === 'edit' ? 'Update Offer' : 'Create Offer'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

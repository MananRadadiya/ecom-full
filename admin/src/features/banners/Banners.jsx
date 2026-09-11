import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Image, Plus, X, Edit2, Trash2, Pause, Play,
  GripVertical, Link2, Calendar, Eye, EyeOff,
  Upload, Layers, BarChart3, Globe, Tag, Sparkles,
  ArrowUpDown, ExternalLink, Clock, CheckCircle2, ArrowRight
} from 'lucide-react';
import toast from 'react-hot-toast';
import apiClient from '../../lib/apiClient';
import ImageUploader from '../../components/ui/ImageUploader';
import { useConfirm } from '../../context/ConfirmContext';

/* ─── Banner Type Config ─── */
const BANNER_TYPES = [
  { value: 'homepage', label: 'Homepage', icon: Globe, color: '#5B68E4', bg: '#EEEFFE', bgHover: '#E0E3FE' },
  { value: 'category', label: 'Category', icon: Layers, color: '#22A06B', bg: '#E9F8F1', bgHover: '#D4F0E4' },
  { value: 'offer', label: 'Offer', icon: Tag, color: '#E79A2B', bg: '#FFF8EB', bgHover: '#FFF0D4' },
  { value: 'popup', label: 'Popup', icon: Sparkles, color: '#D94C3D', bg: '#FDECEA', bgHover: '#FBDCD8' },
];
const getTypeConf = (t) => BANNER_TYPES.find(b => b.value === t) || BANNER_TYPES[0];

/* ─── Predefined Aspect Ratios & Type Configurations ─── */
const BANNER_TYPE_CONFIG = {
  homepage: {
    ratio: '16:9',
    aspectLabel: '16:9 Hero',
    recommendedSize: '1600×900px',
    hint: 'PNG, JPG, WebP up to 5MB. Recommended: 1600×900px (16:9)',
    description: 'Homepage Hero Slider · Prominent widescreen card with title stack & CTA',
  },
  category: {
    ratio: '16:7',
    aspectLabel: '16:7 Header',
    recommendedSize: '1600×700px',
    hint: 'PNG, JPG, WebP up to 5MB. Recommended: 1600×700px (16:7)',
    description: 'Category Header · Panoramic cover banner placed atop category listing pages',
  },
  offer: {
    ratio: '16:7',
    aspectLabel: '16:7 Deals',
    recommendedSize: '1200×525px',
    hint: 'PNG, JPG, WebP up to 5MB. Recommended: 1200×525px (16:7)',
    description: 'Special Deals & Offers · Highlighted in the storefront offers & discounts card gallery',
  },
  popup: {
    ratio: '16:9',
    aspectLabel: '16:9 Modal',
    recommendedSize: '1200×675px',
    hint: 'PNG, JPG, WebP up to 5MB. Recommended: 1200×675px (16:9)',
    description: 'Promotional Popup Modal · Presented as a focused modal overlay when visitors arrive',
  },
};

const BANNER_ASPECT_PRESETS = [
  { id: '16:9', label: '16:9', tag: 'Hero / Popup' },
  { id: '16:7', label: '16:7', tag: 'Panoramic / Deals' },
  { id: '16:10', label: '16:10', tag: 'Editorial' },
  { id: '21:9', label: '21:9', tag: 'Ultrawide' },
  { id: '4:3', label: '4:3', tag: 'Classic' },
  { id: 'free', label: 'Free', tag: 'Custom' },
];

/* ─── Animated Counter Hook ─── */
function useAnimatedCounter(target, duration = 600) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (target === 0) { setCount(0); return; }
    let start = 0;
    const step = target / (duration / 16);
    const timer = setInterval(() => {
      start += step;
      if (start >= target) { setCount(target); clearInterval(timer); }
      else setCount(Math.floor(start));
    }, 16);
    return () => clearInterval(timer);
  }, [target, duration]);
  return count;
}

/* ─── Skeleton Card ─── */
function SkeletonCard() {
  return (
    <div className="card !p-0 overflow-hidden">
      <div className="skeleton w-full" style={{ aspectRatio: '16/9' }} />
      <div className="p-4 space-y-3">
        <div className="skeleton h-4 w-3/4 rounded" />
        <div className="skeleton h-3 w-1/2 rounded" />
        <div className="flex gap-2 pt-2" style={{ borderTop: '1px solid var(--line)' }}>
          <div className="skeleton h-8 flex-1 rounded-lg" />
          <div className="skeleton h-8 w-8 rounded-lg" />
          <div className="skeleton h-8 w-8 rounded-lg" />
        </div>
      </div>
    </div>
  );
}

/* ─── Main Component ─── */
export default function Banners() {
  const confirm = useConfirm();
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('all');
  const [modal, setModal] = useState(null);
  const [saving, setSaving] = useState(false);
  const [previewBanner, setPreviewBanner] = useState(null);

  // Image Upload State
  const [bannerFiles, setBannerFiles] = useState([]);
  const [existingImage, setExistingImage] = useState('');
  const [manualUrl, setManualUrl] = useState('');
  const [uploadMode, setUploadMode] = useState('file');

  // Drag state
  const [dragId, setDragId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);

  /* ─── Data Fetching ─── */
  const fetchBanners = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/banners');
      setBanners(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      toast.error(err.message || 'Failed to load banners');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchBanners(); }, [fetchBanners]);

  /* ─── Actions ─── */
  const toggleActive = async (id) => {
    try {
      const res = await apiClient.patch(`/banners/${id}/toggle`);
      setBanners(prev => prev.map(b => (b.id || b.Id) === id ? res.data : b));
      toast.success(res.data.isActive ? 'Banner activated' : 'Banner paused');
    } catch (err) { toast.error(err.message || 'Failed to toggle'); }
  };

  const handleDelete = async (id, title) => {
    const ok = await confirm({
      title: 'Delete Banner',
      message: title
        ? `Are you sure you want to delete "${title}"? This action cannot be undone.`
        : 'Are you sure you want to delete this banner? This action cannot be undone.',
      confirmText: 'Delete Banner',
      confirmStyle: 'btn-danger',
    });
    if (!ok) return;
    try {
      await apiClient.delete(`/banners/${id}`);
      setBanners(prev => prev.filter(b => (b.id || b.Id) !== id));
      toast.success('Banner deleted');
    } catch (err) { toast.error(err.message || 'Failed to delete'); }
  };

  const openModal = (mode, data = null) => {
    setModal({ mode, data });
    const img = data?.image || '';
    setExistingImage(img);
    setManualUrl(img);
    setBannerFiles([]);
    setUploadMode('file');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const formEl = e.target;
    const fd = new FormData(formEl);

    // Attach either file or URL
    if (uploadMode === 'file') {
      if (bannerFiles.length > 0) {
        fd.set('image', bannerFiles[0]);
      } else if (existingImage) {
        fd.set('image', existingImage);
      } else {
        toast.error('Please upload an image for the banner');
        setSaving(false);
        return;
      }
    } else {
      if (!manualUrl.trim()) {
        toast.error('Please provide an image URL');
        setSaving(false);
        return;
      }
      fd.set('image', manualUrl.trim());
    }

    fd.set('isActive', formEl.elements.isActive?.checked ? 'true' : 'false');
    fd.set('sortOrder', Number(fd.get('sortOrder')) || 0);
    if (!fd.get('startDate')) fd.delete('startDate');
    if (!fd.get('endDate')) fd.delete('endDate');

    try {
      if (modal.mode === 'edit') {
        const res = await apiClient.put(`/banners/${modal.data.id || modal.data.Id}`, fd);
        setBanners(prev => prev.map(b => (b.id || b.Id) === (res.data.id || res.data.Id) ? res.data : b));
        toast.success('Banner updated');
      } else {
        const res = await apiClient.post('/banners', fd);
        setBanners(prev => [...prev, res.data]);
        toast.success('Banner created');
      }
      setModal(null);
      setBannerFiles([]);
      setExistingImage('');
      setManualUrl('');
    } catch (err) {
      toast.error(err.message || 'Failed to save banner');
    } finally {
      setSaving(false);
    }
  };

  /* ─── Drag-and-Drop Reorder ─── */
  const handleDragStart = (e, id) => {
    setDragId(id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e, id) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (id !== dragOverId) setDragOverId(id);
  };

  const handleDrop = async (e, targetId) => {
    e.preventDefault();
    setDragOverId(null);
    if (!dragId || dragId === targetId) { setDragId(null); return; }

    const reordered = [...filtered];
    const fromIdx = reordered.findIndex(b => (b.id || b.Id) === dragId);
    const toIdx = reordered.findIndex(b => (b.id || b.Id) === targetId);
    if (fromIdx === -1 || toIdx === -1) { setDragId(null); return; }

    const [moved] = reordered.splice(fromIdx, 1);
    reordered.splice(toIdx, 0, moved);

    // Optimistic update
    const updatedBanners = reordered.map((b, i) => ({ ...b, sortOrder: i }));
    setBanners(prev => {
      const otherBanners = prev.filter(b => filterType !== 'all' && b.type !== filterType);
      return [...updatedBanners, ...otherBanners];
    });

    try {
      const orderedIds = reordered.map(b => b.id || b.Id);
      await apiClient.patch('/banners/reorder', { orderedIds });
    } catch (err) {
      toast.error('Failed to reorder');
      fetchBanners();
    }
    setDragId(null);
  };

  /* ─── Computed ─── */
  const filtered = useMemo(() =>
    banners
      .filter(b => filterType === 'all' || b.type === filterType)
      .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999)),
    [banners, filterType]
  );

  const stats = useMemo(() => ({
    total: banners.length,
    active: banners.filter(b => b.isActive).length,
    homepage: banners.filter(b => b.type === 'homepage').length,
    offer: banners.filter(b => b.type === 'offer').length,
  }), [banners]);

  const filterCounts = useMemo(() => {
    const counts = { all: banners.length };
    BANNER_TYPES.forEach(t => { counts[t.value] = banners.filter(b => b.type === t.value).length; });
    return counts;
  }, [banners]);

  const animTotal = useAnimatedCounter(stats.total);
  const animActive = useAnimatedCounter(stats.active);
  const animHomepage = useAnimatedCounter(stats.homepage);
  const animOffer = useAnimatedCounter(stats.offer);

  /* ─── Render ─── */
  return (
    <div className="animate-slide-up space-y-6" style={{ maxWidth: 1280, margin: '0 auto' }}>

      {/* ═══ Header ═══ */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl grid place-items-center" style={{ background: 'linear-gradient(135deg, #5B68E4, #9B59B6)' }}>
            <Image size={20} color="#fff" />
          </div>
          <div>
            <h1 className="text-[clamp(1.4rem,2.2vw,1.75rem)]">Banners</h1>
            <p className="text-sm text-muted mt-0.5">Manage homepage and promotional banners</p>
          </div>
        </div>
        <button onClick={() => openModal('create')} className="btn btn-primary btn-sm">
          <Plus size={15} /> Add Banner
        </button>
      </div>

      {/* ═══ Stat Cards ═══ */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Banners', value: animTotal, icon: Image, iconBg: 'bg-blue-50', iconColor: 'text-blue-600' },
          { label: 'Active', value: animActive, icon: CheckCircle2, iconBg: 'bg-emerald-50', iconColor: 'text-emerald-600' },
          { label: 'Homepage', value: animHomepage, icon: Globe, iconBg: 'bg-violet-50', iconColor: 'text-violet-600' },
          { label: 'Offer Banners', value: animOffer, icon: Tag, iconBg: 'bg-amber-50', iconColor: 'text-amber-600' },
        ].map(s => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="card py-5 px-5 group hover:shadow-md transition-shadow duration-300">
              <div className="flex items-center gap-3 mb-2">
                <div className={`w-10 h-10 rounded-xl ${s.iconBg} grid place-items-center ${s.iconColor} transition-transform duration-300 group-hover:scale-110`}>
                  <Icon size={18} />
                </div>
                <span className="text-xs text-muted uppercase tracking-wider font-semibold">{s.label}</span>
              </div>
              <p className="text-2xl font-bold text-ink tnum">{s.value}</p>
            </div>
          );
        })}
      </div>

      {/* ═══ Filter Tabs ═══ */}
      <div className="flex items-center gap-2 flex-wrap">
        {[{ value: 'all', label: 'All' }, ...BANNER_TYPES].map(t => {
          const isActive = filterType === t.value;
          const count = filterCounts[t.value] || 0;
          const TypeIcon = t.icon;
          return (
            <button
              key={t.value}
              onClick={() => setFilterType(t.value)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[13px] font-semibold transition-all duration-200"
              style={{
                background: isActive ? 'var(--ink)' : 'var(--paper)',
                color: isActive ? 'var(--paper)' : 'var(--ink-2)',
                border: `1px solid ${isActive ? 'var(--ink)' : 'var(--line)'}`,
                boxShadow: isActive ? '0 2px 8px rgba(0,0,0,0.15)' : 'none',
                transform: isActive ? 'scale(1.02)' : 'scale(1)',
              }}
            >
              {TypeIcon && <TypeIcon size={14} />}
              {t.label}
              <span
                className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold"
                style={{
                  background: isActive ? 'rgba(255,255,255,0.2)' : 'var(--surface-3)',
                  color: isActive ? 'var(--paper)' : 'var(--muted)',
                }}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* ═══ Banner Grid ═══ */}
      {loading ? (
        <div className="grid gap-5" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))' }}>
          {[1, 2, 3, 4, 5, 6].map(i => <SkeletonCard key={i} />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card py-16">
          <div className="empty-state">
            <div className="w-16 h-16 rounded-2xl bg-surface-3 grid place-items-center text-line-strong mb-4 mx-auto">
              <Image size={28} />
            </div>
            <div className="empty-state-title">
              {filterType !== 'all' ? `No ${getTypeConf(filterType).label} banners` : 'No banners yet'}
            </div>
            <p className="empty-state-description mb-4">
              {filterType !== 'all'
                ? `You haven't created any ${getTypeConf(filterType).label.toLowerCase()} banners yet.`
                : 'Create your first banner to start showcasing promotions on your storefront.'}
            </p>
            <button onClick={() => openModal('create')} className="btn btn-primary btn-sm mx-auto">
              <Plus size={15} /> Create Banner
            </button>
          </div>
        </div>
      ) : (
        <div className="grid gap-5" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))' }}>
          {filtered.map(banner => (
            <BannerCard
              key={banner.id || banner.Id}
              banner={banner}
              isDragging={dragId === (banner.id || banner.Id)}
              isDragOver={dragOverId === (banner.id || banner.Id)}
              onDragStart={(e) => handleDragStart(e, banner.id || banner.Id)}
              onDragOver={(e) => handleDragOver(e, banner.id || banner.Id)}
              onDrop={(e) => handleDrop(e, banner.id || banner.Id)}
              onDragEnd={() => { setDragId(null); setDragOverId(null); }}
              onToggle={() => toggleActive(banner.id || banner.Id)}
              onPreview={() => setPreviewBanner(banner)}
              onEdit={() => openModal('edit', banner)}
              onDelete={() => handleDelete(banner.id || banner.Id, banner.title)}
            />
          ))}
        </div>
      )}

      {/* ═══ Storefront Placement Preview Modal ═══ */}
      {previewBanner && createPortal(
        <PlacementPreviewModal
          banner={previewBanner}
          onClose={() => setPreviewBanner(null)}
          onEdit={() => {
            const b = previewBanner;
            setPreviewBanner(null);
            openModal('edit', b);
          }}
        />,
        document.body
      )}

      {/* ═══ Banner Edit / Create Modal ═══ */}
      {modal && createPortal(
        <BannerModal
          modal={modal}
          saving={saving}
          uploadMode={uploadMode}
          setUploadMode={setUploadMode}
          existingImage={existingImage}
          setExistingImage={setExistingImage}
          bannerFiles={bannerFiles}
          setBannerFiles={setBannerFiles}
          manualUrl={manualUrl}
          setManualUrl={setManualUrl}
          onSave={handleSave}
          onClose={() => setModal(null)}
        />,
        document.body
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════
   Banner Card Component
   ═══════════════════════════════════════════════ */
function BannerCard({
  banner, isDragging, isDragOver,
  onDragStart, onDragOver, onDrop, onDragEnd,
  onToggle, onEdit, onDelete, onPreview
}) {
  const tc = getTypeConf(banner.type);
  const TypeIcon = tc.icon;

  // Schedule status
  const now = new Date();
  const startDate = banner.startDate ? new Date(banner.startDate) : null;
  const endDate = banner.endDate ? new Date(banner.endDate) : null;
  const isScheduled = startDate && startDate > now;
  const isExpired = endDate && endDate < now;

  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
      className="card !p-0 overflow-hidden group transition-all duration-300 hover:shadow-lg"
      style={{
        opacity: isDragging ? 0.5 : 1,
        transform: isDragOver ? 'scale(1.02)' : isDragging ? 'scale(0.97)' : 'scale(1)',
        borderColor: isDragOver ? 'var(--accent)' : undefined,
        borderWidth: isDragOver ? '2px' : undefined,
        cursor: 'grab',
      }}
    >
      {/* Image */}
      <div className="relative overflow-hidden" style={{ aspectRatio: banner.type === 'category' ? '16/7' : '16/9', background: 'var(--surface-2)' }}>
        {banner.image ? (
          <img
            src={banner.image}
            alt={banner.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            onError={e => { e.target.style.display = 'none'; }}
          />
        ) : (
          <div className="flex items-center justify-center h-full">
            <Image size={36} style={{ color: 'var(--muted)', opacity: 0.4 }} />
          </div>
        )}

        {/* Hover preview trigger */}
        <div
          onClick={(e) => { e.stopPropagation(); onPreview(); }}
          className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center cursor-pointer"
          style={{ background: 'rgba(0,0,0,0.35)', backdropFilter: 'blur(2px)' }}
        >
          <span
            className="px-3 py-1.5 rounded-xl text-xs font-bold text-white flex items-center gap-1.5 shadow-lg"
            style={{ background: 'rgba(36,27,22,0.9)' }}
          >
            <Eye size={13} /> Preview Placement
          </span>
        </div>

        {/* Gradient overlay on hover */}
        <div
          className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          style={{ background: 'linear-gradient(0deg, rgba(0,0,0,0.5) 0%, transparent 60%)' }}
        />

        {/* Drag handle */}
        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-80 transition-opacity">
          <div
            className="w-7 h-7 rounded-lg grid place-items-center backdrop-blur-md"
            style={{ background: 'rgba(255,255,255,0.25)', color: '#fff' }}
            title="Drag to reorder"
          >
            <GripVertical size={14} />
          </div>
        </div>

        {/* Badges */}
        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
          <span
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold backdrop-blur-md shadow-sm"
            style={{ background: tc.bg + 'e6', color: tc.color }}
          >
            <TypeIcon size={11} />
            {tc.label}
          </span>
          <span
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold backdrop-blur-md shadow-sm"
            style={{
              background: banner.isActive ? 'rgba(34,160,107,0.9)' : 'rgba(120,120,120,0.85)',
              color: '#fff',
            }}
          >
            {banner.isActive ? <Eye size={10} /> : <EyeOff size={10} />}
            {banner.isActive ? 'Active' : 'Inactive'}
          </span>
        </div>

        {/* Sort order pill */}
        <div
          className="absolute bottom-2.5 right-2.5 opacity-0 group-hover:opacity-100 transition-opacity"
        >
          <span
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold backdrop-blur-md"
            style={{ background: 'rgba(0,0,0,0.5)', color: '#fff' }}
          >
            <ArrowUpDown size={9} />
            #{banner.sortOrder}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        <div className="flex items-start justify-between gap-2 mb-1.5">
          <div className="min-w-0">
            <h3 className="font-semibold text-sm text-ink truncate">{banner.title}</h3>
            {banner.subtitle && (
              <p className="text-xs text-muted mt-0.5 truncate">{banner.subtitle}</p>
            )}
          </div>
        </div>

        {/* Link & Schedule Info */}
        <div className="space-y-1 mb-3">
          {banner.link && (
            <div className="flex items-center gap-1.5 text-xs text-muted">
              <Link2 size={11} className="shrink-0" />
              <span className="truncate font-mono">{banner.link}</span>
            </div>
          )}
          {(isScheduled || isExpired) && (
            <div className="flex items-center gap-1.5 text-xs">
              <Clock size={11} className="shrink-0" />
              <span className={isExpired ? 'text-bad font-medium' : 'text-muted'}>
                {isExpired ? 'Expired' : `Scheduled: ${new Date(banner.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`}
              </span>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 pt-3" style={{ borderTop: '1px solid var(--line)' }}>
          <button
            onClick={(e) => { e.stopPropagation(); onToggle(); }}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold transition-all duration-200 hover:shadow-sm"
            style={{
              background: banner.isActive ? 'var(--surface-2)' : 'var(--accent)',
              color: banner.isActive ? 'var(--ink-2)' : 'var(--paper)',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            {banner.isActive ? <Pause size={13} /> : <Play size={13} />}
            {banner.isActive ? 'Pause' : 'Activate'}
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onPreview(); }}
            className="w-9 h-9 rounded-xl grid place-items-center transition-all duration-200 hover:shadow-sm"
            style={{ background: 'var(--surface-2)', border: 'none', cursor: 'pointer', color: 'var(--ink-2)' }}
            title="Preview storefront placement"
          >
            <Eye size={14} />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onEdit(); }}
            className="w-9 h-9 rounded-xl grid place-items-center transition-all duration-200 hover:shadow-sm"
            style={{ background: 'var(--surface-2)', border: 'none', cursor: 'pointer', color: 'var(--ink-2)' }}
            title="Edit banner"
          >
            <Edit2 size={14} />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(); }}
            className="w-9 h-9 rounded-xl grid place-items-center transition-all duration-200 hover:shadow-sm"
            style={{ background: 'var(--surface-2)', border: 'none', cursor: 'pointer', color: 'var(--muted)' }}
            title="Delete banner"
            onMouseEnter={e => { e.currentTarget.style.background = 'var(--bad)'; e.currentTarget.style.color = '#fff'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'var(--surface-2)'; e.currentTarget.style.color = 'var(--muted)'; }}
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════
   Storefront Placement Preview Mockup
   ═══════════════════════════════════════════════ */
function StorefrontPlacementMockup({
  placement = 'homepage',
  title,
  subtitle,
  image,
  link,
}) {
  const fallbackImg = 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80';
  const displayImg = image || fallbackImg;
  const displayTitle = title?.trim() || 'Fresh Organic Groceries';
  const displaySubtitle = subtitle?.trim() || 'Handpicked daily harvest delivered straight to your door in 2 hours.';
  const displayLink = link?.trim() || '/shop';

  switch (placement) {
    case 'homepage':
      return (
        <div
          className="rounded-2xl overflow-hidden border shadow-sm transition-all duration-300"
          style={{ background: '#FAF7F2', borderColor: '#EBE5DC' }}
        >
          {/* Browser simulation bar */}
          <div className="flex items-center justify-between px-3 py-2 border-b" style={{ borderColor: '#EBE5DC', background: '#F4ECE3' }}>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#E57373]/70 inline-block" />
              <span className="w-2 h-2 rounded-full bg-[#FFB74D]/70 inline-block" />
              <span className="w-2 h-2 rounded-full bg-[#81C784]/70 inline-block" />
            </div>
            <div className="text-[9px] font-mono text-[#8A7C70] bg-white/70 px-2.5 py-0.5 rounded-full border border-[#EBE5DC]">
              groceryhub.com
            </div>
            <span className="text-[9px] text-[#8A7C70] font-semibold">Storefront Hero</span>
          </div>

          {/* Hero Section Container */}
          <div className="p-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-3.5 items-center">
              {/* Left text stack */}
              <div className="flex-1 space-y-2 text-left">
                <span
                  className="inline-block text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md"
                  style={{ background: '#EAE1D5', color: '#7D4F27' }}
                >
                  Groceries, done properly
                </span>
                <h3
                  className="text-sm sm:text-base font-black leading-tight text-[#241B16] line-clamp-2"
                  style={{ fontFamily: 'var(--font-display, serif)' }}
                >
                  {displayTitle}
                </h3>
                <p className="text-[11px] text-[#6B5F54] leading-relaxed line-clamp-2">
                  {displaySubtitle}
                </p>
                <div className="flex items-center gap-2 pt-0.5">
                  <div
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-[11px] font-bold text-white shadow-sm"
                    style={{ background: '#C46B2C' }}
                  >
                    Start shopping <ArrowRight size={11} />
                  </div>
                  <span className="text-[9px] text-[#8A7C70]">10,000+ items</span>
                </div>
              </div>

              {/* Right image visual */}
              <div className="w-full sm:w-44 shrink-0">
                <div
                  className="relative rounded-xl overflow-hidden shadow-md border"
                  style={{ aspectRatio: '16/9', borderColor: 'rgba(0,0,0,0.08)', background: 'var(--surface-3)' }}
                >
                  <img
                    src={displayImg}
                    alt={displayTitle}
                    className="w-full h-full object-cover"
                  />
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{ background: 'linear-gradient(180deg, transparent 60%, rgba(0,0,0,0.3) 100%)' }}
                  />
                  <span
                    className="absolute top-1.5 left-1.5 text-[8px] font-bold px-1.5 py-0.5 rounded text-white shadow-sm"
                    style={{ background: 'rgba(36,27,22,0.8)', backdropFilter: 'blur(4px)' }}
                  >
                    Hero Slider
                  </span>
                </div>
              </div>
            </div>

            {/* Slider progress dots */}
            <div className="flex items-center gap-2.5 pt-2 border-t" style={{ borderColor: '#EBE5DC' }}>
              <div className="flex items-center gap-1 text-[10px] font-bold text-[#C46B2C]">
                01
                <span className="w-6 h-1 rounded-full bg-[#C46B2C] inline-block" />
              </div>
              <span className="text-[10px] font-medium text-[#A89C90]">02</span>
              <span className="text-[10px] font-medium text-[#A89C90]">03</span>
            </div>
          </div>
        </div>
      );

    case 'category':
      return (
        <div className="rounded-2xl overflow-hidden border shadow-sm" style={{ borderColor: 'var(--line)', background: '#140F0C' }}>
          <div className="relative overflow-hidden" style={{ aspectRatio: '16/7', minHeight: '160px' }}>
            <img
              src={displayImg}
              alt={displayTitle}
              className="absolute inset-0 w-full h-full object-cover"
            />
            {/* Gradient overlay */}
            <div
              className="absolute inset-0"
              style={{
                background: 'linear-gradient(to top, rgba(20,15,12,0.95) 0%, rgba(20,15,12,0.4) 55%, rgba(20,15,12,0.7) 100%)',
              }}
            />
            {/* Content */}
            <div className="relative z-10 p-4 flex flex-col justify-between h-full space-y-3">
              <div className="flex items-center justify-between text-[11px] text-white/70">
                <div className="flex items-center gap-1">
                  <span>Home</span>
                  <span>›</span>
                  <span>Categories</span>
                  <span>›</span>
                  <span className="text-white font-medium truncate max-w-[120px]">{displayTitle}</span>
                </div>
                <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-white/20 backdrop-blur-md text-white">
                  Category Top Banner
                </span>
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-white tracking-tight drop-shadow-sm line-clamp-1">
                  {displayTitle}
                </h3>
                <p className="text-[11px] text-white/80 mt-0.5 line-clamp-2">
                  {displaySubtitle}
                </p>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-[9px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/30 text-emerald-300 border border-emerald-500/40">
                    48 Products in Stock
                  </span>
                  <span className="text-[9px] text-white/60">
                    Filtered view
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      );

    case 'offer':
      return (
        <div
          className="rounded-2xl overflow-hidden border shadow-sm"
          style={{ background: 'var(--paper)', borderColor: 'var(--line)' }}
        >
          {/* Banner visual */}
          <div className="relative overflow-hidden" style={{ aspectRatio: '16/7', background: 'var(--surface-3)' }}>
            <img
              src={displayImg}
              alt={displayTitle}
              className="w-full h-full object-cover"
            />
            <div
              className="absolute inset-0"
              style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0.1) 0%, rgba(0,0,0,0.45) 100%)' }}
            />
            <span
              className="absolute top-2.5 left-2.5 text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md text-white shadow-md flex items-center gap-1"
              style={{ background: '#E79A2B' }}
            >
              <Tag size={10} /> Special Offer
            </span>
          </div>

          {/* Details */}
          <div className="p-3.5 space-y-2">
            <div>
              <h3 className="text-sm font-bold text-ink leading-snug line-clamp-1">
                {displayTitle}
              </h3>
              <p className="text-[11px] text-muted mt-0.5 line-clamp-2">
                {displaySubtitle}
              </p>
            </div>
            <div className="flex items-center justify-between pt-2.5 border-t border-line">
              <div className="flex items-center gap-1.5">
                <span className="text-[9px] text-muted font-medium">Code:</span>
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border border-amber-500/30 bg-amber-500/10 text-amber-600">
                  SAVE30
                </span>
              </div>
              <div
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold text-white shadow-sm"
                style={{ background: 'var(--ink)' }}
              >
                Claim Deal <ArrowRight size={10} />
              </div>
            </div>
          </div>
        </div>
      );

    case 'popup':
      return (
        <div
          className="rounded-2xl p-3.5 flex items-center justify-center border shadow-inner"
          style={{ background: 'rgba(20, 15, 12, 0.7)', backdropFilter: 'blur(6px)', borderColor: 'var(--line)', minHeight: '190px' }}
        >
          {/* Floating modal */}
          <div
            className="w-full max-w-[280px] rounded-xl overflow-hidden shadow-2xl border"
            style={{ background: 'var(--paper)', borderColor: 'var(--line)' }}
          >
            <div className="relative" style={{ aspectRatio: '16/9', background: 'var(--surface-3)' }}>
              <img
                src={displayImg}
                alt={displayTitle}
                className="w-full h-full object-cover"
              />
              <div
                className="w-5 h-5 rounded-full bg-black/60 text-white grid place-items-center absolute top-1.5 right-1.5 text-[10px] font-bold cursor-pointer"
              >
                <X size={10} />
              </div>
              <span
                className="absolute top-1.5 left-1.5 text-[8px] font-bold px-1.5 py-0.5 rounded text-white shadow-sm"
                style={{ background: '#D94C3D' }}
              >
                Storefront Modal
              </span>
            </div>

            <div className="p-3 text-center space-y-1.5">
              <h3 className="text-xs sm:text-sm font-extrabold text-ink leading-tight line-clamp-1">
                {displayTitle}
              </h3>
              <p className="text-[10px] text-muted leading-relaxed line-clamp-2">
                {displaySubtitle}
              </p>
              <div
                className="w-full py-1.5 rounded-lg text-[10px] font-bold text-white shadow-sm mt-2 flex items-center justify-center gap-1 cursor-pointer"
                style={{ background: '#D94C3D' }}
              >
                Claim Offer Now <ArrowRight size={10} />
              </div>
              <p className="text-[9px] text-muted pt-0.5">
                No thanks, continue browsing
              </p>
            </div>
          </div>
        </div>
      );

    default:
      return null;
  }
}

/* ═══════════════════════════════════════════════
   Standalone Placement Preview Modal (From Cards)
   ═══════════════════════════════════════════════ */
function PlacementPreviewModal({ banner, onClose, onEdit }) {
  const [activeTab, setActiveTab] = useState(banner.type || 'homepage');
  const tc = getTypeConf(activeTab);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-slide-up"
      style={{ background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(8px)', zIndex: 1000 }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl rounded-2xl overflow-hidden shadow-2xl flex flex-col"
        style={{ background: 'var(--paper)', border: '1px solid var(--line)', maxHeight: '90vh' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-line">
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-xl grid place-items-center"
              style={{ background: 'linear-gradient(135deg, #5B68E4, #9B59B6)' }}
            >
              <Eye size={16} color="#fff" />
            </div>
            <div>
              <h2 className="font-bold text-base text-ink">Storefront Placement Preview</h2>
              <p className="text-xs text-muted">Previewing &ldquo;{banner.title}&rdquo; across storefront sections</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg grid place-items-center text-muted hover:text-ink transition-colors hover:bg-surface-2"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tab switcher */}
        <div className="px-6 py-3 border-b border-line bg-surface-1 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-surface-2 border border-line">
            {BANNER_TYPES.map((t) => {
              const Icon = t.icon;
              const isActive = activeTab === t.value;
              return (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setActiveTab(t.value)}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all"
                  style={{
                    background: isActive ? t.bg : 'transparent',
                    color: isActive ? t.color : 'var(--muted)',
                    border: isActive ? `1px solid ${t.color}33` : '1px solid transparent',
                  }}
                >
                  <Icon size={13} />
                  {t.label}
                  {banner.type === t.value && (
                    <span className="text-[9px] px-1.5 py-0.5 rounded-full font-extrabold bg-ink/10">Assigned</span>
                  )}
                </button>
              );
            })}
          </div>

          <button
            onClick={onEdit}
            className="btn btn-secondary btn-sm gap-1.5 text-xs font-semibold"
          >
            <Edit2 size={13} /> Edit Banner
          </button>
        </div>

        {/* Mockup Preview Area */}
        <div className="p-6 overflow-y-auto flex-1 space-y-3">
          <StorefrontPlacementMockup
            placement={activeTab}
            title={banner.title}
            subtitle={banner.subtitle}
            image={banner.image}
            link={banner.link}
          />
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════
   Banner Modal Component (With Real-Time Previews)
   ═══════════════════════════════════════════════ */
function BannerModal({
  modal, saving, uploadMode, setUploadMode,
  existingImage, setExistingImage,
  bannerFiles, setBannerFiles,
  manualUrl, setManualUrl,
  onSave, onClose
}) {
  const isEdit = modal.mode === 'edit';
  const backdropRef = useRef(null);

  // Controlled form state for live preview reactivity
  const [title, setTitle] = useState(modal.data?.title || '');
  const [subtitle, setSubtitle] = useState(modal.data?.subtitle || '');
  const [type, setType] = useState(modal.data?.type || 'homepage');
  const [sortOrder, setSortOrder] = useState(modal.data?.sortOrder ?? '');
  const [link, setLink] = useState(modal.data?.link || '');
  const [startDate, setStartDate] = useState(modal.data?.startDate ? modal.data.startDate.slice(0, 16) : '');
  const [endDate, setEndDate] = useState(modal.data?.endDate ? modal.data.endDate.slice(0, 16) : '');
  const [isActive, setIsActive] = useState(modal.data?.isActive !== false);

  // Active placement preview tab (synced with type by default)
  const [previewPlacement, setPreviewPlacement] = useState(modal.data?.type || 'homepage');
  const [selectedAspect, setSelectedAspect] = useState(() => BANNER_TYPE_CONFIG[modal.data?.type || 'homepage']?.ratio || '16:9');

  const handleTypeChange = (newType) => {
    setType(newType);
    setPreviewPlacement(newType);
    if (BANNER_TYPE_CONFIG[newType]?.ratio) {
      setSelectedAspect(BANNER_TYPE_CONFIG[newType].ratio);
    }
  };

  const handlePlacementTabChange = (newPlacement) => {
    setPreviewPlacement(newPlacement);
    setType(newPlacement);
    if (BANNER_TYPE_CONFIG[newPlacement]?.ratio) {
      setSelectedAspect(BANNER_TYPE_CONFIG[newPlacement].ratio);
    }
  };

  const previewImgSrc = useMemo(() => {
    if (uploadMode === 'file') {
      if (bannerFiles.length > 0) return URL.createObjectURL(bannerFiles[0]);
      if (existingImage) return existingImage;
    } else {
      if (manualUrl) return manualUrl;
    }
    return '';
  }, [uploadMode, bannerFiles, existingImage, manualUrl]);

  return (
    <div
      ref={backdropRef}
      onClick={(e) => { if (e.target === backdropRef.current) onClose(); }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-slide-up"
      style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)', zIndex: 1000 }}
    >
      <div
        className="w-full max-w-5xl rounded-2xl overflow-hidden shadow-2xl flex flex-col"
        style={{ background: 'var(--paper)', border: '1px solid var(--line)', maxHeight: '92vh' }}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 shrink-0 border-b border-line">
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-xl grid place-items-center"
              style={{ background: 'linear-gradient(135deg, #5B68E4, #9B59B6)' }}
            >
              <Image size={16} color="#fff" />
            </div>
            <div>
              <h2 className="font-bold text-base text-ink">{isEdit ? 'Edit Banner' : 'Create Banner'}</h2>
              <p className="text-xs text-muted">{isEdit ? 'Update details with live storefront placement preview' : 'Add promotional banner with live placement preview'}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg grid place-items-center text-muted hover:text-ink transition-colors hover:bg-surface-2"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body: 2 Columns */}
        <form onSubmit={onSave} className="overflow-y-auto custom-scrollbar flex-1">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-0">
            {/* Left Column: Form Controls (7 cols) */}
            <div className="lg:col-span-7 p-6 space-y-5 border-b lg:border-b-0 lg:border-r border-line">
              {/* ─── Image Upload Section ─── */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="form-label">Banner Image <span className="text-bad">*</span></label>
                  <div className="flex items-center gap-0.5 p-0.5 rounded-lg" style={{ background: 'var(--surface-2)', border: '1px solid var(--line)' }}>
                    <button
                      type="button"
                      onClick={() => setUploadMode('file')}
                      className="px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all"
                      style={{
                        background: uploadMode === 'file' ? 'var(--ink)' : 'transparent',
                        color: uploadMode === 'file' ? 'var(--paper)' : 'var(--muted)',
                        border: 'none', cursor: 'pointer',
                      }}
                    >
                      <Upload size={12} /> Upload
                    </button>
                    <button
                      type="button"
                      onClick={() => setUploadMode('url')}
                      className="px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all"
                      style={{
                        background: uploadMode === 'url' ? 'var(--ink)' : 'transparent',
                        color: uploadMode === 'url' ? 'var(--paper)' : 'var(--muted)',
                        border: 'none', cursor: 'pointer',
                      }}
                    >
                      <Link2 size={12} /> URL
                    </button>
                  </div>
                </div>

                {/* Predefined Aspect Ratio Selector */}
                <div className="mb-3 p-3 rounded-xl border border-line bg-surface-2/60 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-ink flex items-center gap-1.5">
                      <Sparkles size={13} className="text-accent" /> Aspect Ratio
                    </span>
                    <span className="text-[10px] font-bold text-accent bg-accent/10 px-2 py-0.5 rounded-full border border-accent/20">
                      Recommended: {BANNER_TYPE_CONFIG[type]?.aspectLabel}
                    </span>
                  </div>
                  <div className="grid grid-cols-6 gap-1.5">
                    {BANNER_ASPECT_PRESETS.map((p) => {
                      const isSelected = selectedAspect === p.id;
                      const isRecommended = BANNER_TYPE_CONFIG[type]?.ratio === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setSelectedAspect(p.id)}
                          className="py-1 px-1 rounded-lg text-center transition-all flex flex-col items-center justify-center relative cursor-pointer"
                          style={{
                            background: isSelected ? 'var(--ink)' : 'var(--paper)',
                            color: isSelected ? 'var(--paper)' : 'var(--ink)',
                            border: isSelected ? '1.5px solid var(--ink)' : (isRecommended ? '1.5px solid var(--accent)' : '1px solid var(--line)'),
                            boxShadow: isSelected ? '0 2px 6px rgba(0,0,0,0.1)' : 'none',
                          }}
                        >
                          <span className="text-[11px] font-bold leading-tight">{p.label}</span>
                          <span className="text-[8px] opacity-75 truncate max-w-full">{p.tag}</span>
                          {isRecommended && !isSelected && (
                            <span className="w-1.5 h-1.5 rounded-full bg-accent absolute top-1 right-1" title="Recommended for this placement" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[11px] text-muted flex items-center gap-1 pt-0.5">
                    <Clock size={11} className="shrink-0" />
                    <span>{BANNER_TYPE_CONFIG[type]?.hint}</span>
                  </p>
                </div>

                {uploadMode === 'file' ? (
                  <ImageUploader
                    images={existingImage ? [existingImage] : []}
                    onChange={(imgs) => setExistingImage(imgs[0] || '')}
                    newFiles={bannerFiles}
                    onFilesChange={(files) => setBannerFiles(files)}
                    multiple={false}
                    maxFiles={1}
                    aspectRatio={selectedAspect}
                    label="Upload banner photo"
                    hint={BANNER_TYPE_CONFIG[type]?.hint || 'PNG, JPG, WebP up to 5MB'}
                    previewType={type}
                    previewContext={{
                      title,
                      subtitle,
                      type,
                      link,
                    }}
                  />
                ) : (
                  <div className="space-y-2.5">
                    <input
                      name="image"
                      value={manualUrl}
                      placeholder="https://images.unsplash.com/... or Cloudinary URL"
                      onChange={(e) => setManualUrl(e.target.value)}
                      className="form-input w-full"
                    />
                    {manualUrl && (
                      <div className="rounded-xl overflow-hidden" style={{ aspectRatio: selectedAspect === 'free' ? '16/9' : selectedAspect.replace(':', '/'), border: '1px solid var(--line)', background: 'var(--surface-2)' }}>
                        <img
                          src={manualUrl}
                          alt="preview"
                          className="w-full h-full object-cover"
                          onError={() => toast.error('Failed to load image preview from URL')}
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* ─── Title & Subtitle ─── */}
              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label className="form-label">Title <span className="text-bad">*</span></label>
                  <input
                    name="title"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Summer Sale 2026"
                    className="form-input w-full"
                  />
                </div>
                <div>
                  <label className="form-label">Subtitle</label>
                  <input
                    name="subtitle"
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder="Short description (optional)"
                    className="form-input w-full"
                  />
                </div>
              </div>

              {/* ─── Type & Sort Order ─── */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Type (Placement)</label>
                  <select
                    name="type"
                    value={type}
                    onChange={(e) => handleTypeChange(e.target.value)}
                    className="form-input w-full font-semibold"
                  >
                    {BANNER_TYPES.map(t => (
                      <option key={t.value} value={t.value}>
                        {t.label} ({t.value === 'homepage' ? 'Hero Slider' : t.value === 'category' ? 'Header' : t.value === 'offer' ? 'Deals' : 'Popup'})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="form-label">Sort Order</label>
                  <input
                    type="number"
                    name="sortOrder"
                    min="0"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value)}
                    placeholder="Auto (0, 1, 2...)"
                    className="form-input w-full"
                  />
                </div>
              </div>

              {/* ─── Link URL ─── */}
              <div>
                <label className="form-label">Link URL</label>
                <div className="relative">
                  <ExternalLink size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                  <input
                    name="link"
                    value={link}
                    onChange={(e) => setLink(e.target.value)}
                    placeholder="https://... or /category/fruits"
                    className="form-input w-full"
                    style={{ paddingLeft: '2.25rem' }}
                  />
                </div>
              </div>

              {/* ─── Schedule ─── */}
              <div>
                <label className="form-label flex items-center gap-1.5">
                  <Calendar size={13} /> Schedule (Optional)
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] text-muted font-medium mb-1 block">Start Date</label>
                    <input
                      type="datetime-local"
                      name="startDate"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="form-input w-full text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-muted font-medium mb-1 block">End Date</label>
                    <input
                      type="datetime-local"
                      name="endDate"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="form-input w-full text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* ─── Active Toggle ─── */}
              <label className="flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-colors hover:bg-surface-2" style={{ border: '1px solid var(--line)' }}>
                <input
                  type="checkbox"
                  name="isActive"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#5B68E4]"
                />
                <div>
                  <span className="text-sm font-semibold text-ink">Active</span>
                  <p className="text-xs text-muted mt-0.5">Banner will be visible on the storefront when active</p>
                </div>
              </label>
            </div>

            {/* Right Column: Storefront Live Preview (5 cols) */}
            <div className="lg:col-span-5 p-6 bg-surface-1/40 flex flex-col gap-3.5 lg:sticky lg:top-0 lg:self-start lg:max-h-[80vh] lg:overflow-y-auto custom-scrollbar">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Eye size={15} className="text-accent" />
                  <span className="text-xs font-bold uppercase tracking-wider text-ink">
                    Storefront Live Preview
                  </span>
                </div>
                <span className="text-[10px] font-semibold text-muted bg-surface-2 px-2 py-0.5 rounded-full border border-line">
                  Real-time
                </span>
              </div>

              {/* Placement switcher tabs */}
              <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-surface-2 border border-line">
                {BANNER_TYPES.map((t) => {
                  const Icon = t.icon;
                  const isSelected = previewPlacement === t.value;
                  return (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => handlePlacementTabChange(t.value)}
                      className="py-1.5 px-1 rounded-lg text-[11px] font-bold flex flex-col items-center gap-1 transition-all"
                      style={{
                        background: isSelected ? t.bg : 'transparent',
                        color: isSelected ? t.color : 'var(--muted)',
                        border: isSelected ? `1px solid ${t.color}33` : '1px solid transparent',
                      }}
                    >
                      <Icon size={12} />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Placement explanation note */}
              <div className="p-2.5 rounded-xl border border-line bg-surface-2/60 text-[11px] text-muted flex items-start gap-2">
                <Sparkles size={13} className="text-accent shrink-0 mt-0.5" />
                <span>
                  {previewPlacement === 'homepage' && 'Homepage Hero Slider (16:9) · High-impact visual card next to title stack with smooth slide indicators.'}
                  {previewPlacement === 'category' && 'Category Header (16:7) · Panoramic cover banner placed atop category listing pages.'}
                  {previewPlacement === 'offer' && 'Special Deals & Offers (16:7) · Highlighted in the storefront offers & discounts card gallery.'}
                  {previewPlacement === 'popup' && 'Promotional Popup Modal (16:9) · Presented as a focused modal overlay when visitors arrive.'}
                </span>
              </div>

              {/* Live Mockup */}
              <div className="flex-1 flex flex-col justify-center">
                <StorefrontPlacementMockup
                  placement={previewPlacement}
                  title={title}
                  subtitle={subtitle}
                  image={previewImgSrc}
                  link={link}
                />
              </div>
            </div>
          </div>

          {/* Modal Footer */}
          <div className="flex gap-3 px-6 py-4 shrink-0 border-t border-line bg-surface-1">
            <button
              type="button"
              onClick={onClose}
              className="btn btn-secondary flex-1"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn btn-primary flex-1"
              style={{
                background: saving ? 'var(--muted)' : 'linear-gradient(135deg, #5B68E4, #9B59B6)',
                cursor: saving ? 'not-allowed' : 'pointer',
              }}
            >
              {saving ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: 'rgba(255,255,255,0.4)', borderTopColor: 'transparent' }} />
                  Saving...
                </span>
              ) : (
                isEdit ? 'Update Banner' : 'Create Banner'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

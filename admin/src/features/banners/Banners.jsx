import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Image, Plus, X, Edit2, Trash2, Pause, Play, GripVertical, ExternalLink, Calendar, Tag, Link2, ChevronLeft, ChevronRight, Eye, Layers } from 'lucide-react';
import toast from 'react-hot-toast';
import apiClient from '../../lib/apiClient';

const BANNER_TYPES = [
  { value: 'homepage', label: 'Homepage', color: '#5B68E4', bg: '#EEEFFE' },
  { value: 'category', label: 'Category', color: '#22A06B', bg: '#E9F8F1' },
  { value: 'offer', label: 'Offer', color: '#E79A2B', bg: '#FFF8EB' },
  { value: 'popup', label: 'Popup', color: '#D94C3D', bg: '#FDECEA' },
];
const getTypeConf = (t) => BANNER_TYPES.find(b => b.value === t) || BANNER_TYPES[0];

export default function Banners() {
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('all');
  const [modal, setModal] = useState(null);
  const [saving, setSaving] = useState(false);
  const [imagePreview, setImagePreview] = useState('');

  const fetchBanners = useCallback(async () => {
    setLoading(true);
    try {
      const params = filterType !== 'all' ? { type: filterType } : {};
      const res = await apiClient.get('/banners', params);
      setBanners(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      toast.error(err.message || 'Failed to load banners');
    } finally {
      setLoading(false);
    }
  }, [filterType]);

  useEffect(() => { fetchBanners(); }, [fetchBanners]);

  const toggleActive = async (id) => {
    try {
      const res = await apiClient.patch(`/banners/${id}/toggle`);
      setBanners(prev => prev.map(b => (b.id || b._id) === id ? res.data : b));
      toast.success(res.data.isActive ? 'Banner activated' : 'Banner deactivated');
    } catch (err) { toast.error(err.message || 'Failed to toggle'); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this banner?')) return;
    try {
      await apiClient.delete(`/banners/${id}`);
      setBanners(prev => prev.filter(b => (b.id || b._id) !== id));
      toast.success('Banner deleted');
    } catch (err) { toast.error(err.message || 'Failed to delete'); }
  };

  const openModal = (mode, data = null) => {
    setModal({ mode, data });
    setImagePreview(data?.image || '');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const fd = new FormData(e.target);
    const body = {
      title: fd.get('title'),
      subtitle: fd.get('subtitle'),
      image: fd.get('image'),
      type: fd.get('type'),
      link: fd.get('link'),
      sortOrder: Number(fd.get('sortOrder')) || 0,
      isActive: fd.get('isActive') === 'on',
      startDate: fd.get('startDate') || null,
      endDate: fd.get('endDate') || null,
    };
    try {
      if (modal.mode === 'edit') {
        const res = await apiClient.put(`/banners/${modal.data.id || modal.data._id}`, body);
        setBanners(prev => prev.map(b => (b.id || b._id) === (res.data.id || res.data._id) ? res.data : b));
        toast.success('Banner updated');
      } else {
        const res = await apiClient.post('/banners', body);
        setBanners(prev => [...prev, res.data]);
        toast.success('Banner created');
      }
      setModal(null);
    } catch (err) { toast.error(err.message || 'Failed to save'); }
    finally { setSaving(false); }
  };

  const filtered = banners.filter(b => filterType === 'all' || b.type === filterType);
  const stats = {
    total: banners.length,
    active: banners.filter(b => b.isActive).length,
    homepage: banners.filter(b => b.type === 'homepage').length,
    offer: banners.filter(b => b.type === 'offer').length,
  };

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'var(--ink)' }}>
            <Image size={20} color="#fff" />
          </div>
          <div>
            <h1 className="text-xl font-bold" style={{ color: 'var(--ink-1)' }}>Banners</h1>
            <p className="text-sm" style={{ color: 'var(--ink-3)' }}>Manage homepage and promotional banners</p>
          </div>
        </div>
        <button onClick={() => openModal('create')} className="btn-primary flex items-center gap-2 px-4 py-2 rounded-xl font-medium text-sm" style={{ background: 'var(--ink)', color: '#fff', border: 'none', cursor: 'pointer' }}>
          <Plus size={16} /> Add Banner
        </button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 mb-6" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(140px,1fr))' }}>
        {[
          { label: 'Total Banners', value: stats.total },
          { label: 'Active', value: stats.active },
          { label: 'Homepage', value: stats.homepage },
          { label: 'Offer Banners', value: stats.offer },
        ].map(s => (
          <div key={s.label} className="rounded-xl p-4" style={{ background: 'var(--bg-card)', border: '1px solid var(--line)' }}>
            <div className="text-2xl font-bold" style={{ color: 'var(--ink)' }}>{s.value}</div>
            <div className="text-xs mt-1" style={{ color: 'var(--ink-3)' }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 flex-wrap mb-5">
        {['all', ...BANNER_TYPES.map(t => t.value)].map(t => (
          <button key={t} onClick={() => setFilterType(t)} className="px-4 py-1.5 rounded-full text-sm font-medium transition-all" style={{
            background: filterType === t ? 'var(--ink)' : 'var(--bg-card)',
            color: filterType === t ? '#fff' : 'var(--ink-2)',
            border: `1px solid ${filterType === t ? 'var(--ink)' : 'var(--line)'}`,
            cursor: 'pointer',
          }}>
            {t === 'all' ? 'All' : getTypeConf(t).label}
          </button>
        ))}
      </div>

      {/* Banner Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-20"><div className="w-8 h-8 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: 'var(--line-strong)', borderTopColor: 'transparent' }} /></div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20" style={{ color: 'var(--ink-3)' }}>
          <Image size={40} className="mx-auto mb-3 opacity-30" />
          <p>No banners yet. Create your first banner!</p>
        </div>
      ) : (
        <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(320px,1fr))' }}>
          {filtered.map(banner => {
            const tc = getTypeConf(banner.type);
            return (
              <div key={banner.id || banner._id} className="rounded-2xl overflow-hidden" style={{ background: 'var(--bg-card)', border: '1px solid var(--line)' }}>
                {/* Banner Image */}
                <div className="relative aspect-[2.5/1] bg-gradient-to-br" style={{ background: 'var(--bg-hover)' }}>
                  {banner.image ? (
                    <img src={banner.image} alt={banner.title} className="w-full h-full object-cover" onError={e => { e.target.style.display = 'none'; }} />
                  ) : (
                    <div className="flex items-center justify-center h-full"><Image size={32} style={{ color: 'var(--ink-4)' }} /></div>
                  )}
                  {/* Status badge */}
                  <div className="absolute top-2 left-2 flex gap-1.5">
                    <span className="px-2 py-0.5 rounded-full text-xs font-medium" style={{ background: tc.bg, color: tc.color }}>{tc.label}</span>
                    <span className="px-2 py-0.5 rounded-full text-xs font-medium" style={{ background: banner.isActive ? '#E9F8F1' : '#F5F5F5', color: banner.isActive ? '#22A06B' : 'var(--ink-3)' }}>{banner.isActive ? 'Active' : 'Inactive'}</span>
                  </div>
                </div>

                <div className="p-4">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <h3 className="font-semibold text-sm" style={{ color: 'var(--ink-1)' }}>{banner.title}</h3>
                      {banner.subtitle && <p className="text-xs mt-0.5" style={{ color: 'var(--ink-3)' }}>{banner.subtitle}</p>}
                    </div>
                    <span className="text-xs font-mono" style={{ color: 'var(--ink-4)' }}>#{banner.sortOrder}</span>
                  </div>

                  {banner.link && (
                    <div className="flex items-center gap-1 mb-3 text-xs" style={{ color: 'var(--ink-3)' }}>
                      <Link2 size={11} />
                      <span className="truncate">{banner.link}</span>
                    </div>
                  )}

                  <div className="flex items-center gap-2 pt-2" style={{ borderTop: '1px solid var(--line)' }}>
                    <button onClick={() => toggleActive(banner.id || banner._id)} className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition-all" style={{ background: 'var(--bg-hover)', color: 'var(--ink-2)', border: 'none', cursor: 'pointer' }}>
                      {banner.isActive ? <Pause size={12} /> : <Play size={12} />}
                      {banner.isActive ? 'Pause' : 'Activate'}
                    </button>
                    <button onClick={() => openModal('edit', banner)} className="p-1.5 rounded-lg transition-colors" style={{ background: 'var(--bg-hover)', border: 'none', cursor: 'pointer', color: 'var(--ink-2)' }}>
                      <Edit2 size={14} />
                    </button>
                    <button onClick={() => handleDelete(banner.id || banner._id)} className="p-1.5 rounded-lg transition-colors" style={{ background: 'var(--surface-2)', border: 'none', cursor: 'pointer', color: 'var(--muted)' }}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      {modal && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}>
          <div className="w-full max-w-lg rounded-2xl overflow-hidden" style={{ background: 'var(--bg-card)', border: '1px solid var(--line)', maxHeight: '90vh', overflowY: 'auto' }}>
            <div className="flex items-center justify-between p-5" style={{ borderBottom: '1px solid var(--line)' }}>
              <h2 className="font-bold text-lg" style={{ color: 'var(--ink-1)' }}>{modal.mode === 'edit' ? 'Edit Banner' : 'Create Banner'}</h2>
              <button onClick={() => setModal(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-3)' }}><X size={20} /></button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-4">
              {/* Image Preview */}
              {imagePreview && (
                <div className="rounded-xl overflow-hidden aspect-[2.5/1]">
                  <img src={imagePreview} alt="preview" className="w-full h-full object-cover" onError={() => setImagePreview('')} />
                </div>
              )}

              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label className="text-xs font-medium mb-1 block" style={{ color: 'var(--ink-2)' }}>Image URL *</label>
                  <input name="image" required defaultValue={modal.data?.image || ''} placeholder="https://res.cloudinary.com/..." onChange={e => setImagePreview(e.target.value)} className="w-full px-3 py-2 rounded-xl text-sm" style={{ background: 'var(--bg-hover)', border: '1px solid var(--line)', color: 'var(--ink-1)', outline: 'none' }} />
                </div>
                <div>
                  <label className="text-xs font-medium mb-1 block" style={{ color: 'var(--ink-2)' }}>Title *</label>
                  <input name="title" required defaultValue={modal.data?.title || ''} placeholder="Banner title" className="w-full px-3 py-2 rounded-xl text-sm" style={{ background: 'var(--bg-hover)', border: '1px solid var(--line)', color: 'var(--ink-1)', outline: 'none' }} />
                </div>
                <div>
                  <label className="text-xs font-medium mb-1 block" style={{ color: 'var(--ink-2)' }}>Subtitle</label>
                  <input name="subtitle" defaultValue={modal.data?.subtitle || ''} placeholder="Optional subtitle" className="w-full px-3 py-2 rounded-xl text-sm" style={{ background: 'var(--bg-hover)', border: '1px solid var(--line)', color: 'var(--ink-1)', outline: 'none' }} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium mb-1 block" style={{ color: 'var(--ink-2)' }}>Type</label>
                    <select name="type" defaultValue={modal.data?.type || 'homepage'} className="w-full px-3 py-2 rounded-xl text-sm" style={{ background: 'var(--bg-hover)', border: '1px solid var(--line)', color: 'var(--ink-1)', outline: 'none' }}>
                      {BANNER_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium mb-1 block" style={{ color: 'var(--ink-2)' }}>Sort Order</label>
                    <input type="number" name="sortOrder" min="0" defaultValue={modal.data?.sortOrder === 0 ? '' : (modal.data?.sortOrder ?? '')} placeholder="0" className="w-full px-3 py-2 rounded-xl text-sm" style={{ background: 'var(--bg-hover)', border: '1px solid var(--line)', color: 'var(--ink-1)', outline: 'none' }} />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium mb-1 block" style={{ color: 'var(--ink-2)' }}>Link URL</label>
                  <input name="link" defaultValue={modal.data?.link || ''} placeholder="https://... or /products/xyz" className="w-full px-3 py-2 rounded-xl text-sm" style={{ background: 'var(--bg-hover)', border: '1px solid var(--line)', color: 'var(--ink-1)', outline: 'none' }} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium mb-1 block" style={{ color: 'var(--ink-2)' }}>Start Date</label>
                    <input type="datetime-local" name="startDate" defaultValue={modal.data?.startDate ? modal.data.startDate.slice(0,16) : ''} className="w-full px-3 py-2 rounded-xl text-sm" style={{ background: 'var(--bg-hover)', border: '1px solid var(--line)', color: 'var(--ink-1)', outline: 'none' }} />
                  </div>
                  <div>
                    <label className="text-xs font-medium mb-1 block" style={{ color: 'var(--ink-2)' }}>End Date</label>
                    <input type="datetime-local" name="endDate" defaultValue={modal.data?.endDate ? modal.data.endDate.slice(0,16) : ''} className="w-full px-3 py-2 rounded-xl text-sm" style={{ background: 'var(--bg-hover)', border: '1px solid var(--line)', color: 'var(--ink-1)', outline: 'none' }} />
                  </div>
                </div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" name="isActive" defaultChecked={modal.data?.isActive !== false} className="w-4 h-4 rounded" />
                  <span className="text-sm" style={{ color: 'var(--ink-2)' }}>Active</span>
                </label>
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setModal(null)} className="flex-1 py-2.5 rounded-xl text-sm font-medium" style={{ background: 'var(--bg-hover)', color: 'var(--ink-2)', border: '1px solid var(--line)', cursor: 'pointer' }}>Cancel</button>
                <button type="submit" disabled={saving} className="flex-1 py-2.5 rounded-xl text-sm font-medium text-white" style={{ background: saving ? 'var(--ink-4)' : 'linear-gradient(135deg,#5B68E4,#9B59B6)', border: 'none', cursor: saving ? 'not-allowed' : 'pointer' }}>
                  {saving ? 'Saving...' : modal.mode === 'edit' ? 'Update Banner' : 'Create Banner'}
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

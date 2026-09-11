import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { FileText, Plus, X, Edit2, Trash2, Globe, EyeOff, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import apiClient from '../../lib/apiClient';
import { useConfirm } from '../../context/ConfirmContext';

export default function CmsPages() {
  const confirm = useConfirm();
  const [pages, setPages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchPages = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/cms');
      setPages(res.data.pages || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load CMS pages');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchPages(); }, [fetchPages]);

  const toggleActive = async (id) => {
    try {
      const page = pages.find(p => (p.id || p._id) === id);
      const res = await apiClient.patch(`/cms/${id}/toggle`);
      setPages(prev => prev.map(p => (p.id || p._id) === id ? res.data : p));
      toast.success(res.data.isActive ? 'Page published' : 'Page unpublished');
    } catch (err) { toast.error(err.message || 'Failed to toggle'); }
  };

  const handleDelete = async (id, title) => {
    const pageTitle = title || pages.find(p => (p.id || p._id) === id)?.title;
    const ok = await confirm({
      title: 'Delete CMS Page',
      message: pageTitle
        ? `Are you sure you want to delete "${pageTitle}"? This cannot be undone.`
        : 'Are you sure you want to delete this CMS page? This cannot be undone.',
      confirmText: 'Delete Page',
      confirmStyle: 'btn-danger',
    });
    if (!ok) return;
    try {
      await apiClient.delete(`/cms/${id}`);
      setPages(prev => prev.filter(p => (p.id || p._id) !== id));
      toast.success('Page deleted');
    } catch (err) { toast.error(err.message || 'Failed to delete'); }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const fd = new FormData(e.target);
    const body = {
      title: fd.get('title'),
      slug: fd.get('slug'),
      content: fd.get('content'),
      metaTitle: fd.get('metaTitle'),
      metaDescription: fd.get('metaDescription'),
      sortOrder: Number(fd.get('sortOrder')) || 0,
      isActive: fd.get('isActive') === 'on',
    };
    try {
      if (modal.mode === 'edit') {
        const res = await apiClient.put(`/cms/${modal.data.id || modal.data._id}`, body);
        setPages(prev => prev.map(p => (p.id || p._id) === (res.data.id || res.data._id) ? res.data : p));
        toast.success('Page updated');
      } else {
        const res = await apiClient.post('/cms', body);
        setPages(prev => [...prev, res.data]);
        toast.success('Page created');
      }
      setModal(null);
    } catch (err) { toast.error(err.message || 'Failed to save'); }
    finally { setSaving(false); }
  };

  const filtered = pages.filter(p =>
    p.title.toLowerCase().includes(search.toLowerCase()) ||
    p.slug.toLowerCase().includes(search.toLowerCase())
  );

  const slugify = (str) => str.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  return (
    <div style={{ maxWidth: 1000, margin: '0 auto' }}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'var(--ink)' }}>
            <FileText size={20} color="#fff" />
          </div>
          <div>
            <h1 className="text-xl font-bold" style={{ color: 'var(--ink)' }}>CMS Pages</h1>
            <p className="text-sm" style={{ color: 'var(--muted)' }}>About, Privacy Policy, Terms & Conditions, etc.</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted)' }} />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search pages..." className="pl-8 pr-3 py-2 rounded-xl text-sm" style={{ background: 'var(--surface-2)', border: '1px solid var(--line)', color: 'var(--ink)', outline: 'none', width: 200 }} />
          </div>
          <button onClick={() => setModal({ mode: 'create', data: null })} className="flex items-center gap-2 px-4 py-2 rounded-xl font-medium text-sm" style={{ background: 'var(--ink)', color: '#fff', border: 'none', cursor: 'pointer' }}>
            <Plus size={16} /> New Page
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 mb-6" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(130px,1fr))' }}>
        {[
          { label: 'Total Pages', value: pages.length },
          { label: 'Published', value: pages.filter(p => p.isActive).length },
          { label: 'Drafts', value: pages.filter(p => !p.isActive).length },
        ].map(s => (
          <div key={s.label} className="rounded-xl p-4" style={{ background: 'var(--paper)', border: '1px solid var(--line)' }}>
            <div className="text-2xl font-bold" style={{ color: 'var(--ink)' }}>{s.value}</div>
            <div className="text-xs mt-1" style={{ color: 'var(--muted)' }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Pages List */}
      {loading ? (
        <div className="flex items-center justify-center py-20"><div className="w-8 h-8 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: 'var(--line-strong)', borderTopColor: 'transparent' }} /></div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20" style={{ color: 'var(--muted)' }}>
          <FileText size={40} className="mx-auto mb-3 opacity-30" />
          <p>{search ? 'No matching pages' : 'No CMS pages yet'}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(page => (
            <div key={page.id || page._id} className="flex items-center gap-4 p-4 rounded-2xl" style={{ background: 'var(--paper)', border: '1px solid var(--line)' }}>
              <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: 'var(--surface-2)' }}>
                {page.isActive ? <Globe size={16} style={{ color: 'var(--ink-2)' }} /> : <EyeOff size={16} style={{ color: 'var(--muted)' }} />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-sm" style={{ color: 'var(--ink)' }}>{page.title}</span>
                  <span className="text-xs px-2 py-0.5 rounded-full font-mono" style={{ background: 'var(--surface-2)', color: 'var(--muted)' }}>/{page.slug}</span>
                  <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'var(--surface-2)', color: page.isActive ? 'var(--ink-2)' : 'var(--muted)' }}>
                    {page.isActive ? 'Published' : 'Draft'}
                  </span>
                </div>
                {page.metaDescription && <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--muted)' }}>{page.metaDescription}</p>}
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <button onClick={() => toggleActive(page.id || page._id)} className="px-3 py-1 rounded-lg text-xs font-medium transition-colors" style={{ background: 'var(--surface-2)', color: 'var(--ink-2)', border: 'none', cursor: 'pointer' }}>
                  {page.isActive ? 'Unpublish' : 'Publish'}
                </button>
                <button onClick={() => setModal({ mode: 'edit', data: page })} className="p-1.5 rounded-lg" style={{ background: 'var(--surface-2)', border: 'none', cursor: 'pointer', color: 'var(--ink-2)' }}>
                  <Edit2 size={14} />
                </button>
                <button onClick={() => handleDelete(page.id || page._id, page.title)} className="p-1.5 rounded-lg" style={{ background: 'var(--surface-2)', border: 'none', cursor: 'pointer', color: 'var(--muted)' }}>
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {modal && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}>
          <div className="w-full max-w-2xl rounded-2xl overflow-hidden" style={{ background: 'var(--paper)', border: '1px solid var(--line)', maxHeight: '90vh', overflowY: 'auto' }}>
            <div className="flex items-center justify-between p-5" style={{ borderBottom: '1px solid var(--line)' }}>
              <h2 className="font-bold text-lg" style={{ color: 'var(--ink)' }}>{modal.mode === 'edit' ? 'Edit Page' : 'Create CMS Page'}</h2>
              <button onClick={() => setModal(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)' }}><X size={20} /></button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium mb-1 block" style={{ color: 'var(--ink-2)' }}>Title *</label>
                  <input name="title" required defaultValue={modal.data?.title || ''} placeholder="About Us" onChange={e => { const sl = document.querySelector('[name=slug]'); if (sl && modal.mode === 'create') sl.value = slugify(e.target.value); }} className="w-full px-3 py-2 rounded-xl text-sm" style={{ background: 'var(--surface-2)', border: '1px solid var(--line)', color: 'var(--ink)', outline: 'none' }} />
                </div>
                <div>
                  <label className="text-xs font-medium mb-1 block" style={{ color: 'var(--ink-2)' }}>Slug *</label>
                  <input name="slug" required defaultValue={modal.data?.slug || ''} placeholder="about-us" className="w-full px-3 py-2 rounded-xl text-sm font-mono" style={{ background: 'var(--surface-2)', border: '1px solid var(--line)', color: 'var(--ink)', outline: 'none' }} />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium mb-1 block" style={{ color: 'var(--ink-2)' }}>Content (HTML)</label>
                <textarea name="content" rows={10} defaultValue={modal.data?.content || ''} placeholder="<h1>Page title</h1><p>Content here...</p>" className="w-full px-3 py-2 rounded-xl text-sm font-mono" style={{ background: 'var(--surface-2)', border: '1px solid var(--line)', color: 'var(--ink)', outline: 'none', resize: 'vertical' }} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium mb-1 block" style={{ color: 'var(--ink-2)' }}>Meta Title</label>
                  <input name="metaTitle" defaultValue={modal.data?.metaTitle || ''} placeholder="SEO title" className="w-full px-3 py-2 rounded-xl text-sm" style={{ background: 'var(--surface-2)', border: '1px solid var(--line)', color: 'var(--ink)', outline: 'none' }} />
                </div>
                <div>
                  <label className="text-xs font-medium mb-1 block" style={{ color: 'var(--ink-2)' }}>Sort Order</label>
                  <input type="number" name="sortOrder" min="0" defaultValue={modal.data?.sortOrder === 0 ? '' : (modal.data?.sortOrder ?? '')} placeholder="0" className="w-full px-3 py-2 rounded-xl text-sm" style={{ background: 'var(--surface-2)', border: '1px solid var(--line)', color: 'var(--ink)', outline: 'none' }} />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium mb-1 block" style={{ color: 'var(--ink-2)' }}>Meta Description</label>
                <textarea name="metaDescription" rows={2} defaultValue={modal.data?.metaDescription || ''} placeholder="SEO description" className="w-full px-3 py-2 rounded-xl text-sm" style={{ background: 'var(--surface-2)', border: '1px solid var(--line)', color: 'var(--ink)', outline: 'none', resize: 'vertical' }} />
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" name="isActive" defaultChecked={modal.data?.isActive !== false} className="w-4 h-4 rounded" />
                <span className="text-sm" style={{ color: 'var(--ink-2)' }}>Published (visible on storefront)</span>
              </label>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setModal(null)} className="flex-1 py-2.5 rounded-xl text-sm font-medium" style={{ background: 'var(--surface-2)', color: 'var(--ink-2)', border: '1px solid var(--line)', cursor: 'pointer' }}>Cancel</button>
                <button type="submit" disabled={saving} className="flex-1 py-2.5 rounded-xl text-sm font-medium text-white" style={{ background: saving ? 'var(--muted)' : 'linear-gradient(135deg,#22A06B,#5B68E4)', border: 'none', cursor: saving ? 'not-allowed' : 'pointer' }}>
                  {saving ? 'Saving...' : modal.mode === 'edit' ? 'Update Page' : 'Create Page'}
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

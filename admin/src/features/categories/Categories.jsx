import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useConfirm } from '../../context/ConfirmContext';
import apiClient from '../../lib/apiClient';
import toast from 'react-hot-toast';
import { FolderTree, Plus, Search, LayoutGrid, List, Star, Eye, Edit, Trash2, Calendar, Package } from 'lucide-react';
import ToggleSwitch from '../../components/ui/ToggleSwitch';
import NoImage from '../../components/ui/NoImage';
import Pagination from '../../components/ui/Pagination';
import { getAvatarPalette } from '../../lib/avatarData';

const getTimeAgo = (dateStr) => {
  if (!dateStr) return 'Now';
  const diff = Date.now() - new Date(dateStr).getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  if (days > 0) return `${days}d`;
  const hrs = Math.floor(diff / (1000 * 60 * 60));
  if (hrs > 0) return `${hrs}h`;
  const mins = Math.floor(diff / (1000 * 60));
  if (mins > 0) return `${mins}m`;
  return 'Now';
};

export default function Categories() {
  const confirm = useConfirm();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('grid');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/categories');
      setCategories(res.data || []);
    } catch (err) { toast.error(err.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchCategories(); }, []);

  const handleToggleActive = async (e, cat) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await apiClient.put(`/categories/${cat.id}`, { ...cat, isActive: !cat.isActive });
      toast.success(`${cat.name} ${cat.isActive ? 'deactivated' : 'activated'}`);
      fetchCategories();
    } catch (err) { toast.error(err.message); }
  };

  const handleDelete = async (e, id, name) => {
    e.preventDefault();
    e.stopPropagation();
    if (!(await confirm({ title: 'Delete Category', message: `Delete "${name}"? Products under this category will be unlinked.`, confirmText: 'Delete', confirmStyle: 'btn-danger' }))) return;
    try {
      await apiClient.delete(`/categories/${id}`);
      toast.success('Category deleted');
      fetchCategories();
    } catch (err) { toast.error(err.message); }
  };

  const filtered = search
    ? categories.filter(c => c.name.toLowerCase().includes(search.toLowerCase()))
    : categories;

  const totalItems = filtered.length;
  const totalPages = Math.ceil(totalItems / limit);
  const paginatedFiltered = filtered.slice((page - 1) * limit, page * limit);

  useEffect(() => {
    if (page > totalPages && totalPages > 0) setPage(1);
  }, [totalPages, page]);

  return (
    <div className="animate-slide-up pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#F0E6D2] text-[#A67C00] flex items-center justify-center shrink-0 shadow-sm border border-[#E3D1B4]">
            <LayoutGrid size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-ink leading-tight">Categories</h1>
            <p className="text-sm text-muted">
              Organize your product categories
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="view-toggle">
            <button onClick={() => setView('grid')} className={`view-toggle-btn ${view === 'grid' ? 'active' : ''}`} title="Grid view">
              <LayoutGrid size={16} />
            </button>
            <button onClick={() => setView('table')} className={`view-toggle-btn ${view === 'table' ? 'active' : ''}`} title="Table view">
              <List size={16} />
            </button>
          </div>
          <Link to="/categories/new" className="btn btn-primary" style={{ backgroundColor: '#B85D19', color: '#fff', border: 'none' }}>
            <Plus size={16} /> Add Category
          </Link>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-sm mb-6">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search categories..." className="form-input pl-9" />
      </div>

      {/* Content */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="card p-0">
              <div className="skeleton h-40 rounded-t-xl rounded-b-none" />
              <div className="p-5 space-y-3">
                <div className="flex gap-4">
                  <div className="skeleton w-12 h-12 rounded-full shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="skeleton h-4 w-2/3" />
                    <div className="skeleton h-3 w-full" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card">
          <div className="empty-state py-16">
            <div className="w-16 h-16 rounded-2xl bg-surface-3 grid place-items-center text-line-strong mb-4">
              <FolderTree size={28} />
            </div>
            <div className="empty-state-title">{search ? 'No matching categories' : 'No categories yet'}</div>
            <p className="empty-state-description">
              {search ? 'Try a different search term.' : 'Create your first category to start organizing products.'}
            </p>
          </div>
        </div>
      ) : view === 'grid' ? (
        /* ── Grid View ── */
        <div className="overflow-auto max-h-[calc(100vh-240px)] p-1 -m-1 custom-scrollbar">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {paginatedFiltered.map((cat, i) => {
            const palette = getAvatarPalette(cat.icon || cat.name);
            const AvatarIcon = palette.Icon;
            return (
              <div
                key={cat.id}
                className="card p-0 flex flex-col hover:shadow-lg transition-shadow duration-300 relative border border-line bg-paper rounded-2xl"
                style={{ animationDelay: `${i * 40}ms` }}
              >
                {/* Image Area */}
                <div className="h-40 relative rounded-t-2xl overflow-hidden shrink-0 border-b border-line">
                  {cat.image ? (
                    <img
                      src={cat.image}
                      alt={cat.name}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-700"
                    />
                  ) : (
                    <NoImage icon={FolderTree} iconSize={48} label="" className="w-full h-full" />
                  )}

                  {/* Top-left Active Tag */}
                  <div className="absolute top-3 left-3 z-10 cursor-pointer" onClick={(e) => handleToggleActive(e, cat)}>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-md text-[11px] font-semibold text-ink shadow-sm border border-line hover:bg-surface-2 transition-colors">
                      <span className={`w-1.5 h-1.5 rounded-full ${cat.isActive ? 'bg-ok' : 'bg-line-strong'}`} />
                      {cat.isActive ? 'Active' : 'Hidden'}
                    </span>
                  </div>

                  {/* Top-right Featured Tag */}
                  {cat.isFeatured && (
                    <div className="absolute top-3 right-3 z-10">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FFEAC2]/95 backdrop-blur-md text-[11px] font-semibold text-[#A67C00] shadow-sm border border-[#E3D1B4]">
                        <Star size={10} fill="currentColor" /> Featured
                      </span>
                    </div>
                  )}
                </div>

                {/* Body Area */}
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex gap-4">
                    {/* Icon Circle */}
                    <div className="w-12 h-12 rounded-full flex items-center justify-center shrink-0 border" style={{ backgroundColor: palette.bg, borderColor: palette.border }}>
                      <AvatarIcon size={20} style={{ color: palette.text }} />
                    </div>
                    {/* Text */}
                    <div className="min-w-0 flex-1">
                      {cat.parent && (
                        <div className="text-[10px] text-muted font-medium mb-0.5 uppercase tracking-wide truncate">
                          {cat.parent.name} &rsaquo;
                        </div>
                      )}
                      <h3 className="font-bold text-ink text-base truncate">{cat.name}</h3>
                      <p className="text-[11px] text-muted font-mono truncate">/{cat.slug}</p>
                      <p className="text-xs text-ink-2 mt-1.5 line-clamp-2 leading-relaxed">
                        {cat.description || 'No description provided.'}
                      </p>
                    </div>
                  </div>

                  {/* Stats Area */}
                  <div className="flex items-center justify-between mt-5 pt-4 border-t border-line border-dashed px-2">
                    <div className="flex flex-col items-center flex-1 border-r border-line/50 last:border-0 min-w-0">
                      <span className="flex items-center gap-1 font-bold text-ink tnum text-sm">
                        <Package size={14} className="text-[#B85D19]" /> {cat.productCount || 0}
                      </span>
                      <span className="text-[9px] text-muted font-semibold uppercase tracking-wide mt-0.5 truncate w-full text-center">Products</span>
                    </div>
                    <div className="flex flex-col items-center flex-1 last:border-0 min-w-0">
                      <span className="flex items-center gap-1 font-bold text-ink tnum text-sm">
                        <Calendar size={14} className="text-ink-2" /> {getTimeAgo(cat.updatedAt || cat.createdAt)}
                      </span>
                      <span className="text-[9px] text-muted font-semibold uppercase tracking-wide mt-0.5 truncate w-full text-center">Updated</span>
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-0 flex gap-2">
                  <Link to={`/categories/${cat.id}`} className="flex-1 h-8 bg-surface-2 hover:bg-surface-3 border border-line rounded-lg text-xs font-medium text-ink flex items-center justify-center gap-1.5 transition-colors shadow-sm">
                    <Eye size={14} /> View
                  </Link>
                  <Link to={`/categories/${cat.id}/edit`} className="flex-1 h-8 bg-surface-2 hover:bg-surface-3 border border-line rounded-lg text-xs font-medium text-ink flex items-center justify-center gap-1.5 transition-colors shadow-sm">
                    <Edit size={14} /> Edit
                  </Link>
                  <button onClick={(e) => handleDelete(e, cat.id, cat.name)} className="flex-1 h-8 bg-surface-2 hover:bg-red-50 hover:text-bad border border-line hover:border-red-200 rounded-lg text-xs font-medium text-bad flex items-center justify-center gap-1.5 transition-colors shadow-sm">
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </div>
            );
          })}
          </div>
        </div>
      ) : (
        /* ── Table View ── */
        <div className="card p-0 overflow-hidden">
          <div className="overflow-auto max-h-[calc(100vh-240px)] custom-scrollbar">
            <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: 50 }}>#</th>
                <th>Category</th>
                <th>Slug</th>
                <th>Products</th>
                <th>Featured</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedFiltered.map((cat, index) => {
                return (
                  <tr key={cat.id} className="cursor-pointer" onClick={() => window.location.href = `/categories/${cat.id}`}>
                    <td className="text-sm font-semibold text-muted tnum bg-surface-2/30 text-center">{(page - 1) * limit + index + 1}</td>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 border border-line">
                          {cat.image ? (
                            <img src={cat.image} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <NoImage icon={FolderTree} iconSize={16} label="" className="w-full h-full" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          {cat.parent && (
                            <span className="text-[10px] text-muted font-medium uppercase tracking-wider block mb-0.5 truncate">
                              {cat.parent.name} &rsaquo;
                            </span>
                          )}
                          <Link to={`/categories/${cat.id}`} className="text-sm font-semibold text-ink truncate block hover:text-accent transition-colors" onClick={(e) => e.stopPropagation()}>{cat.name}</Link>
                          {cat.description && <span className="text-xs text-muted truncate block max-w-[200px] mt-0.5">{cat.description}</span>}
                        </div>
                      </div>
                    </td>
                    <td className="text-sm text-muted font-mono">/{cat.slug}</td>
                    <td className="text-sm text-muted tnum">{cat.productCount || 0}</td>
                    <td>
                      <span className={`badge ${cat.isFeatured ? 'badge-warning' : 'badge-gray'}`}>
                        {cat.isFeatured ? <><Star size={12} className="mr-1 fill-current" /> Featured</> : 'No'}
                      </span>
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <ToggleSwitch checked={cat.isActive} onChange={(e) => handleToggleActive(e, cat)} size="sm" />
                    </td>
                    <td className="text-right pr-4" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-2">
                        <Link to={`/categories/${cat.id}`} className="w-8 h-8 rounded-lg flex items-center justify-center text-muted hover:bg-surface-2 hover:text-ink transition-colors" title="View"><Eye size={16} /></Link>
                        <Link to={`/categories/${cat.id}/edit`} className="w-8 h-8 rounded-lg flex items-center justify-center text-muted hover:bg-surface-2 hover:text-ink transition-colors" title="Edit"><Edit size={16} /></Link>
                        <button onClick={(e) => handleDelete(e, cat.id, cat.name)} className="w-8 h-8 rounded-lg flex items-center justify-center text-muted hover:bg-red-50 hover:text-bad transition-colors" title="Delete"><Trash2 size={16} /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        </div>
      )}

      {filtered.length > 0 && (
        <Pagination 
          page={page} 
          setPage={setPage} 
          limit={limit} 
          setLimit={setLimit} 
          totalPages={totalPages} 
          totalItems={totalItems} 
        />
      )}
    </div>
  );
}

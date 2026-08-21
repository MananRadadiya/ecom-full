import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useConfirm } from '../../context/ConfirmContext';
import apiClient from '../../lib/apiClient';
import toast from 'react-hot-toast';
import { Tag, Plus, Search, LayoutGrid, List, Eye, EyeOff, Package, Edit, Trash2, Calendar } from 'lucide-react';
import ToggleSwitch from '../../components/ui/ToggleSwitch';
import NoImage from '../../components/ui/NoImage';
import Pagination from '../../components/ui/Pagination';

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

export default function Brands() {
  const confirm = useConfirm();
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('grid');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);

  const fetchBrands = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/brands');
      setBrands(res.data || []);
    } catch (err) { toast.error(err.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchBrands(); }, []);

  const handleToggleActive = async (e, brand) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await apiClient.put(`/brands/${brand.id}`, { ...brand, isActive: !brand.isActive });
      toast.success(`${brand.name} ${brand.isActive ? 'deactivated' : 'activated'}`);
      fetchBrands();
    } catch (err) { toast.error(err.message); }
  };

  const handleDelete = async (e, id, name) => {
    e.preventDefault();
    e.stopPropagation();
    if (!(await confirm({ title: 'Delete Brand', message: `Delete "${name}"? Products linked to this brand will be unlinked.`, confirmText: 'Delete', confirmStyle: 'btn-danger' }))) return;
    try {
      await apiClient.delete(`/brands/${id}`);
      toast.success('Brand deleted');
      fetchBrands();
    } catch (err) { toast.error(err.message); }
  };

  const filtered = search
    ? brands.filter(b => b.name.toLowerCase().includes(search.toLowerCase()))
    : brands;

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
          <div className="w-12 h-12 rounded-xl bg-[#F4EDE4] text-[#A67C00] flex items-center justify-center shrink-0 shadow-sm border border-[#E3D1B4]">
            <Tag size={24} className="text-[#B85D19]" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-ink leading-tight">Brands</h1>
            <p className="text-sm text-muted">
              Manage your product brands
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
          <Link to="/brands/new" className="btn btn-primary" style={{ backgroundColor: '#B85D19', color: '#fff', border: 'none' }}>
            <Plus size={16} /> Add Brand
          </Link>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-sm mb-6">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search brands..." className="form-input pl-9" />
      </div>

      {/* Content */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="card p-0 h-64">
              <div className="p-5 flex flex-col items-center">
                <div className="skeleton w-20 h-20 rounded-full mb-4" />
                <div className="skeleton h-5 w-2/3 mb-2" />
                <div className="skeleton h-3 w-1/2 mb-4" />
                <div className="skeleton h-3 w-full mb-1" />
                <div className="skeleton h-3 w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-16 flex flex-col items-center justify-center text-center bg-paper rounded-xl border border-line">
          <div className="w-16 h-16 rounded-2xl bg-surface-2 grid place-items-center text-muted mb-4">
            <Tag size={28} />
          </div>
          <h3 className="text-lg font-semibold text-ink">No brands found</h3>
          <p className="text-muted mt-1 mb-6 max-w-xs">Get started by creating your first product brand.</p>
          <Link to="/brands/new" className="btn btn-primary"><Plus size={16} /> Add brand</Link>
        </div>
      ) : view === 'grid' ? (
        /* ── Grid View ── */
        <div className="overflow-auto max-h-[calc(100vh-240px)] p-1 -m-1 custom-scrollbar">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {paginatedFiltered.map((brand, i) => {
            return (
              <div
                key={brand.id}
                className="card p-0 flex flex-col hover:shadow-lg transition-shadow duration-300 relative border border-line bg-paper rounded-2xl pt-5"
                style={{ animationDelay: `${i * 40}ms` }}
              >
                {/* Top-left Active Tag */}
                <div className="absolute top-4 left-4 z-10 cursor-pointer" onClick={(e) => handleToggleActive(e, brand)}>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-2 border border-line text-[11px] font-semibold text-ink shadow-sm hover:bg-surface-3 transition-colors">
                    <span className={`w-1.5 h-1.5 rounded-full ${brand.isActive ? 'bg-ok' : 'bg-line-strong'}`} />
                    {brand.isActive ? 'Active' : 'Hidden'}
                  </span>
                </div>

                {/* Body Area */}
                <div className="p-5 pb-0 flex flex-col items-center text-center">
                  {/* Circular Logo */}
                  <div className="w-20 h-20 rounded-full border border-line bg-white shadow-sm flex items-center justify-center mb-4 shrink-0 overflow-hidden">
                    {brand.logo ? (
                      <img src={brand.logo} className="w-full h-full object-cover" alt={brand.name} />
                    ) : (
                      <BrandAvatar name={brand.name} size={80} />
                    )}
                  </div>
                  
                  {/* Text */}
                  <h3 className="font-bold text-ink text-lg truncate w-full px-2">{brand.name}</h3>
                  <p className="text-[11px] text-muted font-mono truncate w-full mb-3">/{brand.slug}</p>
                  <p className="text-xs text-ink-2 line-clamp-2 leading-snug px-2 min-h-[34px]">
                    {brand.description || 'No description provided.'}
                  </p>
                </div>

                {/* Stats Area */}
                <div className="flex items-center justify-between mt-5 pt-4 border-t border-line border-dashed px-2">
                  <div className="flex flex-col items-center flex-1 border-r border-line/50 last:border-0 min-w-0">
                    <span className="flex items-center gap-1 font-bold text-ink tnum text-sm">
                      <Package size={14} className="text-[#B85D19]" /> {brand.productCount || 0}
                    </span>
                    <span className="text-[9px] text-muted font-semibold uppercase tracking-wide mt-0.5 truncate w-full text-center">Products</span>
                  </div>
                  <div className="flex flex-col items-center flex-1 last:border-0 min-w-0">
                    <span className="flex items-center gap-1 font-bold text-ink tnum text-sm">
                      <Calendar size={14} className="text-ink-2" /> {getTimeAgo(brand.updatedAt || brand.createdAt)}
                    </span>
                    <span className="text-[9px] text-muted font-semibold uppercase tracking-wide mt-0.5 truncate w-full text-center">Updated</span>
                  </div>
                </div>

                <div className="p-5 pt-4 flex gap-2">
                  <Link to={`/brands/${brand.id}`} className="flex-1 h-8 bg-surface-2 hover:bg-surface-3 border border-line rounded-lg text-xs font-medium text-ink flex items-center justify-center gap-1.5 transition-colors shadow-sm">
                    <Eye size={14} /> View
                  </Link>
                  <Link to={`/brands/${brand.id}/edit`} className="flex-1 h-8 bg-surface-2 hover:bg-surface-3 border border-line rounded-lg text-xs font-medium text-ink flex items-center justify-center gap-1.5 transition-colors shadow-sm">
                    <Edit size={14} /> Edit
                  </Link>
                  <button onClick={(e) => handleDelete(e, brand.id, brand.name)} className="flex-1 h-8 bg-surface-2 hover:bg-red-50 hover:text-bad border border-line hover:border-red-200 rounded-lg text-xs font-medium text-bad flex items-center justify-center gap-1.5 transition-colors shadow-sm">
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
                <th>Brand</th>
                <th>Slug</th>
                <th>Products</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedFiltered.map((brand, index) => {
                return (
                  <tr key={brand.id} className="cursor-pointer" onClick={() => window.location.href = `/brands/${brand.id}`}>
                    <td className="text-sm font-semibold text-muted tnum bg-surface-2/30 text-center">{(page - 1) * limit + index + 1}</td>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 border border-line flex items-center justify-center bg-surface-2">
                          {brand.logo ? (
                            <img src={brand.logo} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <BrandAvatar name={brand.name} size={40} isSquare />
                          )}
                        </div>
                        <div className="min-w-0">
                          <Link to={`/brands/${brand.id}`} className="text-sm font-medium text-ink block truncate hover:text-accent transition-colors" onClick={(e) => e.stopPropagation()}>{brand.name}</Link>
                          {brand.description && <span className="text-xs text-muted truncate block max-w-[200px]">{brand.description}</span>}
                        </div>
                      </div>
                    </td>
                    <td className="text-sm text-muted font-mono">/{brand.slug}</td>
                    <td className="text-sm text-muted tnum">{brand.productCount || 0}</td>
                    <td>
                      <div onClick={(e) => e.stopPropagation()}>
                        <ToggleSwitch checked={brand.isActive} onChange={(e) => handleToggleActive(e, brand)} size="sm" />
                      </div>
                    </td>
                    <td className="text-right pr-4" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-2">
                        <Link to={`/brands/${brand.id}`} className="w-8 h-8 rounded-lg flex items-center justify-center text-muted hover:bg-surface-2 hover:text-ink transition-colors" title="View"><Eye size={16} /></Link>
                        <Link to={`/brands/${brand.id}/edit`} className="w-8 h-8 rounded-lg flex items-center justify-center text-muted hover:bg-surface-2 hover:text-ink transition-colors" title="Edit"><Edit size={16} /></Link>
                        <button onClick={(e) => handleDelete(e, brand.id, brand.name)} className="w-8 h-8 rounded-lg flex items-center justify-center text-muted hover:bg-red-50 hover:text-bad transition-colors" title="Delete"><Trash2 size={16} /></button>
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

// ── Helper: BrandAvatar (Fallback UI for missing logos) ──
function BrandAvatar({ size, isSquare = false }) {
  // Use a minimal, premium aesthetic matching the frontend fallback
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: '#E6E2DC', // Frontend's warm grey/beige
        borderRadius: isSquare ? '0' : '50%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: size > 50 ? 4 : 2,
        color: 'var(--muted)',
      }}
    >
      <Tag size={size > 50 ? 24 : 14} strokeWidth={1.5} />
      {size > 50 && (
        <span style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          No Logo
        </span>
      )}
    </div>
  );
}

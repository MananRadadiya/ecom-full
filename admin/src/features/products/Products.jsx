import { useState, useEffect, useRef } from 'react';
import { useConfirm } from '../../context/ConfirmContext';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, Search, Pencil, Trash2, ShoppingBag, ChevronLeft, ChevronRight, Download, Upload, Filter, Star, Flame, Sparkles, LayoutGrid, List, Eye, AlertTriangle, AlertCircle } from 'lucide-react';
import apiClient from '../../lib/apiClient';
import toast from 'react-hot-toast';
import StockLevelBar from '../../components/ui/StockLevelBar';
import NoImage from '../../components/ui/NoImage';
import FallbackImage from '../../components/ui/FallbackImage';
import Select from '../../components/ui/Select';
import ImportPreviewModal from './ImportPreviewModal';
import Pagination from '../../components/ui/Pagination';
import Highlight from '../../components/ui/Highlight';

const STATUS_TAGS = {
  isFeatured: { label: 'Featured', icon: Star, color: 'bg-amber-50 text-amber-600' },
  isBestSeller: { label: 'Bestseller', icon: Flame, color: 'bg-orange-50 text-orange-600' },
  isNewArrival: { label: 'New', icon: Sparkles, color: 'bg-blue-50 text-blue-600' },
};

export default function Products() {
  const confirm = useConfirm();
  const [products, setProducts] = useState([]);
  const [stats, setStats] = useState({ total: 0, active: 0, lowStock: 0, outOfStock: 0 });
  const [meta, setMeta] = useState({});
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') || '');

  useEffect(() => {
    const s = searchParams.get('search');
    if (s !== null && s !== search) {
      setSearch(s);
      setPage(1);
    }
  }, [searchParams]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [catFilter, setCatFilter] = useState('');
  const [brandFilter, setBrandFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const [importModalType, setImportModalType] = useState(null);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const params = { page, limit };
      if (search) params.search = search;
      if (catFilter) params.category = catFilter;
      if (brandFilter) params.brand = brandFilter;
      // Map status filter values to backend params
      if (statusFilter === 'active') params.isActive = 'true';
      if (statusFilter === 'inactive') params.isActive = 'false';
      if (statusFilter === 'featured') params.isFeatured = 'true';
      if (statusFilter === 'bestseller') params.isBestSeller = 'true';
      if (statusFilter === 'new') params.isNewArrival = 'true';
      if (statusFilter === 'outOfStock') params.outOfStock = 'true';
      if (statusFilter === 'lowStock') params.lowStock = 'true';
      const res = await apiClient.get('/products/admin/all', params);
      setProducts(res.data || []);
      setMeta(res.meta || {});
    } catch (err) { toast.error(err.message); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    const loadFiltersAndStats = async () => {
      try {
        const [catRes, brandRes, statsRes] = await Promise.all([
          apiClient.get('/categories'),
          apiClient.get('/brands/active'),
          apiClient.get('/products/admin/stats'),
        ]);
        setCategories(catRes.data || []);
        setBrands(brandRes.data || []);
        if (statsRes.data) {
          setStats(statsRes.data);
        }
      } catch (e) {}
    };
    loadFiltersAndStats();
  }, []);

  useEffect(() => { fetchProducts(); }, [page, limit, catFilter, brandFilter, statusFilter]);

  const handleSearch = (e) => { e.preventDefault(); setPage(1); setSearchParams(prev => { if (search) prev.set('search', search); else prev.delete('search'); return prev; }); fetchProducts(); };

  const handleDelete = async (id, name) => {
    if (!(await confirm({ title: 'Deactivate Product', message: `Deactivate "${name}"? It won't appear on the storefront.` }))) return;
    try {
      await apiClient.delete(`/products/${id}`);
      toast.success('Product deactivated');
      fetchProducts();
    } catch (err) { toast.error(err.message); }
  };

  const exportCsv = async () => {
    try {
      const res = await apiClient.get('/products/admin/all', { limit: 1000 });
      const data = res.data || [];
      if (!data.length) return toast.error('No products to export');
      const csvRows = ['sku,name,price,mrp,stock,category,brand,gst,barcode'];
      for (const p of data) {
        csvRows.push(`${p.sku || ''},"${p.name}",${p.price},${p.mrp || ''},${p.stock ?? 0},${p.category?.name || p.categoryName || ''},${p.brand?.name || p.brandName || ''},${p.gstRate || 0},${p.barcode || ''}`);
      }
      const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'products.csv';
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Products exported');
    } catch (e) {
      toast.error('Failed to export CSV');
    }
  };

  const handleConfirmedImport = async (file, type) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await apiClient.post(type === 'stock' ? '/products/admin/bulk-stock' : '/products/admin/bulk-import', fd);
      
      const { successCount, errorCount, errors } = res.data || {};
      if (errorCount > 0) {
        toast.error(`Imported ${successCount || 0} items. ${errorCount} failed. Check console for details.`, { duration: 5000 });
        console.error('Import errors:', errors);
      } else {
        toast.success(type === 'stock' ? `Stock update completed (${successCount} items)` : `Products imported (${successCount} items)`);
      }
      
      fetchProducts();
    } catch(err) { toast.error(err.message); }
  };

  // Note: Statistics are now fetched from /products/admin/stats 

  const SkeletonRow = () => (
    <tr>
      <td><div className="flex items-center gap-3"><div className="skeleton w-11 h-11 rounded" /><div className="space-y-1.5"><div className="skeleton h-3.5 w-32" /><div className="skeleton h-2.5 w-20" /></div></div></td>
      <td><div className="skeleton h-3.5 w-16" /></td>
      <td><div className="skeleton h-3.5 w-12" /></td>
      <td><div className="skeleton h-3.5 w-20" /></td>
      <td><div className="skeleton h-5 w-14 rounded-md" /></td>
      <td><div className="skeleton h-5 w-16 rounded-md" /></td>
      <td><div className="flex justify-end gap-1"><div className="skeleton w-8 h-8 rounded" /><div className="skeleton w-8 h-8 rounded" /></div></td>
    </tr>
  );

  return (
    <div className="animate-fade-in">
      <ImportPreviewModal 
        isOpen={!!importModalType} 
        onClose={() => setImportModalType(null)} 
        type={importModalType} 
        onConfirm={handleConfirmedImport} 
        categories={categories}
        brands={brands}
      />
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-4 sm:mb-6">
        <div>
          <h1 className="text-[clamp(1.5rem,2.4vw,2rem)]">Products</h1>
          <p className="text-sm text-muted mt-1">Manage your product catalog.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => setImportModalType('import')} className="btn btn-secondary btn-sm" title="Import Products CSV">
            <Upload size={15} /> Import
          </button>
          <button onClick={() => setImportModalType('stock')} className="btn btn-secondary btn-sm" title="Bulk Stock Update CSV">
            <Upload size={15} /> Stock
          </button>
          <button onClick={exportCsv} className="btn btn-secondary btn-sm">
            <Download size={15} /> Export
          </button>
          <Link to="/products/new" className="btn btn-primary">
            <Plus size={16} /> Add product
          </Link>
        </div>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <div className="card py-3 px-4">
          <p className="text-xs text-muted uppercase tracking-wider font-semibold">Total</p>
          <p className="text-xl font-bold text-ink tnum mt-0.5">{stats.total || 0}</p>
        </div>
        <div className="card py-3 px-4">
          <p className="text-xs text-muted uppercase tracking-wider font-semibold">Active</p>
          <p className="text-xl font-bold text-ok tnum mt-0.5">{stats.active || 0}</p>
        </div>
        <div className="card py-3 px-4">
          <p className="text-xs text-muted uppercase tracking-wider font-semibold">Low Stock</p>
          <p className="text-xl font-bold text-warn tnum mt-0.5">{stats.lowStock || 0}</p>
        </div>
        <div className="card py-3 px-4">
          <p className="text-xs text-muted uppercase tracking-wider font-semibold">Out of Stock</p>
          <p className="text-xl font-bold text-bad tnum mt-0.5">{stats.outOfStock || 0}</p>
        </div>
      </div>

      {/* Search + Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <form onSubmit={handleSearch} className="flex items-center gap-2 flex-1 max-w-md">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name or SKU..." className="form-input pl-9" />
          </div>
          <button type="submit" className="btn btn-secondary">Search</button>
        </form>

        <button onClick={() => setShowFilters(!showFilters)} className={`btn btn-secondary ${showFilters ? 'border-accent text-accent' : ''}`}>
          <Filter size={15} /> Filters
        </button>
      </div>

      {/* Filter dropdowns */}
      {showFilters && (
        <div className="flex flex-wrap gap-3 mb-6 p-4 bg-paper shadow-sm rounded-xl border border-line animate-scale-in">
          <div className="w-full sm:w-48">
            <label className="form-label mb-1">Category</label>
            <Select 
              value={catFilter} 
              onChange={e => { setCatFilter(e.target.value); setPage(1); }} 
              options={[
                { label: 'All Categories', value: '' },
                ...categories.map(c => ({ label: c.name, value: c.id }))
              ]} 
            />
          </div>
          <div className="w-full sm:w-48">
            <label className="form-label mb-1">Brand</label>
            <Select 
              value={brandFilter} 
              onChange={e => { setBrandFilter(e.target.value); setPage(1); }} 
              options={[
                { label: 'All Brands', value: '' },
                ...brands.map(b => ({ label: b.name, value: b.id }))
              ]} 
            />
          </div>
          <div className="w-full sm:w-48">
            <label className="form-label mb-1">Status</label>
            <Select 
              value={statusFilter} 
              onChange={e => { setStatusFilter(e.target.value); setPage(1); }} 
              options={[
                { label: 'All Status', value: '' },
                { label: 'Active', value: 'active' },
                { label: 'Inactive', value: 'inactive' },
                { label: <div className="flex items-center gap-1.5"><Star size={14} className="text-amber-500 fill-amber-500" /> Featured</div>, value: 'featured' },
                { label: <div className="flex items-center gap-1.5"><Flame size={14} className="text-orange-500 fill-orange-500/20" /> Bestseller</div>, value: 'bestseller' },
                { label: <div className="flex items-center gap-1.5"><Sparkles size={14} className="text-blue-500" /> New Arrival</div>, value: 'new' },
                { label: <div className="flex items-center gap-1.5"><AlertTriangle size={14} className="text-amber-600" /> Low Stock</div>, value: 'lowStock' },
                { label: <div className="flex items-center gap-1.5"><AlertCircle size={14} className="text-red-500" /> Out of Stock</div>, value: 'outOfStock' }
              ]} 
            />
          </div>
          {(catFilter || brandFilter || statusFilter) && (
            <button onClick={() => { setCatFilter(''); setBrandFilter(''); setStatusFilter(''); }} className="btn btn-sm text-accent self-end">
              Clear all
            </button>
          )}
        </div>
      )}

      {/* Table */}
      <div className="bg-paper border border-line rounded-xl overflow-hidden">
        {loading ? (
          <table className="data-table">
            <thead><tr><th>Product</th><th>Price</th><th>Stock</th><th>Category</th><th>Tags</th><th>Status</th><th className="text-right">Actions</th></tr></thead>
            <tbody>{Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} />)}</tbody>
          </table>
        ) : products.length === 0 ? (
          <div className="py-16 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 rounded-2xl bg-surface-2 grid place-items-center text-muted mb-4">
              <ShoppingBag size={28} />
            </div>
            <h3 className="text-lg font-semibold text-ink">No products found</h3>
            <p className="text-muted mt-1 mb-6 max-w-xs">Try adjusting your filters or search terms.</p>
            <Link to="/products/new" className="btn btn-primary"><Plus size={16} /> Add product</Link>
          </div>
        ) : (
          <div className="overflow-auto max-h-[calc(100vh-240px)] custom-scrollbar">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: 50 }}>#</th>
                  <th>Product</th><th>Price</th><th>Stock</th><th className="hidden lg:table-cell">Category</th><th className="hidden lg:table-cell">Tags</th><th>Status</th><th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p, index) => {
                  const discountPct = p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0;
                  return (
                    <tr key={p.id}>
                      <td className="text-sm font-semibold text-muted tnum bg-surface-2/30 text-center">{(page - 1) * limit + index + 1}</td>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-lg bg-surface-2 overflow-hidden shrink-0 grid place-items-center border border-line relative">
                            <FallbackImage src={p.thumbnail} alt={p.name} className="w-full h-full object-cover" icon={ShoppingBag} iconSize={18} />
                          </div>
                          <div className="min-w-0">
                            <div className="font-medium truncate max-w-[200px]"><Highlight text={p.name} highlight={search} /></div>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-meta text-muted font-mono"><Highlight text={p.sku || (p.variants?.length ? `${p.variants.length} variants` : '—')} highlight={search} /></span>
                              {p.barcode && <span className="text-[10px] text-muted/60">• {p.barcode}</span>}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="flex items-baseline gap-2 tnum">
                          <span className="font-semibold">₹{p.price}</span>
                          {p.mrp > p.price && (
                            <>
                              <span className="text-meta text-muted line-through">₹{p.mrp}</span>
                              <span className="product-tag text-[10px]">-{discountPct}%</span>
                            </>
                          )}
                        </div>
                        {p.gstRate > 0 && <span className="text-[10px] text-muted">+{p.gstRate}% GST</span>}
                      </td>
                      <td>
                        <div className="w-24">
                          <div className="flex items-center justify-between mb-1">
                            <span className={`font-semibold tnum text-sm ${p.stock > (p.lowStockThreshold || 10) ? 'text-ok' : p.stock > 0 ? 'text-warn' : 'text-bad'}`}>
                              {p.stock}
                            </span>
                            {(p.hasVariants || p.has_variants) && (
                              <span className="text-[10px] text-muted font-medium bg-surface-2 px-1 rounded" title="Total stock across all variants">
                                total
                              </span>
                            )}
                          </div>
                          <StockLevelBar current={p.stock} threshold={p.lowStockThreshold || 10} />
                          {(p.hasVariants || p.has_variants) && p.variants?.length > 0 && (
                            <span className="text-[10px] text-muted block mt-0.5 truncate cursor-help" title={p.variants.map(v => `${v.name}: ${v.stock}`).join(', ')}>
                              {p.variants.length} variants
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="hidden lg:table-cell">
                        <span className="text-sm text-muted">{p.category?.name || '—'}</span>
                        {p.brand && <span className="text-xs text-muted/60 block">{p.brand.name}</span>}
                      </td>
                      <td className="hidden lg:table-cell">
                        <div className="flex flex-wrap gap-1">
                          {Object.entries(STATUS_TAGS).map(([key, tag]) => {
                            if (!p[key]) return null;
                            const Icon = tag.icon;
                            return (
                              <span key={key} className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold ${tag.color}`}>
                                <Icon size={10} /> {tag.label}
                              </span>
                            );
                          })}
                          {!p.isFeatured && !p.isBestSeller && !p.isNewArrival && <span className="text-xs text-muted">—</span>}
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${p.isActive ? 'badge-success' : 'badge-gray'}`}>
                          {p.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>
                        <div className="flex items-center justify-end gap-1">
                          <Link to={`/products/${p.id}`}
                            className="w-9 h-9 grid place-items-center rounded-lg text-ink-2 hover:bg-surface-2 hover:text-accent transition-colors" title="View Details">
                            <Eye size={16} />
                          </Link>
                          <Link to={`/products/${p.id}/edit`}
                            className="w-9 h-9 grid place-items-center rounded-lg text-ink-2 hover:bg-surface-2 hover:text-ink transition-colors" title="Edit">
                            <Pencil size={16} />
                          </Link>
                          <button onClick={() => handleDelete(p.id, p.name)}
                            className="w-9 h-9 grid place-items-center rounded-lg text-ink-2 hover:bg-surface-2 hover:text-bad transition-colors" title="Deactivate">
                            <Trash2 size={16} />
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

      <Pagination 
        page={page} 
        setPage={setPage} 
        limit={limit} 
        setLimit={setLimit} 
        totalPages={meta.totalPages || 0} 
        totalItems={meta.totalItems || stats.total} 
      />
    </div>
  );
}
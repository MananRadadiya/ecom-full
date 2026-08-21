import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft, Edit, Image as ImageIcon, Box, Globe, Shield,
  ExternalLink, Eye, EyeOff, Package, Calendar, Hash, Tag
} from 'lucide-react';
import apiClient from '../../lib/apiClient';
import toast from 'react-hot-toast';
import NoImage from '../../components/ui/NoImage';

const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

export default function BrandDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [brand, setBrand] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await apiClient.get(`/brands/${id}`);
        setBrand(res.data);
        // Fetch products for this brand
        try {
          const prodRes = await apiClient.get('/products/admin/all', { brand: id, limit: 100 });
          setProducts(prodRes.data || []);
        } catch {}
      } catch (err) {
        toast.error('Failed to load brand');
        navigate('/brands');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  if (loading) return <div className="py-20 grid place-items-center"><span className="spinner spinner-lg" /></div>;
  if (!brand) return null;

  const inr = (n) => `₹${(n ?? 0).toLocaleString('en-IN')}`;
  const totalRevenue = products.reduce((s, p) => s + (p.price * (p.stock || 0)), 0);
  const activeProducts = products.filter(p => p.isActive);
  const outOfStock = products.filter(p => p.stock === 0);

  return (
    <div className="animate-fade-in max-w-6xl mx-auto space-y-6">

      {/* ── Hero Banner ── */}
      <div className="relative rounded-2xl overflow-hidden border border-line shadow-sm">
        {brand.banner ? (
          <img src={brand.banner} alt="" className="w-full h-52 object-cover" />
        ) : (
          <div className="h-52 relative">
            <NoImage icon={Globe} iconSize={48} label="" className="w-full h-full" />
          </div>
        )}
        {/* Overlay gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

        {/* Content on banner */}
        <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 sm:gap-4">
          <div className="flex items-end gap-3 sm:gap-5">
            {/* Logo */}
            <div className="w-16 h-16 sm:w-24 sm:h-24 rounded-xl sm:rounded-2xl bg-paper border-2 border-paper shadow-lg overflow-hidden shrink-0">
              {brand.logo ? (
                <img src={brand.logo} alt={brand.name} className="w-full h-full object-cover" />
              ) : (
                <NoImage icon={Tag} iconSize={32} label="No Logo" className="w-full h-full" />
              )}
            </div>
            <div className="pb-1">
              <h1 className="text-2xl font-bold text-white flex items-center gap-3">
                {brand.name}
                <span className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold uppercase tracking-wider ${brand.isActive ? 'bg-emerald-500/90 text-white' : 'bg-white/20 text-white/80'}`}>
                  {brand.isActive ? 'Active' : 'Inactive'}
                </span>
              </h1>
              <p className="text-sm text-white/70 mt-1 font-mono">/{brand.slug}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link to="/brands" className="btn bg-white/10 backdrop-blur-sm text-white border border-white/20 hover:bg-white/20">
              <ArrowLeft size={15} /> Back
            </Link>
            <Link to={`/brands/${brand.id}/edit`} className="btn btn-primary shadow-elevated">
              <Edit size={15} /> Edit Brand
            </Link>
          </div>
        </div>
      </div>

      {/* ── Stats Row ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        {[
          { label: 'Total Products', value: brand.productCount || products.length, icon: Package, color: 'text-blue-600 bg-blue-50' },
          { label: 'Active Products', value: activeProducts.length, icon: Eye, color: 'text-emerald-600 bg-emerald-50' },
          { label: 'Out of Stock', value: outOfStock.length, icon: EyeOff, color: outOfStock.length > 0 ? 'text-red-600 bg-red-50' : 'text-muted bg-surface-2' },
          { label: 'Inventory Value', value: inr(totalRevenue), icon: Shield, color: 'text-amber-600 bg-amber-50' },
        ].map((stat, i) => (
          <div key={i} className="card flex items-center gap-4 p-4">
            <div className={`w-11 h-11 rounded-xl grid place-items-center shrink-0 ${stat.color}`}>
              <stat.icon size={20} />
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-muted">{stat.label}</div>
              <div className="text-xl font-bold text-ink tnum mt-0.5">{stat.value}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Main Content ── */}
      <div className="grid md:grid-cols-3 gap-4 sm:gap-6">

        {/* Left Column — Brand Info */}
        <div className="space-y-6">
          {/* Description */}
          <div className="card">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted mb-3">About</h3>
            <p className="text-sm text-ink-2 leading-relaxed">
              {brand.description || 'No description provided for this brand.'}
            </p>
          </div>

          {/* SEO */}
          <div className="card">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted mb-4">SEO Configuration</h3>
            <div className="space-y-4">
              <div>
                <div className="text-[11px] font-medium text-muted mb-1">URL Slug</div>
                <div className="text-sm font-mono text-ink bg-surface-2 px-3 py-1.5 rounded-lg border border-line inline-flex items-center gap-2">
                  /{brand.seo?.slug || brand.slug || '—'}
                  <ExternalLink size={12} className="text-muted" />
                </div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-muted mb-1">Meta Title</div>
                <div className="text-sm font-medium text-ink">{brand.seo?.metaTitle || '—'}</div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-muted mb-1">Meta Description</div>
                <div className="text-sm text-ink-2 leading-relaxed">{brand.seo?.metaDescription || '—'}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column — Products belonging to this brand */}
        <div className="md:col-span-2">
          <div className="card p-0 overflow-hidden">
            <div className="p-5 border-b border-line bg-surface-2/30 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted flex items-center gap-2">
                <Package size={14} /> Products by {brand.name} ({products.length})
              </h3>
              <Link to="/products/new" className="text-xs text-accent font-semibold hover:text-accent-hover transition-colors">
                + Add Product
              </Link>
            </div>

            {products.length === 0 ? (
              <div className="py-16 text-center">
                <Package size={36} className="mx-auto text-line-strong mb-3" />
                <p className="text-sm font-medium text-ink">No products yet</p>
                <p className="text-xs text-muted mt-1">Products associated with this brand will appear here.</p>
              </div>
            ) : (
              <div className="divide-y divide-line">
                {products.map(p => (
                  <Link
                    key={p.id}
                    to={`/products/${p.id}`}
                    className="flex items-center gap-3 sm:gap-4 px-4 sm:px-5 py-3 sm:py-3.5 hover:bg-surface-2/50 transition-colors"
                  >
                    <div className="w-11 h-11 rounded-lg border border-line bg-surface overflow-hidden shrink-0">
                      {p.thumbnail ? (
                        <img src={p.thumbnail} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <NoImage icon={Box} iconSize={16} label="" className="w-full h-full" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-ink truncate">{p.name}</div>
                      <div className="text-xs text-muted mt-0.5">
                        SKU: {p.sku || '—'} · {p.category?.name || 'Uncategorized'}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-semibold text-ink tnum">{inr(p.price)}</div>
                      <div className={`text-xs font-medium mt-0.5 tnum ${p.stock === 0 ? 'text-bad' : p.stock <= (p.lowStockThreshold || 10) ? 'text-amber-600' : 'text-ok'}`}>
                        {p.stock === 0 ? 'Out of stock' : `${p.stock} in stock`}
                      </div>
                    </div>
                    <span className={`badge text-[10px] shrink-0 ${p.isActive ? 'badge-success' : 'badge-gray'}`}>
                      {p.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

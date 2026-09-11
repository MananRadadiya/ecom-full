import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft, Package, Edit, ShoppingBag, Box, Activity,
  Tag, Info, Star, Flame, Sparkles, Check, Globe, Shield,
  Copy, ChevronRight, IndianRupee, BarChart3, Layers,
  Weight, Clock, Factory, Percent, Leaf, AlertTriangle,
  ExternalLink, Archive, TrendingUp,
} from 'lucide-react';
import apiClient from '../../lib/apiClient';
import toast from 'react-hot-toast';
import NoImage from '../../components/ui/NoImage';

const inr = (n) => `\u20B9${Number(n ?? 0).toLocaleString('en-IN')}`;

const STATUS_TAGS = {
  isFeatured:   { label: 'Featured', icon: Star, bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
  isBestSeller: { label: 'Bestseller', icon: Flame, bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200' },
  isNewArrival: { label: 'New Arrival', icon: Sparkles, bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
  isOrganic:    { label: 'Organic', icon: Leaf, bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200' },
};

function copyToClipboard(text) {
  navigator.clipboard.writeText(text);
  toast.success('Copied!', { duration: 1500 });
}

/* Animated counter */
function AnimatedNum({ value, prefix = '' }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    if (!value) { setDisplay(0); return; }
    let start = 0;
    const step = value / 30;
    const timer = setInterval(() => {
      start += step;
      if (start >= value) { setDisplay(value); clearInterval(timer); }
      else setDisplay(Math.floor(start));
    }, 20);
    return () => clearInterval(timer);
  }, [value]);
  return <>{prefix}{display.toLocaleString('en-IN')}</>;
}

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchProduct = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get(`/products/${id}`);
      setProduct(res.data);
    } catch (err) {
      toast.error('Failed to load product details');
      navigate('/products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchProduct(); }, [id]);

  /* Loading skeleton */
  if (loading) {
    return (
      <div className="max-w-6xl mx-auto space-y-6 animate-pulse">
        <div className="h-48 rounded-2xl bg-line/40" />
        <div className="grid grid-cols-4 gap-4">
          {[1,2,3,4].map(i => <div key={i} className="h-24 rounded-xl bg-line/40" />)}
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          <div className="h-72 rounded-xl bg-line/40" />
          <div className="md:col-span-2 h-72 rounded-xl bg-line/40" />
        </div>
      </div>
    );
  }
  if (!product) return null;

  const p = product;
  const primaryImage = p.images?.[0] || p.thumbnail || null;
  const discount = p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0;
  const stockLevel = p.stock <= 0 ? 'out' : p.stock <= (p.lowStockThreshold || 10) ? 'low' : 'healthy';
  const stockColors = {
    healthy: { bg: 'bg-emerald-50', text: 'text-emerald-700', bar: 'bg-emerald-500', label: 'In Stock' },
    low:     { bg: 'bg-amber-50', text: 'text-amber-700', bar: 'bg-amber-500', label: 'Low Stock' },
    out:     { bg: 'bg-red-50', text: 'text-red-600', bar: 'bg-red-500', label: 'Out of Stock' },
  };
  const sc = stockColors[stockLevel];

  // Collect active tags
  const activeTags = Object.entries(STATUS_TAGS).filter(([key]) => p[key]);

  // Variants
  const variants = p.variants || [];
  const hasVariants = variants.length > 0;

  return (
    <div className="max-w-6xl mx-auto space-y-6">

      {/* \u2550\u2550\u2550 HERO BANNER \u2550\u2550\u2550 */}
      <div className="relative overflow-hidden rounded-2xl shadow-lg">
        {/* Gradient background */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#2B221D] to-[#4A3F38]" />
        <div className="absolute inset-0" style={{
          backgroundImage: 'radial-gradient(circle at 20% 50%, rgba(196,107,44,0.15) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(255,255,255,0.05) 0%, transparent 50%)',
        }} />
        <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-white/5 blur-sm" />
        <div className="absolute -right-4 bottom-0 w-32 h-32 rounded-full bg-white/3" />

        <div className="relative z-10 px-6 sm:px-8 py-6 sm:py-8">
          {/* Top row */}
          <div className="flex items-center justify-between mb-5">
            <Link to="/products" className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white/90 text-sm font-medium transition-all duration-200">
              <ArrowLeft size={16} />
              <span className="hidden sm:inline">Products</span>
            </Link>
            <Link to={`/products/${p.id}/edit`} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white text-ink text-sm font-bold shadow-md hover:shadow-lg transition-all duration-200">
              <Edit size={15} /> Edit Product
            </Link>
          </div>

          {/* Product Info */}
          <div className="flex flex-col sm:flex-row sm:items-end gap-5">
            {/* Product Image */}
            <div className="relative">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-white/10 backdrop-blur-sm overflow-hidden border-2 border-white/15 shadow-lg">
                {primaryImage ? (
                  <img src={primaryImage} alt={p.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full grid place-items-center">
                    <Package size={36} className="text-white/40" />
                  </div>
                )}
              </div>
              {/* Status dot */}
              <div className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-full ${p.isActive ? 'bg-emerald-500' : 'bg-red-400'} border-[3px] border-[#2B221D] shadow-md`} />
            </div>

            {/* Name & Meta */}
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2.5 mb-1.5">
                <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">{p.name}</h1>
                <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${p.isActive ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-600 border border-red-200'}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${p.isActive ? 'bg-emerald-500' : 'bg-red-400'}`} />
                  {p.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-white/60 text-sm">
                {p.sku && (
                  <span className="flex items-center gap-1.5">
                    <Tag size={14} /> SKU: <span className="font-mono text-white/80">{p.sku}</span>
                  </span>
                )}
                {p.barcode && (
                  <span className="flex items-center gap-1.5">
                    <BarChart3 size={14} /> Barcode: <span className="font-mono text-white/80">{p.barcode}</span>
                  </span>
                )}
                {p.category?.name && (
                  <span className="flex items-center gap-1.5">
                    <Layers size={14} /> {p.category.name}
                  </span>
                )}
                {p.brand?.name && (
                  <span className="flex items-center gap-1.5">
                    <Box size={14} /> {p.brand.name}
                  </span>
                )}
              </div>
            </div>

            {/* Tags */}
            {activeTags.length > 0 && (
              <div className="hidden md:flex flex-wrap gap-2">
                {activeTags.map(([key, tag]) => {
                  const Icon = tag.icon;
                  return (
                    <span key={key} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold ${tag.bg} ${tag.text} border ${tag.border}`}>
                      <Icon size={13} /> {tag.label}
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* \u2550\u2550\u2550 STAT CARDS \u2550\u2550\u2550 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          {
            label: 'Selling Price', icon: IndianRupee, accent: 'bg-emerald-50', iconColor: 'text-emerald-600',
            displayValue: inr(p.price),
            sub: discount > 0 ? `${discount}% off MRP ${inr(p.mrp)}` : 'No discount',
          },
          {
            label: 'Stock Level', icon: Archive, accent: sc.bg, iconColor: sc.text,
            displayValue: `${p.stock ?? 0}`,
            sub: sc.label,
          },
          {
            label: 'Category', icon: Layers, accent: 'bg-violet-50', iconColor: 'text-violet-600',
            displayValue: p.category?.name || 'None',
            sub: p.brand?.name || 'No brand',
          },
          {
            label: 'Variants', icon: Layers, accent: 'bg-amber-50', iconColor: 'text-amber-600',
            displayValue: `${variants.length}`,
            sub: hasVariants ? `${variants.length} option${variants.length !== 1 ? 's' : ''}` : 'No variants',
          },
        ].map(stat => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="card !p-4 sm:!p-5 group hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 relative overflow-hidden">
              <div className={`absolute -top-6 -right-6 w-16 h-16 rounded-full ${stat.accent} opacity-50 group-hover:opacity-80 transition-opacity duration-500`} />
              <div className="relative z-10">
                <div className="flex items-center gap-2 mb-3">
                  <span className={`w-9 h-9 rounded-xl ${stat.accent} grid place-items-center ${stat.iconColor}`}>
                    <Icon size={17} />
                  </span>
                  <span className="text-[11px] uppercase tracking-wider text-muted font-bold">{stat.label}</span>
                </div>
                <div className="text-2xl sm:text-[28px] font-bold text-ink tnum leading-none">{stat.displayValue}</div>
                <div className="text-[11px] text-muted mt-1.5">{stat.sub}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* \u2550\u2550\u2550 MAIN CONTENT \u2550\u2550\u2550 */}
      <div className="grid md:grid-cols-3 gap-4 sm:gap-6">

        {/* ─── Left Column ─── */}
        <div className="space-y-4 sm:space-y-5">

          {/* Pricing Card */}
          <div className="card">
            <h3 className="text-sm font-bold text-ink flex items-center gap-2 mb-4">
              <span className="w-1.5 h-5 rounded-full bg-emerald-500" />
              Pricing Details
            </h3>
            <div className="space-y-0">
              {[
                { label: 'Selling Price', value: inr(p.price), bold: true },
                { label: 'MRP', value: inr(p.mrp), strikethrough: discount > 0 },
                discount > 0 && { label: 'Discount', value: `${discount}% OFF`, isGreen: true },
                { label: 'GST Rate', value: p.gstRate ? `${p.gstRate}%` : '0%' },
              ].filter(Boolean).map((row, i, arr) => (
                <div key={row.label} className={`flex justify-between items-center py-3 ${i < arr.length - 1 ? 'border-b border-line' : ''}`}>
                  <span className="text-sm text-muted">{row.label}</span>
                  <span className={`text-sm font-semibold tnum ${row.isGreen ? 'text-ok' : row.strikethrough ? 'line-through text-muted' : 'text-ink'} ${row.bold ? 'text-base' : ''}`}>{row.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Stock Level */}
          <div className="card">
            <h3 className="text-sm font-bold text-ink flex items-center gap-2 mb-4">
              <span className={`w-1.5 h-5 rounded-full ${sc.bar}`} />
              Inventory
            </h3>
            <div className="flex items-center gap-3 mb-3">
              <div className={`w-10 h-10 rounded-xl ${sc.bg} grid place-items-center ${sc.text}`}>
                {stockLevel === 'out' ? <AlertTriangle size={18} /> : <Archive size={18} />}
              </div>
              <div>
                <div className="text-2xl font-bold text-ink tnum">{p.stock ?? 0} <span className="text-sm text-muted font-normal">/ {p.unit || 'units'}</span></div>
                <div className={`text-xs font-semibold ${sc.text}`}>{sc.label} {hasVariants ? '• Total across variants' : ''}</div>
              </div>
            </div>
            {/* Stock bar */}
            <div className="stock-bar mt-2">
              <div className={`stock-bar-fill ${stockLevel === 'healthy' ? 'healthy' : stockLevel === 'low' ? 'warning' : 'critical'}`} style={{ width: `${Math.min(100, (p.stock / Math.max(p.lowStockThreshold || 10, p.stock) * 100))}%` }} />
            </div>
            {p.lowStockThreshold && (
              <p className="text-[11px] text-muted mt-2">Low stock threshold: {p.lowStockThreshold} units</p>
            )}
          </div>

          {/* Classification */}
          <div className="card">
            <h3 className="text-sm font-bold text-ink flex items-center gap-2 mb-4">
              <span className="w-1.5 h-5 rounded-full bg-accent" />
              Classification
            </h3>
            <div className="space-y-3.5">
              {[
                { icon: Tag, label: 'Category', value: p.category?.name || 'Uncategorized' },
                { icon: Box, label: 'Brand', value: p.brand?.name || 'No Brand' },
                { icon: Globe, label: 'Origin', value: p.countryOfOrigin || 'India' },
              ].map(item => {
                const Ic = item.icon;
                return (
                  <div key={item.label} className="flex items-center gap-3 group/item">
                    <div className="w-9 h-9 rounded-xl bg-surface-2 grid place-items-center text-muted group-hover/item:bg-accent/10 group-hover/item:text-accent transition-colors duration-200">
                      <Ic size={16} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] text-muted uppercase tracking-wider font-semibold">{item.label}</p>
                      <p className="text-sm font-medium text-ink truncate mt-0.5">{item.value}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Tags (mobile-visible) */}
          {activeTags.length > 0 && (
            <div className="card md:hidden">
              <h3 className="text-sm font-bold text-ink flex items-center gap-2 mb-3">
                <span className="w-1.5 h-5 rounded-full bg-amber-500" />
                Product Tags
              </h3>
              <div className="flex flex-wrap gap-2">
                {activeTags.map(([key, tag]) => {
                  const Icon = tag.icon;
                  return (
                    <span key={key} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold ${tag.bg} ${tag.text} border ${tag.border}`}>
                      <Icon size={13} /> {tag.label}
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* ─── Right Column ─── */}
        <div className="md:col-span-2 space-y-4 sm:space-y-5">

          {/* Description & Specifications */}
          <div className="card p-0 overflow-hidden">
            <div className="px-5 py-4 border-b border-line flex items-center justify-between">
              <h3 className="text-sm font-bold text-ink flex items-center gap-2">
                <span className="w-1.5 h-5 rounded-full bg-blue-500" />
                Description & Specifications
              </h3>
            </div>
            <div className="p-5 space-y-5">
              {p.shortDescription && (
                <div>
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-muted mb-2">Short Description</h4>
                  <p className="text-sm text-ink-2 leading-relaxed bg-surface-2 p-4 rounded-xl">{p.shortDescription}</p>
                </div>
              )}
              {p.description && (
                <div>
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-muted mb-2">Full Description</h4>
                  <p className="text-sm text-ink-2 leading-relaxed whitespace-pre-wrap">{p.description}</p>
                </div>
              )}
              {!p.shortDescription && !p.description && (
                <p className="text-sm text-muted py-4 text-center">No description available.</p>
              )}

              {/* Spec grid */}
              <div className="grid sm:grid-cols-2 gap-3 pt-3 border-t border-line">
                {[
                  { icon: Weight, label: 'Weight', value: p.weight ? `${p.weight} ${p.weightUnit || 'g'}` : null },
                  { icon: Clock, label: 'Shelf Life', value: p.shelfLife ? `${p.shelfLife} ${p.shelfLifeUnit || 'days'}` : null },
                  { icon: Factory, label: 'Manufacturer', value: p.manufacturer },
                  { icon: Percent, label: 'GST Rate', value: p.gstRate ? `${p.gstRate}%` : '0%' },
                ].map(spec => {
                  const Ic = spec.icon;
                  return (
                    <div key={spec.label} className="flex items-center gap-3 p-3 rounded-xl bg-surface-2/50 group/spec">
                      <div className="w-8 h-8 rounded-lg bg-surface-3 grid place-items-center text-muted group-hover/spec:text-accent transition-colors">
                        <Ic size={15} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] text-muted uppercase tracking-wider font-semibold">{spec.label}</p>
                        <p className="text-sm font-medium text-ink truncate">{spec.value || '\u2014'}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Variants */}
          {hasVariants && (
            <div className="card p-0 overflow-hidden">
              <div className="px-5 py-4 border-b border-line flex items-center justify-between">
                <h3 className="text-sm font-bold text-ink flex items-center gap-2">
                  <span className="w-1.5 h-5 rounded-full bg-violet-500" />
                  Variants
                  <span className="ml-1 px-2 py-0.5 rounded-full bg-violet-50 text-violet-600 text-[11px] font-bold">{variants.length}</span>
                </h3>
              </div>
              <div className="divide-y divide-line">
                {variants.map((v, i) => (
                  <div key={v.id || i} className="flex items-center gap-4 px-5 py-3.5 hover:bg-surface-2/50 transition-colors">
                    <div className="w-10 h-10 rounded-xl bg-violet-50 grid place-items-center text-violet-600 shrink-0">
                      <Layers size={17} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-ink">{v.name || v.variantName || `Variant ${i + 1}`}</p>
                      <div className="flex items-center gap-2 text-xs text-muted mt-0.5">
                        {v.sku && <span>SKU: {v.sku}</span>}
                        {v.weight && <span>{v.weight}{v.weightUnit || 'g'}</span>}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-bold text-ink tnum">{inr(v.price)}</div>
                      <div className={`text-[11px] font-semibold ${(v.stock ?? 0) > 0 ? 'text-ok' : 'text-bad'}`}>
                        {v.stock ?? 0} in stock
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Ingredients & Nutrition */}
          <div className="card p-0 overflow-hidden">
            <div className="px-5 py-4 border-b border-line">
              <h3 className="text-sm font-bold text-ink flex items-center gap-2">
                <span className="w-1.5 h-5 rounded-full bg-emerald-500" />
                Ingredients & Nutrition
              </h3>
            </div>
            <div className="p-5 space-y-5">
              <div>
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-muted mb-2">Ingredients</h4>
                <p className="text-sm text-ink-2 leading-relaxed">{p.ingredients || '\u2014'}</p>
              </div>
              {p.storageInstructions && (
                <div>
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-muted mb-2">Storage Instructions</h4>
                  <p className="text-sm text-ink-2 leading-relaxed bg-surface-2 p-4 rounded-xl">{p.storageInstructions}</p>
                </div>
              )}

              {p.nutritionFacts && p.nutritionFacts.length > 0 && (
                <div className="pt-2">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-muted mb-3">Nutrition Facts</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {p.nutritionFacts.map((fact, i) => (
                      <div key={i} className="p-3.5 rounded-xl border border-line bg-surface-2/50 text-center hover:border-line-strong hover:shadow-sm transition-all duration-200">
                        <div className="text-[11px] text-muted mb-1 uppercase tracking-wider">{fact.name}</div>
                        <div className="text-sm font-bold text-ink tnum">{fact.value}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

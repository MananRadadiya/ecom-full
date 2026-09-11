import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import inventoryService from '../../lib/inventoryService';
import toast from 'react-hot-toast';
import { useConfirm } from '../../context/ConfirmContext';
import Select from '../../components/ui/Select';
import { DatePicker } from '../../components/ui/date-picker';
import { Package, TrendingDown, AlertTriangle, ArrowDownUp, ClipboardList, Calendar, Layers, Download, Plus, ArrowRight, Search, Boxes, ChevronDown, ChevronRight, ShoppingBag } from 'lucide-react';
import TabBar from '../../components/ui/TabBar';
import StockLevelBar from '../../components/ui/StockLevelBar';
import Pagination from '../../components/ui/Pagination';
import FallbackImage from '../../components/ui/FallbackImage';

const WAREHOUSES = ['Main Warehouse', 'Cold Storage A', 'Retail Store Front'];

const TABS = [
  { key: 'overview', label: 'Overview', icon: Package },
  { key: 'stock', label: 'Stocks', icon: Boxes },
  { key: 'log', label: 'Movement Log', icon: ClipboardList },
  { key: 'batches', label: 'Batch Tracking', icon: Layers },
  { key: 'expiring', label: 'Expiring Soon', icon: Calendar },
];

const OP_TYPES = [
  { value: '', label: 'All Types' },
  { value: 'stockIn', label: 'Stock In' },
  { value: 'stockOut', label: 'Stock Out' },
  { value: 'adjustment', label: 'Adjustment' },
  { value: 'purchase', label: 'Purchase' },
  { value: 'damage', label: 'Damage' },
];

const TYPE_COLORS = {
  stockIn: { bg: 'bg-emerald-50', text: 'text-emerald-600', border: 'border-l-emerald-500' },
  purchase: { bg: 'bg-emerald-50', text: 'text-emerald-600', border: 'border-l-emerald-500' },
  stockOut: { bg: 'bg-amber-50', text: 'text-amber-600', border: 'border-l-amber-500' },
  damage: { bg: 'bg-red-50', text: 'text-red-600', border: 'border-l-red-500' },
  adjustment: { bg: 'bg-blue-50', text: 'text-blue-600', border: 'border-l-blue-500' },
  transfer: { bg: 'bg-purple-50', text: 'text-purple-600', border: 'border-l-purple-500' },
};

// Animated counter hook
function useAnimatedCounter(target, duration = 800) {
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

export default function Inventory() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');

  // Overview
  const [low, setLow] = useState([]);
  const [out, setOut] = useState([]);
  const [totalProducts, setTotalProducts] = useState(0);
  const [allProducts, setAllProducts] = useState([]);
  const [ovLoading, setOvLoading] = useState(true);

  // Log
  const [logs, setLogs] = useState([]);
  const [logMeta, setLogMeta] = useState({});
  const [logLoading, setLogLoading] = useState(false);
  const [logError, setLogError] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);
  const [typeFilter, setTypeFilter] = useState('');
  const [productFilter, setProductFilter] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  // Batches
  const [batches, setBatches] = useState([]);
  const [batchLoading, setBatchLoading] = useState(false);
  const [batchPage, setBatchPage] = useState(1);
  const [batchLimit, setBatchLimit] = useState(15);

  // Expiring
  const [expiring, setExpiring] = useState([]);
  const [expLoading, setExpLoading] = useState(false);
  const [expDays, setExpDays] = useState(30);
  const [expPage, setExpPage] = useState(1);
  const [expLimit, setExpLimit] = useState(15);

  // Stocks tab state
  const [stockStatusFilter, setStockStatusFilter] = useState('all');
  const [stockCategoryFilter, setStockCategoryFilter] = useState('');
  const [expandedProductIds, setExpandedProductIds] = useState(new Set());
  const [stockPage, setStockPage] = useState(1);
  const [stockLimit, setStockLimit] = useState(15);

  const toggleExpand = (productId) => {
    setExpandedProductIds(prev => {
      const next = new Set(prev);
      if (next.has(productId)) next.delete(productId);
      else next.add(productId);
      return next;
    });
  };

  const expandAll = () => {
    setExpandedProductIds(new Set(allProducts.map(p => p.id || p._id)));
  };

  const collapseAll = () => {
    setExpandedProductIds(new Set());
  };

  const categoriesList = useMemo(() => {
    const map = new Map();
    allProducts.forEach(p => {
      if (p.category?.id && p.category?.name) {
        map.set(String(p.category.id), p.category.name);
      }
    });
    return Array.from(map.entries()).map(([value, label]) => ({ value, label }));
  }, [allProducts]);

  const stockStats = useMemo(() => {
    let inStock = 0;
    let lowStock = 0;
    let outStock = 0;
    let withVariants = 0;
    let totalStockUnits = 0;

    allProducts.forEach(p => {
      const stockNum = Number(p.stock || 0);
      const th = p.lowStockThreshold || 10;
      totalStockUnits += stockNum;

      if (stockNum === 0) outStock++;
      else if (stockNum <= th) lowStock++;
      else inStock++;

      if (p.hasVariants || p.has_variants || (p.variants && p.variants.length > 0)) {
        withVariants++;
      }
    });

    return { inStock, lowStock, outStock, withVariants, total: allProducts.length, totalStockUnits };
  }, [allProducts]);

  const filteredStockProducts = allProducts.filter(p => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch = !q || 
      p.name?.toLowerCase().includes(q) ||
      p.sku?.toLowerCase().includes(q) ||
      p.category?.name?.toLowerCase().includes(q) ||
      p.variants?.some(v => v.name?.toLowerCase().includes(q) || v.sku?.toLowerCase().includes(q));

    if (!matchesSearch) return false;

    if (stockCategoryFilter && String(p.category?.id || p.categoryId) !== String(stockCategoryFilter)) {
      return false;
    }

    const stockNum = Number(p.stock || 0);
    const threshold = p.lowStockThreshold || 10;
    if (stockStatusFilter === 'in-stock') return stockNum > threshold;
    if (stockStatusFilter === 'low-stock') return stockNum > 0 && stockNum <= threshold;
    if (stockStatusFilter === 'out-of-stock') return stockNum === 0;
    if (stockStatusFilter === 'with-variants') return p.hasVariants || p.has_variants || (p.variants && p.variants.length > 0);

    return true;
  });

  const paginatedStockProducts = filteredStockProducts.slice((stockPage - 1) * stockLimit, stockPage * stockLimit);

  // Animated counters
  const animTotal = useAnimatedCounter(totalProducts);
  const animLow = useAnimatedCounter(low.length);
  const animOut = useAnimatedCounter(out.length);
  const totalValue = allProducts.reduce((sum, p) => sum + (p.stock * p.price), 0);
  const animValue = useAnimatedCounter(totalValue);

  const loadOverview = useCallback(async () => {
    setOvLoading(true);
    try {
      const [l, o, p] = await Promise.all([
        inventoryService.lowStock(),
        inventoryService.outOfStock(),
        inventoryService.products({ limit: 1000 })
      ]);
      setLow(l.data || []);
      setOut(o.data || []);
      setAllProducts(p.data || []);
      setTotalProducts(p.meta?.totalItems || p.data?.length || 0);
    } catch (err) { toast.error(err.message); }
    finally { setOvLoading(false); }
  }, []);

  const loadLogs = useCallback(async () => {
    setLogLoading(true);
    setLogError('');
    try {
      const res = await inventoryService.logs({ page, limit, type: typeFilter || undefined, product: productFilter || undefined, from: from || undefined, to: to || undefined });
      setLogs(res.data || []);
      setLogMeta(res.meta || {});
    } catch (err) { setLogError(err.message || 'Failed to load log'); toast.error(err.message); }
    finally { setLogLoading(false); }
  }, [page, limit, typeFilter, productFilter, from, to]);

  const loadBatches = useCallback(async () => {
    setBatchLoading(true);
    try {
      const res = await inventoryService.batches();
      setBatches(res.data || []);
    } catch (err) { toast.error(err.message); }
    finally { setBatchLoading(false); }
  }, []);

  const loadExpiring = useCallback(async () => {
    setExpLoading(true);
    try {
      const res = await inventoryService.expiring({ days: expDays, limit: 100 });
      setExpiring(res.data || []);
    } catch (err) { toast.error(err.message); }
    finally { setExpLoading(false); }
  }, [expDays]);

  useEffect(() => { if (tab === 'overview' || tab === 'stock') loadOverview(); }, [tab, loadOverview]);
  useEffect(() => { if (tab === 'log') loadLogs(); }, [tab, loadLogs]);
  useEffect(() => { if (tab === 'batches') loadBatches(); }, [tab, loadBatches]);
  useEffect(() => { if (tab === 'expiring') loadExpiring(); }, [tab, loadExpiring]);

  const refreshActive = () => {
    if (tab === 'overview' || tab === 'stock') loadOverview();
    else if (tab === 'log') loadLogs();
    else if (tab === 'batches') loadBatches();
    else loadExpiring();
  };

  const downloadPdf = async () => {
    const toastId = toast.loading('Generating report...');
    try {
      const res = await inventoryService.products({ limit: 10000 });
      const products = res.data || [];
      const printWindow = window.open('', '_blank');
      printWindow.document.write(`<html><head><title>Inventory Report</title><style>body{font-family:system-ui,sans-serif;padding:24px;color:#241B16}table{width:100%;border-collapse:collapse;margin-top:16px;font-size:13px}th,td{border:1px solid #E8DED2;padding:8px 12px;text-align:left}th{background:#FAF7F2;font-weight:600;text-transform:uppercase;font-size:11px;letter-spacing:0.05em}h2{margin-bottom:4px}p{margin-top:0;color:#766A61;font-size:13px}.low{color:#E79A2B;font-weight:600}.out{color:#D94C3D;font-weight:600}.ok{color:#22A06B}</style></head><body><h2>Inventory Report</h2><p>Generated: ${new Date().toLocaleString()} • Total: ${products.length} products</p><table><thead><tr><th>SKU</th><th>Name</th><th>Price</th><th>Stock</th><th>Value</th><th>Status</th></tr></thead><tbody>${products.map(p => {const status = p.stock === 0 ? '<span class="out">Out of Stock</span>' : p.stock <= (p.lowStockThreshold || 10) ? '<span class="low">Low Stock</span>' : '<span class="ok">In Stock</span>'; return `<tr><td>${p.sku || '-'}</td><td>${p.name}</td><td>₹${p.price}</td><td>${p.stock}</td><td>₹${(p.stock * p.price).toLocaleString()}</td><td>${status}</td></tr>`;}).join('')}</tbody></table><script>window.onload=()=>window.print()</script></body></html>`);
      printWindow.document.close();
      toast.success('Report ready!', { id: toastId });
    } catch (err) { toast.error('Failed to generate report', { id: toastId }); }
  };

  const filteredLow = low.filter(p => p.name?.toLowerCase().includes(searchQuery.toLowerCase()));
  const filteredOut = out.filter(p => p.name?.toLowerCase().includes(searchQuery.toLowerCase()));
  const filteredLogs = logs.filter(l => l.product?.name?.toLowerCase().includes(searchQuery.toLowerCase()));
  const filteredBatches = batches.filter(b => b.product?.name?.toLowerCase().includes(searchQuery.toLowerCase()));
  const filteredExpiring = expiring.filter(b => b.product?.name?.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <div className="animate-slide-up space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-0">
        <div>
          <h1 className="text-[clamp(1.5rem,2.4vw,2rem)]">Inventory</h1>
          <p className="text-sm text-muted mt-1">Stock movements, batches and expiry. Every change is audit-logged.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={downloadPdf} className="btn btn-secondary btn-sm"><Download size={15} /> Report</button>
          <button onClick={() => navigate('/inventory/stock-in')} className="btn btn-primary btn-sm"><Plus size={15} /> Stock In</button>
          <button onClick={() => navigate('/inventory/purchase')} className="btn btn-secondary btn-sm">Purchase</button>
          <button onClick={() => navigate('/inventory/stock-out')} className="btn btn-secondary btn-sm">Stock Out</button>
          <button onClick={() => navigate('/inventory/damage')} className="btn btn-secondary btn-sm">Damage</button>
          <button onClick={() => navigate('/inventory/adjustment')} className="btn btn-secondary btn-sm">Adjust</button>
        </div>
      </div>

      {/* Animated Tab Bar & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <TabBar tabs={TABS} activeKey={tab} onChange={setTab} />
        
        <div className="relative w-full sm:w-[260px] shrink-0">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input 
            type="search" 
            placeholder="Search products..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="form-input pl-9 !h-9 text-[13px] w-full"
            style={{ background: 'var(--paper)' }}
          />
        </div>
      </div>

      {/* ── Overview Tab ── */}
      {tab === 'overview' && (
        <div className="space-y-6">
          {ovLoading ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[1,2,3,4].map(i => <div key={i} className="card py-5 px-4"><div className="skeleton h-3 w-20 mb-3" /><div className="skeleton h-7 w-16" /></div>)}
            </div>
          ) : (
            <>
              {/* Stat Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="card py-5 px-5">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 grid place-items-center text-blue-600"><Package size={18} /></div>
                    <span className="text-xs text-muted uppercase tracking-wider font-semibold">Total Products</span>
                  </div>
                  <p className="text-2xl font-bold text-ink tnum">{animTotal}</p>
                </div>
                <div className="card py-5 px-5">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 grid place-items-center text-emerald-600"><TrendingDown size={18} /></div>
                    <span className="text-xs text-muted uppercase tracking-wider font-semibold">Stock Value</span>
                  </div>
                  <p className="text-2xl font-bold text-ink tnum">₹{animValue.toLocaleString()}</p>
                </div>
                <div className="card py-5 px-5">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-xl bg-amber-50 grid place-items-center text-amber-600"><AlertTriangle size={18} /></div>
                    <span className="text-xs text-muted uppercase tracking-wider font-semibold">Low Stock</span>
                  </div>
                  <p className="text-2xl font-bold text-warn tnum">{animLow}</p>
                </div>
                <div className="card py-5 px-5">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-xl bg-red-50 grid place-items-center text-red-600"><Package size={18} /></div>
                    <span className="text-xs text-muted uppercase tracking-wider font-semibold">Out of Stock</span>
                  </div>
                  <p className="text-2xl font-bold text-bad tnum">{animOut}</p>
                </div>
              </div>

              {/* Stock Lists */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="card">
                  <h3 className="text-sm font-semibold text-ink mb-4 flex items-center gap-2">
                    <AlertTriangle size={16} className="text-warn" /> Low Stock Items
                  </h3>
                  {filteredLow.length === 0 ? <p className="text-muted text-sm">{searchQuery ? 'No matching low stock products' : 'All products have sufficient stock ✅'}</p> : (
                    <div className="space-y-3 max-h-[300px] overflow-auto custom-scrollbar pr-2">
                      {filteredLow.map((p) => (
                        <div key={p.id || p._id} className="flex items-center justify-between gap-3">
                          <span className="text-sm text-ink truncate">{p.name}</span>
                          <div className="flex items-center gap-3 shrink-0">
                            <div className="w-20">
                              <StockLevelBar current={p.stock} threshold={p.lowStockThreshold || 10} />
                            </div>
                            <span className="badge badge-warning tnum w-12 justify-center">{p.stock}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="card">
                  <h3 className="text-sm font-semibold text-ink mb-4 flex items-center gap-2">
                    <Package size={16} className="text-bad" /> Out of Stock
                  </h3>
                  {filteredOut.length === 0 ? <p className="text-muted text-sm">{searchQuery ? 'No matching out of stock products' : 'Nothing out of stock ✅'}</p> : (
                    <div className="space-y-3 max-h-[300px] overflow-auto custom-scrollbar pr-2">
                      {filteredOut.map((p) => (
                        <div key={p.id || p._id} className="flex items-center justify-between gap-3 py-1">
                          <span className="text-sm text-ink truncate">{p.name}</span>
                          <div className="flex items-center gap-2">
                            <span className="badge badge-error">0 units</span>
                            <button onClick={() => navigate('/inventory/stock-in')} className="text-xs text-accent hover:text-accent-hover font-semibold">Restock</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ── Stocks Tab (Full Product & Variant Inventory) ── */}
      {tab === 'stock' && (
        <div className="space-y-4">
          {/* Top Filter & Controls Bar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-paper p-4 rounded-2xl border border-line shadow-sm">
            {/* Filter Chips */}
            <div className="flex flex-wrap items-center gap-2">
              {[
                { key: 'all', label: `All Products (${stockStats.total})` },
                { key: 'in-stock', label: `In Stock (${stockStats.inStock})`, color: 'text-ok hover:bg-ok/10' },
                { key: 'low-stock', label: `Low Stock (${stockStats.lowStock})`, color: 'text-warn hover:bg-warn/10' },
                { key: 'out-of-stock', label: `Out of Stock (${stockStats.outStock})`, color: 'text-bad hover:bg-bad/10' },
                { key: 'with-variants', label: `Has Variants (${stockStats.withVariants})` },
              ].map(chip => (
                <button
                  key={chip.key}
                  onClick={() => { setStockStatusFilter(chip.key); setStockPage(1); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    stockStatusFilter === chip.key
                      ? 'bg-ink text-paper shadow-sm'
                      : `bg-surface-2 text-muted hover:text-ink ${chip.color || ''}`
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>

            {/* Category dropdown & Expand All */}
            <div className="flex items-center gap-2.5 shrink-0">
              <div className="w-44">
                <Select
                  value={stockCategoryFilter}
                  onChange={(e) => { setStockCategoryFilter(e.target.value); setStockPage(1); }}
                  options={[
                    { label: 'All Categories', value: '' },
                    ...categoriesList
                  ]}
                />
              </div>
              <button 
                onClick={expandedProductIds.size > 0 ? collapseAll : expandAll} 
                className="btn btn-secondary btn-sm text-xs font-semibold whitespace-nowrap"
                title={expandedProductIds.size > 0 ? 'Collapse all variant tables' : 'Expand all variant tables'}
              >
                <Layers size={14} />
                {expandedProductIds.size > 0 ? 'Collapse All' : 'Expand All'}
              </button>
            </div>
          </div>

          {/* Stock Table Card */}
          <div className="card !p-0 overflow-hidden flex flex-col">
            <div className="overflow-auto max-h-[calc(100vh-280px)] custom-scrollbar">
              {ovLoading ? (
                <div className="p-12 grid place-items-center"><span className="spinner spinner-lg" /></div>
              ) : filteredStockProducts.length === 0 ? (
                <div className="empty-state py-12">
                  <div className="w-14 h-14 rounded-2xl bg-surface-3 grid place-items-center text-line-strong mb-3"><Boxes size={24} /></div>
                  <div className="empty-state-title">No products found</div>
                  <p className="empty-state-description">Try adjusting your search query or status filter.</p>
                </div>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th style={{ width: 44 }}></th>
                      <th>Product</th>
                      <th>Category</th>
                      <th>SKU</th>
                      <th>Price</th>
                      <th>Stock Left</th>
                      <th>Status</th>
                      <th className="text-right">Quick Actions</th>
                    </tr>
                  </thead>
                  {paginatedStockProducts.map((p) => {
                      const hasVariants = (p.hasVariants || p.has_variants) && p.variants?.length > 0;
                      const isExpanded = expandedProductIds.has(p.id || p._id);
                      const stockNum = Number(p.stock || 0);
                      const threshold = p.lowStockThreshold || 10;
                      const status = stockNum === 0 ? 'out' : stockNum <= threshold ? 'low' : 'ok';

                      return (
                        <tbody key={`prod-group-${p.id || p._id}`}>
                          <tr 
                            className={`group transition-colors ${hasVariants ? 'cursor-pointer hover:bg-surface-2/40' : ''}`}
                            onClick={() => hasVariants && toggleExpand(p.id || p._id)}
                          >
                            <td className="text-center pl-4 pr-1">
                              {hasVariants ? (
                                <button 
                                  type="button" 
                                  onClick={(e) => { e.stopPropagation(); toggleExpand(p.id || p._id); }}
                                  className="w-7 h-7 rounded-lg grid place-items-center text-muted hover:text-ink hover:bg-surface-3 transition-colors"
                                  title={isExpanded ? 'Collapse variants' : 'Expand variants'}
                                >
                                  {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                                </button>
                              ) : (
                                <span className="w-2 h-2 rounded-full bg-line-strong inline-block" />
                              )}
                            </td>
                            <td>
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-lg bg-surface-2 overflow-hidden shrink-0 grid place-items-center border border-line relative">
                                  <FallbackImage src={p.thumbnail} alt={p.name} className="w-full h-full object-cover" icon={ShoppingBag} iconSize={16} />
                                </div>
                                <div className="min-w-0">
                                  <div className="font-semibold text-ink text-sm truncate max-w-[220px]">{p.name}</div>
                                  {hasVariants ? (
                                    <div className="flex items-center gap-1.5 mt-0.5">
                                      <span className="inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-bold bg-violet-50 text-violet-600 border border-violet-200/50">
                                        {p.variants.length} variants
                                      </span>
                                    </div>
                                  ) : (
                                    <span className="text-[11px] text-muted font-mono">{p.sku || '—'}</span>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td>
                              <span className="text-xs text-muted font-medium">{p.category?.name || '—'}</span>
                            </td>
                            <td>
                              <span className="text-xs text-muted font-mono">{p.sku || (hasVariants ? `${p.variants.length} SKUs` : '—')}</span>
                            </td>
                            <td>
                              <span className="text-sm font-semibold text-ink tnum">₹{p.price}</span>
                            </td>
                            <td>
                              <div className="w-24">
                                <div className="flex items-center justify-between mb-1">
                                  <span className={`font-bold tnum text-sm ${status === 'ok' ? 'text-ok' : status === 'low' ? 'text-warn' : 'text-bad'}`}>
                                    {stockNum} units
                                  </span>
                                </div>
                                <StockLevelBar current={stockNum} threshold={threshold} />
                              </div>
                            </td>
                            <td>
                              <span className={`badge ${status === 'ok' ? 'badge-success' : status === 'low' ? 'badge-warning' : 'badge-error'}`}>
                                {status === 'ok' ? 'In Stock' : status === 'low' ? 'Low Stock' : 'Out of Stock'}
                              </span>
                            </td>
                            <td className="text-right" onClick={(e) => e.stopPropagation()}>
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  onClick={() => navigate(`/inventory/stock-in?productId=${p.id || p._id}`)}
                                  className="btn btn-secondary btn-xs font-semibold"
                                  title="Add stock"
                                >
                                  <Plus size={12} /> Stock In
                                </button>
                                <button
                                  onClick={() => navigate(`/inventory/adjustment?productId=${p.id || p._id}`)}
                                  className="btn btn-secondary btn-xs font-semibold"
                                  title="Adjust stock"
                                >
                                  Adjust
                                </button>
                              </div>
                            </td>
                          </tr>

                          {/* Expanded Variants Sub-Table */}
                          {hasVariants && isExpanded && (
                            <tr className="bg-surface-2/40 border-l-4 border-l-accent">
                              <td colSpan={8} className="!p-0">
                                <div className="py-3 px-4 sm:pl-14 sm:pr-6 bg-surface-2/20 space-y-2.5">
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                      <Layers size={14} className="text-accent" />
                                      <span className="text-xs font-bold text-ink uppercase tracking-wider">
                                        Variants for {p.name}
                                      </span>
                                    </div>
                                    <span className="text-xs text-muted">
                                      Combined Stock: <strong className="text-ink font-bold">{stockNum} units</strong>
                                    </span>
                                  </div>

                                  <div className="border border-line rounded-xl overflow-hidden bg-paper shadow-sm">
                                    <table className="w-full text-left text-xs">
                                      <thead className="bg-surface-2/60 text-muted uppercase tracking-wider text-[10px] font-semibold border-b border-line">
                                        <tr>
                                          <th className="py-2.5 px-4">Variant Name / Size</th>
                                          <th className="py-2.5 px-4">SKU</th>
                                          <th className="py-2.5 px-4">Price / MRP</th>
                                          <th className="py-2.5 px-4">Stock Left</th>
                                          <th className="py-2.5 px-4">Status</th>
                                          <th className="py-2.5 px-4 text-right">Actions</th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-line">
                                        {p.variants.map((v, vIdx) => {
                                          const vStock = Number(v.stock ?? 0);
                                          const vStatus = vStock === 0 ? 'out' : vStock <= threshold ? 'low' : 'ok';
                                          return (
                                            <tr key={v.id || vIdx} className="hover:bg-surface-2/30 transition-colors">
                                              <td className="py-2.5 px-4 font-semibold text-ink flex items-center gap-2">
                                                <span className="w-2 h-2 rounded-full bg-accent/70 shrink-0" />
                                                {v.name}
                                              </td>
                                              <td className="py-2.5 px-4 font-mono text-muted">{v.sku || '—'}</td>
                                              <td className="py-2.5 px-4 font-semibold text-ink">
                                                ₹{v.price} {v.mrp > v.price && <span className="line-through text-muted text-[10px] ml-1">₹{v.mrp}</span>}
                                              </td>
                                              <td className="py-2.5 px-4">
                                                <div className="w-24">
                                                  <span className={`font-bold tnum ${vStatus === 'ok' ? 'text-ok' : vStatus === 'low' ? 'text-warn' : 'text-bad'}`}>
                                                    {vStock} units
                                                  </span>
                                                  <StockLevelBar current={vStock} threshold={threshold} />
                                                </div>
                                              </td>
                                              <td className="py-2.5 px-4">
                                                <span className={`badge ${vStatus === 'ok' ? 'badge-success' : vStatus === 'low' ? 'badge-warning' : 'badge-error'}`}>
                                                  {vStatus === 'ok' ? 'In Stock' : vStatus === 'low' ? 'Low Stock' : 'Out of Stock'}
                                                </span>
                                              </td>
                                              <td className="py-2.5 px-4 text-right">
                                                <div className="flex items-center justify-end gap-1.5">
                                                  <button
                                                    onClick={() => navigate(`/inventory/stock-in?productId=${p.id || p._id}&variantId=${v.id}`)}
                                                    className="btn btn-secondary btn-xs font-semibold"
                                                    title={`Stock in for ${v.name}`}
                                                  >
                                                    <Plus size={11} /> Stock In
                                                  </button>
                                                  <button
                                                    onClick={() => navigate(`/inventory/adjustment?productId=${p.id || p._id}&variantId=${v.id}`)}
                                                    className="btn btn-secondary btn-xs font-semibold"
                                                    title={`Adjust stock for ${v.name}`}
                                                  >
                                                    Adjust
                                                  </button>
                                                </div>
                                              </td>
                                            </tr>
                                          );
                                        })}
                                      </tbody>
                                    </table>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </tbody>
                      );
                    })}
                </table>
              )}
            </div>
          </div>

          <Pagination
            page={stockPage}
            setPage={setStockPage}
            limit={stockLimit}
            setLimit={setStockLimit}
            totalPages={Math.ceil(filteredStockProducts.length / stockLimit) || 1}
            totalItems={filteredStockProducts.length}
          />
        </div>
      )}

      {/* ── Movement Log Tab ── */}
      {tab === 'log' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-3 p-4 bg-paper shadow-sm rounded-xl border border-line">
            <div className="w-full sm:w-48">
              <label className="block form-label mb-1">Type</label>
              <Select 
                value={typeFilter} 
                onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }} 
                options={OP_TYPES.map(o => ({ label: o.label, value: o.value }))}
              />
            </div>
            <div className="w-full sm:w-48">
              <label className="block form-label mb-1">Product ID</label>
              <input value={productFilter} onChange={(e) => setProductFilter(e.target.value)} className="form-input w-full font-mono text-sm" placeholder="Filter by product" />
            </div>
            <div className="w-full sm:w-auto">
              <label className="block form-label mb-1">From</label>
              <DatePicker value={from} onChange={(e) => setFrom(e.target.value)} className="w-full sm:w-40" />
            </div>
            <div className="w-full sm:w-auto">
              <label className="block form-label mb-1">To</label>
              <DatePicker value={to} onChange={(e) => setTo(e.target.value)} className="w-full sm:w-40" />
            </div>
            <button onClick={() => { setPage(1); loadLogs(); }} className="btn btn-secondary w-full sm:w-auto h-[42px] mt-auto">Apply</button>
          </div>

          <div className="card !p-0 overflow-hidden flex flex-col">
            <div className="overflow-auto max-h-[calc(100vh-280px)] custom-scrollbar">
              {logLoading ? (
                <div className="p-12 grid place-items-center"><span className="spinner spinner-lg" /></div>
              ) : logError ? (
                <div className="p-8 text-center"><p className="text-bad">⚠️ {logError}</p><button onClick={loadLogs} className="btn btn-secondary btn-sm mt-3">Retry</button></div>
              ) : filteredLogs.length === 0 ? (
                <div className="empty-state py-12">
                  <div className="w-14 h-14 rounded-2xl bg-surface-3 grid place-items-center text-line-strong mb-3"><ClipboardList size={24} /></div>
                  <div className="empty-state-title">No movements found</div>
                  <p className="empty-state-description">Try adjusting the filters or record a new movement.</p>
                </div>
              ) : (
                <div className="divide-y divide-line">
                  {filteredLogs.map((l, index) => {
                    const colors = TYPE_COLORS[l.type] || TYPE_COLORS.adjustment;
                    const isPositive = ['stockIn', 'purchase'].includes(l.type);
                    return (
                      <div key={(l.id || l._id || `log-${index}`)} className={`flex items-start gap-4 px-5 py-4 border-l-4 ${colors.border} hover:bg-surface-2/50 transition-colors`}>
                        <div className={`w-9 h-9 rounded-lg ${colors.bg} grid place-items-center ${colors.text} shrink-0 mt-0.5`}>
                          <ArrowDownUp size={16} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-semibold text-ink">{l.product?.name || '—'}</span>
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold ${colors.bg} ${colors.text}`}>{l.type}</span>
                          </div>
                          <div className="flex items-center gap-3 mt-1 text-xs text-muted">
                            <span className={`font-bold tnum ${isPositive ? 'text-ok' : 'text-bad'}`}>
                              {isPositive ? '+' : '-'}{l.quantity}
                            </span>
                            <span className="tnum">{l.previousStock} → {l.newStock}</span>
                            {l.reason && <span>• {l.reason}</span>}
                          </div>
                          {(l.batchNumber || l.reference) && (
                            <div className="flex gap-3 mt-1 text-xs text-muted/70">
                              {l.batchNumber && <span>Batch: {l.batchNumber}</span>}
                              {l.reference && <span>Ref: {l.reference}</span>}
                            </div>
                          )}
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs text-muted">{new Date(l.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</p>
                          <p className="text-[11px] text-muted/60">{new Date(l.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</p>
                          <p className="text-[11px] text-muted/60 mt-0.5">{l.createdBy?.name || 'System'}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
          <Pagination 
            page={page} 
            setPage={setPage} 
            limit={limit} 
            setLimit={setLimit} 
            totalPages={logMeta.totalPages} 
            totalItems={logMeta.totalItems} 
          />
        </div>
      )}

      {/* ── Batch Tracking Tab ── */}
      {tab === 'batches' && (
        <div className="space-y-4">
          <div className="card !p-0 overflow-hidden flex flex-col">
            <div className="overflow-auto max-h-[calc(100vh-240px)] custom-scrollbar">
              {batchLoading ? (
                <div className="p-12 grid place-items-center"><span className="spinner spinner-lg" /></div>
              ) : filteredBatches.length === 0 ? (
                <div className="empty-state py-12">
                  <div className="w-14 h-14 rounded-2xl bg-surface-3 grid place-items-center text-line-strong mb-3"><Layers size={24} /></div>
                  <div className="empty-state-title">No batches tracked</div>
                  <p className="empty-state-description">Batches are created when you add stock with a batch number.</p>
                </div>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Batch #</th>
                      <th>Warehouse</th>
                      <th>Initial</th>
                      <th>Available</th>
                      <th>Expiry</th>
                      <th>Added</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredBatches.slice((batchPage - 1) * batchLimit, batchPage * batchLimit).map((b, index) => {
                      const days = Math.ceil((new Date(b.expiryDate) - new Date()) / (1000 * 60 * 60 * 24));
                      const isExpiring = days <= 30 && days > 0;
                      const isExpired = days <= 0;
                      return (
                        <tr key={(b.id || b._id || `batch-${index}`)}>
                          <td className="text-sm font-medium text-ink">{b.product?.name || '—'}</td>
                          <td className="text-sm text-muted font-mono">{b.batchNumber}</td>
                          <td className="text-sm text-muted">{b.warehouse || '—'}</td>
                          <td className="text-sm text-muted tnum">{b.initialQuantity}</td>
                          <td>
                            <div className="w-20">
                              <div className="flex items-center justify-between mb-1">
                                <span className={`text-sm font-semibold tnum ${b.availableQuantity === 0 ? 'text-bad' : 'text-ink'}`}>{b.availableQuantity}</span>
                              </div>
                              <StockLevelBar current={b.availableQuantity} threshold={5} max={b.initialQuantity} />
                            </div>
                          </td>
                          <td>
                            <span className={`badge ${isExpired ? 'badge-error' : isExpiring ? 'badge-warning' : 'badge-gray'}`}>
                              {new Date(b.expiryDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' })}
                              {isExpiring && ` (${days}d)`}
                              {isExpired && ' (Expired)'}
                            </span>
                          </td>
                          <td className="text-xs text-muted">{new Date(b.createdAt).toLocaleDateString()}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
          <Pagination 
            page={batchPage} 
            setPage={setBatchPage} 
            limit={batchLimit} 
            setLimit={setBatchLimit} 
            totalPages={Math.ceil(filteredBatches.length / batchLimit) || 1} 
            totalItems={filteredBatches.length} 
          />
        </div>
      )}

      {/* ── Expiring Soon Tab ── */}
      {tab === 'expiring' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 p-4 bg-paper shadow-sm rounded-xl border border-line">
            <span className="text-sm font-semibold text-ink flex items-center gap-2 mr-1">
              <Calendar size={16} className="text-muted" /> Expiring within:
            </span>
            {[
              { label: '1 Week', days: 7 },
              { label: '1 Month', days: 30 },
              { label: '3 Months', days: 90 },
              { label: '6 Months', days: 180 },
              { label: '1 Year', days: 365 },
            ].map(opt => (
              <button
                key={opt.days}
                onClick={() => setExpDays(opt.days)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 border ${
                  expDays === opt.days 
                    ? 'bg-ink text-paper border-ink shadow-md scale-[1.02]' 
                    : 'bg-surface-1 text-ink border-line hover:bg-surface-2 hover:border-line-strong'
                }`}
              >
                {opt.label}
              </button>
            ))}
            
            <div className="flex items-center ml-2 pl-3 border-l border-line">
              <span className="text-sm text-muted mr-2">Custom:</span>
              <input 
                type="number" 
                min="1" 
                max="1000"
                value={expDays === 0 ? '' : expDays} 
                onChange={(e) => {
                  let val = Number(e.target.value);
                  if (val > 1000) val = 1000;
                  setExpDays(val === 0 ? 0 : val);
                }} 
                className="form-input w-20 py-1.5 px-3 text-sm rounded-full text-center bg-surface-1 hover:bg-surface-2 focus:bg-paper focus:ring-1 focus:ring-ink" 
                placeholder="0"
              />
              <span className="text-sm text-muted ml-2">days</span>
            </div>
          </div>
          <div className="card !p-0 overflow-hidden flex flex-col">
            <div className="overflow-auto max-h-[calc(100vh-280px)] custom-scrollbar">
              {expLoading ? (
                <div className="p-12 grid place-items-center"><span className="spinner spinner-lg" /></div>
              ) : filteredExpiring.length === 0 ? (
                <div className="empty-state py-12">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-50 grid place-items-center text-emerald-600 mb-3"><Calendar size={24} /></div>
                  <div className="empty-state-title">All clear!</div>
                  <p className="empty-state-description">No batches expiring within {expDays} days.</p>
                </div>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Batch</th>
                      <th>Available</th>
                      <th>Expiry</th>
                      <th>Urgency</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredExpiring.slice((expPage - 1) * expLimit, expPage * expLimit).map((b) => {
                      const days = Math.ceil((new Date(b.expiryDate) - new Date()) / (1000 * 60 * 60 * 24));
                      return (
                        <tr key={(b.id || b._id)}>
                          <td className="text-sm font-medium text-ink">{b.product?.name || '—'}</td>
                          <td className="text-sm text-muted font-mono">{b.batchNumber}</td>
                          <td className="text-sm text-ink-2 tnum">{b.availableQuantity}</td>
                          <td className="text-sm text-muted">{new Date(b.expiryDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                          <td>
                            <span className={`badge ${days <= 7 ? 'badge-error' : days <= 14 ? 'badge-warning' : 'badge-info'}`}>
                              {days <= 0 ? 'Expired!' : `${days} days left`}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
          <Pagination 
            page={expPage} 
            setPage={setExpPage} 
            limit={expLimit} 
            setLimit={setExpLimit} 
            totalPages={Math.ceil(filteredExpiring.length / expLimit) || 1} 
            totalItems={filteredExpiring.length} 
          />
        </div>
      )}

    </div>
  );
}

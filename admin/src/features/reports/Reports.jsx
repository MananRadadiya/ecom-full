import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Chart from 'react-apexcharts';
import {
  TrendingUp, ShoppingCart, Package, Users, Warehouse, Ticket, Receipt,
  Download, Maximize2, ArrowUpRight, ArrowDownRight, BarChart3, PieChart as PieIcon,
  Activity, IndianRupee, RefreshCw,
} from 'lucide-react';
import { DatePicker } from '../../components/ui/date-picker';
import reportService from '../../lib/reportService';
import toast from 'react-hot-toast';

/* ── Config ── */
const TABS = [
  { key: 'sales', label: 'Sales', icon: TrendingUp },
  { key: 'orders', label: 'Orders', icon: ShoppingCart },
  { key: 'products', label: 'Products', icon: Package },
  { key: 'categories', label: 'Categories', icon: BarChart3 },
  { key: 'customers', label: 'Customers', icon: Users },
  { key: 'inventory', label: 'Inventory', icon: Warehouse },
  { key: 'coupons', label: 'Coupons', icon: Ticket },
  { key: 'tax', label: 'Tax / GST', icon: Receipt },
];

const PALETTE = ['#C46B2C', '#0ea5e9', '#16a34a', '#8b5cf6', '#f59e0b', '#ef4444', '#14b8a6', '#ec4899', '#64748b'];
const inr = (n) => `₹${(n ?? 0).toLocaleString('en-IN')}`;

/* ── Shared ApexCharts theme (matches GroceryHub design system) ── */
const baseApex = {
  chart: {
    fontFamily: 'Manrope, system-ui, sans-serif',
    toolbar: { show: true, tools: { download: true, selection: false, zoom: false, zoomin: false, zoomout: false, pan: false, reset: false } },
    animations: { enabled: true, easing: 'easeinout', speed: 800, dynamicAnimation: { speed: 400 } },
    background: 'transparent',
  },
  colors: PALETTE,
  grid: { borderColor: 'var(--line)', strokeDashArray: 4 },
  xaxis: { labels: { style: { colors: 'var(--muted)', fontSize: '11px', fontFamily: 'Manrope' } }, axisBorder: { show: false }, axisTicks: { show: false } },
  yaxis: { labels: { style: { colors: 'var(--muted)', fontSize: '11px', fontFamily: 'Manrope' } } },
  tooltip: {
    theme: 'light',
    style: { fontSize: '13px', fontFamily: 'Manrope' },
    y: {},
  },
  dataLabels: { enabled: false },
  stroke: { curve: 'smooth', width: 2.5 },
  legend: { fontSize: '12px', fontFamily: 'Manrope', labels: { colors: 'var(--ink-2)' }, markers: { size: 6, shape: 'circle' } },
  fill: { opacity: 1 },
};

/* ── CSV download helper ── */
function downloadCSV(filename, headers, rows) {
  const csv = [headers.join(','), ...rows.map((r) => headers.map((h) => JSON.stringify(r[h] ?? '')).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
  toast.success('CSV downloaded');
}

/* ── Small shared UI bits ── */
function StateBlock({ loading, error, empty, onRetry, children }) {
  if (loading) return (
    <div className="space-y-4 animate-pulse">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => <div key={i} className="h-20 rounded-xl bg-surface-2" />)}
      </div>
      <div className="h-80 rounded-xl bg-surface-2" />
    </div>
  );
  if (error) return (
    <div className="flex flex-col items-center justify-center py-16 gap-3">
      <div className="w-12 h-12 rounded-full bg-red-50 grid place-items-center"><Activity size={20} className="text-red-500" /></div>
      <p className="text-ink font-medium">{error}</p>
      {onRetry && <button onClick={onRetry} className="btn btn-secondary btn-sm">Retry</button>}
    </div>
  );
  if (empty) return (
    <div className="flex flex-col items-center justify-center py-16 gap-2">
      <div className="text-4xl mb-1">📭</div>
      <p className="text-muted font-medium">No data for this period.</p>
    </div>
  );
  return children;
}

function KPICard({ label, value, icon: Icon, trend, trendValue, accent }) {
  return (
    <div className="card group hover:shadow-subtle transition-shadow duration-200">
      <div className="flex items-start justify-between mb-2">
        <span className="text-[13px] text-muted font-medium">{label}</span>
        <span className={`w-8 h-8 rounded-lg grid place-items-center ${accent || 'bg-surface-2 text-muted'}`}>
          <Icon size={16} />
        </span>
      </div>
      <div className="text-2xl font-semibold tracking-tight text-ink tnum">{value}</div>
      {trend && (
        <div className={`flex items-center gap-1 mt-1.5 text-xs font-medium ${trend === 'up' ? 'text-emerald-600' : 'text-red-500'}`}>
          {trend === 'up' ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
          {trendValue}
        </div>
      )}
    </div>
  );
}

function ChartCard({ title, subtitle, children, onDownload, onExpand, chartId, tab, className = '' }) {
  const navigate = useNavigate();
  return (
    <div className={`card h-full flex flex-col ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-semibold text-ink">{title}</h3>
          {subtitle && <p className="text-xs text-muted mt-0.5">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {onDownload && (
            <button onClick={onDownload} className="btn btn-icon btn-secondary" title="Download CSV">
              <Download size={15} />
            </button>
          )}
          {chartId && (
            <button onClick={() => navigate(`/reports/${tab}/chart/${chartId}`)} className="btn btn-icon btn-secondary" title="View full screen">
              <Maximize2 size={15} />
            </button>
          )}
        </div>
      </div>
      <div className="flex-1 flex flex-col justify-end">
        {children}
      </div>
    </div>
  );
}

/* ──────────────────────────────────────────────────────────
   REPORTS PAGE
   ────────────────────────────────────────────────────────── */
export default function Reports() {
  const { tabId } = useParams();
  const navigate = useNavigate();
  const tab = TABS.find((t) => t.key === tabId)?.key || 'sales';
  const setTab = (key) => navigate(`/reports/${key}`);

  const [period, setPeriod] = useState('daily');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [productMetric, setProductMetric] = useState('quantity');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError(''); setData(null);
    const range = { from: from || undefined, to: to || undefined };
    try {
      let res;
      if (tab === 'sales') res = await reportService.sales({ period, ...range });
      else if (tab === 'orders') res = await reportService.orders(range);
      else if (tab === 'products') res = await reportService.products({ metric: productMetric, limit: 10, ...range });
      else if (tab === 'categories') res = await reportService.categories(range);
      else if (tab === 'customers') res = await reportService.customers(range);
      else if (tab === 'inventory') res = await reportService.inventory({});
      else if (tab === 'coupons') res = await reportService.coupons(range);
      else if (tab === 'tax') res = await reportService.tax({ period: period === 'daily' ? 'monthly' : period, ...range });
      setData(res.data);
    } catch (err) {
      setError(err.message || 'Failed to load report');
      toast.error(err.message || 'Failed to load report');
    } finally { setLoading(false); }
  }, [tab, period, from, to, productMetric]);

  useEffect(() => { load(); }, [load]);

  /* ── Tab icon lookup ── */
  const TabIcon = TABS.find((t) => t.key === tab)?.icon || TrendingUp;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink tracking-tight">Reports & Analytics</h1>
          <p className="text-sm text-muted mt-0.5">Sales, orders, products, customers and more.</p>
        </div>
        <button onClick={load} className="btn btn-secondary btn-sm gap-1.5" title="Refresh">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {/* Tab bar */}
      <div className="inline-flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-paper border border-line shadow-sm">
        {TABS.map((t) => {
          const TIcon = t.icon;
          return (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${tab === t.key
                  ? 'bg-ink text-paper shadow-sm'
                  : 'text-muted hover:text-ink hover:bg-surface-2'
                }`}
            >
              <TIcon size={14} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      {tab !== 'inventory' && (
        <div className="card !p-4 border-line-strong mb-6">
          <div className="flex flex-wrap items-end gap-4">
            {(tab === 'sales' || tab === 'tax') && (
              <div>
                <label className="form-label mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-muted">Period</label>
                <select value={period} onChange={(e) => setPeriod(e.target.value)} className="form-select w-40 bg-surface-1">
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>
            )}
            {tab === 'products' && (
              <div>
                <label className="form-label mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-muted">Rank by</label>
                <select value={productMetric} onChange={(e) => setProductMetric(e.target.value)} className="form-select w-40 bg-surface-1">
                  <option value="quantity">Quantity</option>
                  <option value="revenue">Revenue</option>
                </select>
              </div>
            )}
            <div>
              <label className="form-label mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-muted">From</label>
              <DatePicker value={from} onChange={(e) => setFrom(e.target.value)} className="w-40" />
            </div>
            <div>
              <label className="form-label mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-muted">To</label>
              <DatePicker value={to} onChange={(e) => setTo(e.target.value)} className="w-40" />
            </div>
            <div>
              <label className="form-label mb-1.5 block text-[11px] font-bold invisible">Action</label>
              <div className="flex gap-2">
                <button onClick={load} className="btn btn-primary h-11 px-6 shadow-sm">Apply</button>
                {(from || to || period !== 'daily' || productMetric !== 'quantity') && (
                  <button onClick={() => { setFrom(''); setTo(''); setPeriod('daily'); setProductMetric('quantity'); }}
                    className="btn btn-secondary h-11 text-red-500 hover:bg-red-50 hover:border-red-200">Clear</button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════ SALES TAB ════════════════ */}
      {tab === 'sales' && (
        <StateBlock loading={loading} error={error} empty={!loading && !error && !(data?.rows?.length)} onRetry={load}>
          {data && (() => {
            const rows = data?.rows || [];
            
            // Format labels safely, skipping empty ones for dense charts
            const xLabels = rows.map((r, i) => {
              if (rows.length <= 14) return r.period; // Short enough, show all
              const step = Math.ceil(rows.length / 12);
              if (i % step !== 0 && i !== rows.length - 1) return '';
              return r.period;
            });

            return (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <KPICard label="Total Revenue" value={inr(data?.totals?.revenue)} icon={IndianRupee} accent="bg-emerald-50 text-emerald-600" />
                <KPICard label="Total Orders" value={(data?.totals?.orders ?? 0).toLocaleString()} icon={ShoppingCart} accent="bg-blue-50 text-blue-600" />
                <KPICard label="Items Sold" value={(data?.totals?.itemsSold ?? 0).toLocaleString()} icon={Package} accent="bg-violet-50 text-violet-600" />
                <KPICard label="Avg Order Value" value={inr(data?.totals?.avgOrderValue)} icon={TrendingUp} accent="bg-amber-50 text-amber-600" />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Revenue Area Chart */}
                <ChartCard title="Revenue Trend" subtitle={`${period} revenue over time`} tab={tab} chartId="revenue"
                  onDownload={() => downloadCSV('sales-revenue.csv', ['period', 'revenue', 'orders', 'itemsSold'], rows)}>
                  <Chart type="area" height={320} options={{
                    ...baseApex,
                    chart: { 
                      ...baseApex.chart, 
                      id: 'sales-revenue',
                      dropShadow: { enabled: true, top: 8, left: 0, blur: 12, color: '#C46B2C', opacity: 0.12 }
                    },
                    colors: ['#C46B2C', '#3B82F6'],
                    stroke: { curve: 'smooth', width: [3, 2.5] },
                    markers: {
                      size: 0,
                      hover: { size: 6, sizeOffset: 2 },
                      strokeColors: ['#C46B2C', '#3B82F6'],
                      strokeWidth: 2,
                      colors: ['#fff']
                    },
                    fill: {
                      type: ['gradient', 'gradient'],
                      gradient: {
                        type: 'vertical',
                        shadeIntensity: 0.5,
                        opacityFrom: [0.35, 0.25],
                        opacityTo: [0.01, 0.01],
                        stops: [0, 90, 100]
                      }
                    },
                    xaxis: { 
                      ...baseApex.xaxis, 
                      categories: xLabels,
                      labels: {
                        ...baseApex.xaxis.labels,
                        rotate: -20,
                        hideOverlappingLabels: true,
                        style: { colors: 'var(--muted)', fontSize: '11px', fontFamily: 'Manrope', fontWeight: 500 }
                      },
                      crosshairs: {
                        show: true,
                        width: 1,
                        stroke: { color: 'var(--line-strong)', width: 1.5, dashArray: 4 }
                      }
                    },
                    yaxis: [
                      { ...baseApex.yaxis, title: { text: 'Revenue (₹)', style: { color: '#C46B2C', fontSize: '11px', fontWeight: 600 } }, labels: { style: { colors: '#C46B2C', fontSize: '11px', fontWeight: 600 }, formatter: (v) => `₹${(v / 1000).toFixed(0)}k` } },
                      { opposite: true, title: { text: 'Orders', style: { color: '#3B82F6', fontSize: '11px', fontWeight: 600 } }, labels: { style: { colors: '#3B82F6', fontSize: '11px', fontWeight: 600 } } },
                    ],
                    tooltip: { ...baseApex.tooltip, y: { formatter: (v, { seriesIndex }) => seriesIndex === 0 ? inr(v) : Math.round(v) } },
                  }} series={[
                    { name: 'Revenue', data: rows.map((r) => r.revenue || 0) },
                    { name: 'Orders', data: rows.map((r) => r.orders || 0) },
                  ]} />
                </ChartCard>

                {/* Revenue Bar Chart */}
                <ChartCard title="Revenue Breakdown" subtitle="Revenue distribution by period">
                  <Chart type="bar" height={320} options={{
                    ...baseApex,
                    chart: { 
                      ...baseApex.chart, 
                      id: 'revenue-bar',
                    },
                    plotOptions: { bar: { borderRadius: 4, columnWidth: '60%' } },
                    colors: ['#3B82F6'],
                    xaxis: { 
                      ...baseApex.xaxis, 
                      categories: xLabels,
                      labels: {
                        ...baseApex.xaxis.labels,
                        rotate: -20,
                        hideOverlappingLabels: true,
                        style: { colors: 'var(--muted)', fontSize: '11px', fontFamily: 'Manrope', fontWeight: 500 }
                      }
                    },
                    yaxis: { ...baseApex.yaxis, labels: { style: { colors: 'var(--muted)', fontSize: '11px', fontWeight: 500 }, formatter: (v) => `₹${(v / 1000).toFixed(0)}k` } },
                    tooltip: { ...baseApex.tooltip, y: { formatter: (v) => inr(v) } },
                  }} series={[{ name: 'Revenue', data: rows.map((r) => r.revenue || 0) }]} />
                </ChartCard>
              </div>
            </>
          )})()}
        </StateBlock>
      )}

      {/* ════════════════ ORDERS TAB ════════════════ */}
      {tab === 'orders' && (
        <StateBlock loading={loading} error={error} empty={!loading && !error && !data?.total} onRetry={load}>
          {data && (() => {
            const entries = Object.entries(data?.counts || {}).map(([status, count]) => ({ status, count }));
            const STATUS_COLORS = { pending: '#f59e0b', confirmed: '#3b82f6', packed: '#6366f1', readyForDispatch: '#06b6d4', outForDelivery: '#8b5cf6', delivered: '#16a34a', cancelled: '#ef4444', returned: '#f97316', refunded: '#ec4899' };
            return (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-6">
                  <KPICard label="Total Orders" value={(data?.total || 0).toLocaleString()} icon={ShoppingCart} accent="bg-blue-50 text-blue-600" />
                  <KPICard label="Delivered" value={(data?.counts?.delivered ?? 0).toLocaleString()} icon={Package} accent="bg-emerald-50 text-emerald-600" />
                  <KPICard label="Pending" value={(data?.counts?.pending ?? 0).toLocaleString()} icon={Activity} accent="bg-amber-50 text-amber-600" />
                  <KPICard label="Cancelled" value={(data?.counts?.cancelled ?? 0).toLocaleString()} icon={Activity} accent="bg-red-50 text-red-600" />
                  <KPICard label="Returned" value={(data?.counts?.returned ?? 0).toLocaleString()} icon={Activity} accent="bg-orange-50 text-orange-600" />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <ChartCard title="Orders by Status" subtitle="Distribution of order statuses" tab={tab} chartId="status"
                    onDownload={() => downloadCSV('orders-by-status.csv', ['status', 'count'], entries)}>
                    <Chart type="bar" height={350} options={{
                      ...baseApex,
                      chart: { ...baseApex.chart, id: 'orders-status' },
                      plotOptions: { bar: { horizontal: true, borderRadius: 6, barHeight: '60%', distributed: true } },
                      colors: entries.map((e) => STATUS_COLORS[e.status] || '#64748b'),
                      xaxis: { ...baseApex.xaxis, categories: entries.map((e) => e.status.replace(/([A-Z])/g, ' $1').trim()) },
                      legend: { show: false },
                    }} series={[{ name: 'Orders', data: entries.map((e) => e.count) }]} />
                  </ChartCard>

                  <ChartCard title="Status Distribution" subtitle="Pie breakdown">
                    <Chart type="donut" height={350} options={{
                      ...baseApex,
                      labels: entries.map((e) => e.status.replace(/([A-Z])/g, ' $1').trim()),
                      colors: entries.map((e) => STATUS_COLORS[e.status] || '#64748b'),
                      plotOptions: { pie: { donut: { size: '55%', labels: { show: true, total: { show: true, label: 'Total', formatter: () => (data?.total || 0) } } } } },
                      legend: { ...baseApex.legend, position: 'bottom' },
                    }} series={entries.map((e) => e.count)} />
                  </ChartCard>
                </div>
              </>
            );
          })()}
        </StateBlock>
      )}

      {/* ════════════════ PRODUCTS TAB ════════════════ */}
      {tab === 'products' && (
        <StateBlock loading={loading} error={error} empty={!loading && !error && !(data?.rows?.length)} onRetry={load}>
          {data && (() => {
            const rows = data?.rows || [];
            return (
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                <ChartCard className="lg:col-span-3" title="Top Products" subtitle={`Ranked by ${productMetric}`} tab={tab} chartId="top-products"
                  onDownload={() => downloadCSV('top-products.csv', ['name', 'quantity', 'revenue'], rows)}>
                  <Chart type="bar" height={380} options={{
                    ...baseApex,
                    chart: { ...baseApex.chart, id: 'top-products' },
                    plotOptions: { bar: { horizontal: true, borderRadius: 6, barHeight: '55%' } },
                    colors: ['#C46B2C'],
                    xaxis: { ...baseApex.xaxis, categories: rows.map((r) => r.name) },
                    tooltip: { ...baseApex.tooltip, y: { formatter: (v) => productMetric === 'revenue' ? inr(v) : `${v} units` } },
                  }} series={[{ name: productMetric === 'revenue' ? 'Revenue' : 'Quantity', data: rows.map((r) => r[productMetric === 'revenue' ? 'revenue' : 'quantity']) }]} />
                </ChartCard>
                <ChartCard className="lg:col-span-2" title="Product Leaderboard" subtitle="Detailed breakdown">
                  <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                    {rows.map((r, i) => {
                      const maxQty = rows[0]?.quantity || 1;
                      const barWidth = `${(r.quantity / maxQty) * 100}%`;
                      return (
                        <div key={r.productId || i} className="group">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-sm font-medium text-ink truncate flex items-center gap-2">
                              <span className="w-5 h-5 rounded-md bg-surface-3 grid place-items-center text-[10px] font-bold text-muted shrink-0">{i + 1}</span>
                              {r.name}
                            </span>
                            <span className="text-xs text-muted tnum shrink-0 ml-2">{inr(r.revenue)}</span>
                          </div>
                          <div className="h-1.5 bg-surface-2 rounded-full overflow-hidden">
                            <div className="h-full rounded-full transition-all duration-700" style={{ width: barWidth, background: PALETTE[i % PALETTE.length] }} />
                          </div>
                          <div className="text-[11px] text-muted mt-0.5">{r.quantity} sold</div>
                        </div>
                      );
                    })}
                  </div>
                </ChartCard>
              </div>
            );
          })()}
        </StateBlock>
      )}

      {/* ════════════════ CATEGORIES TAB ════════════════ */}
      {tab === 'categories' && (
        <StateBlock loading={loading} error={error} empty={!loading && !error && !(Array.isArray(data) ? data.length : data?.rows?.length)} onRetry={load}>
          {data && (() => {
            const rows = Array.isArray(data) ? data : (data?.rows || []);
            return (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ChartCard title="Revenue by Category" subtitle="Donut breakdown" tab={tab} chartId="category-revenue"
                  onDownload={() => downloadCSV('categories.csv', ['name', 'orders', 'revenue', 'percentage'], rows)}>
                  <Chart type="donut" height={350} options={{
                    ...baseApex,
                    labels: rows.map((r) => r.name),
                    plotOptions: { pie: { donut: { size: '55%', labels: { show: true, total: { show: true, label: 'Revenue', formatter: () => inr(rows.reduce((s, r) => s + (r.revenue || 0), 0)) } } } } },
                    legend: { ...baseApex.legend, position: 'bottom' },
                    tooltip: { ...baseApex.tooltip, y: { formatter: (v) => inr(v) } },
                  }} series={rows.map((r) => r.revenue || 0)} />
                </ChartCard>

                <ChartCard title="Category Treemap" subtitle="Visual area comparison">
                  <Chart type="treemap" height={350} options={{
                    ...baseApex,
                    chart: { ...baseApex.chart, id: 'category-treemap' },
                    plotOptions: { treemap: { distributed: true, colorScale: { ranges: rows.map((r, i) => ({ from: (r.revenue || 0) - 1, to: (r.revenue || 0) + 1, color: PALETTE[i % PALETTE.length] })) } } },
                    tooltip: { ...baseApex.tooltip, y: { formatter: (v) => inr(v) } },
                  }} series={[{ data: rows.map((r) => ({ x: r.name, y: r.revenue || 0 })) }]} />
                </ChartCard>

                <div className="lg:col-span-2">
                  <ChartCard title="Category Data" subtitle="All metrics at a glance">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead>
                          <tr className="text-xs uppercase text-muted border-b border-line">
                            <th className="p-3">Category</th>
                            <th className="p-3 text-right">Orders</th>
                            <th className="p-3 text-right">Qty</th>
                            <th className="p-3 text-right">Revenue</th>
                            <th className="p-3 text-right">Share</th>
                          </tr>
                        </thead>
                        <tbody>
                          {rows.map((r, i) => (
                            <tr key={r.categoryId || i} className="border-b border-line last:border-0 hover:bg-surface-2/50 transition-colors">
                              <td className="p-3 text-ink font-medium flex items-center gap-2">
                                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: PALETTE[i % PALETTE.length] }} />
                                {r.name}
                              </td>
                              <td className="p-3 text-right text-ink-2 tnum">{r.orders || 0}</td>
                              <td className="p-3 text-right text-ink-2 tnum">{r.quantity || 0}</td>
                              <td className="p-3 text-right text-ink font-medium tnum">{inr(r.revenue)}</td>
                              <td className="p-3 text-right">
                                <span className="badge badge-info">{r.percentage || 0}%</span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </ChartCard>
                </div>
              </div>
            );
          })()}
        </StateBlock>
      )}

      {/* ════════════════ CUSTOMERS TAB ════════════════ */}
      {tab === 'customers' && (
        <StateBlock loading={loading} error={error} empty={false} onRetry={load}>
          {data && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <KPICard label="New Registrations" value={(data?.newCustomers ?? 0).toLocaleString()} icon={Users} accent="bg-emerald-50 text-emerald-600" trend="up" trendValue="This period" />
                <KPICard label="Total Customers" value={(data?.totalCustomers ?? 0).toLocaleString()} icon={Users} accent="bg-blue-50 text-blue-600" />
                <KPICard label="Active Buyers" value={(data?.activeCustomers ?? 0).toLocaleString()} icon={Users} accent="bg-violet-50 text-violet-600" />
                <KPICard label="Repeat Buyers" value={(data?.repeatBuyers ?? 0).toLocaleString()} icon={Users} accent="bg-amber-50 text-amber-600" />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ChartCard title="Customer Metrics" subtitle="Radial comparison" tab={tab} chartId="customer-metrics">
                  <Chart type="radialBar" height={350} options={{
                    ...baseApex,
                    labels: ['Active Rate', 'Repeat Rate', 'Avg Orders'],
                    plotOptions: {
                      radialBar: {
                        hollow: { size: '35%' },
                        track: { background: 'var(--surface-3)', strokeWidth: '100%' },
                        dataLabels: {
                          name: { fontSize: '13px', color: 'var(--ink-2)' },
                          value: { fontSize: '20px', fontWeight: 600, color: 'var(--ink)', formatter: (v) => `${v}%` },
                          total: { show: true, label: 'Engagement', fontSize: '12px', color: 'var(--muted)', formatter: () => `${Math.round(((data?.activeCustomers || 0) / (data?.totalCustomers || 1)) * 100)}%` },
                        },
                      },
                    },
                    colors: ['#16a34a', '#C46B2C', '#0ea5e9'],
                  }} series={[
                    Math.round(((data?.activeCustomers || 0) / (data?.totalCustomers || 1)) * 100),
                    Math.round(((data?.repeatBuyers || 0) / (data?.totalCustomers || 1)) * 100),
                    Math.min(100, Math.round((data?.avgOrdersPerCustomer || 0) * 20)),
                  ]} />
                </ChartCard>

                {data?.topCities && (
                  <ChartCard title="Top Cities" subtitle="Customer distribution by city"
                    onDownload={() => downloadCSV('top-cities.csv', ['city', 'count'], data?.topCities || [])}>
                    <Chart type="bar" height={350} options={{
                      ...baseApex,
                      chart: { ...baseApex.chart, id: 'top-cities' },
                      plotOptions: { bar: { borderRadius: 6, columnWidth: '50%' } },
                      colors: ['#C46B2C'],
                      xaxis: { ...baseApex.xaxis, categories: (data?.topCities || []).map((c) => c.city) },
                    }} series={[{ name: 'Customers', data: (data?.topCities || []).map((c) => c.count) }]} />
                  </ChartCard>
                )}
              </div>
            </>
          )}
        </StateBlock>
      )}

      {/* ════════════════ INVENTORY TAB ════════════════ */}
      {tab === 'inventory' && (
        <StateBlock loading={loading} error={error} empty={false} onRetry={load}>
          {data && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <KPICard label="Total SKUs" value={data?.totalSKUs ?? 0} icon={Package} accent="bg-blue-50 text-blue-600" />
                <KPICard label="Healthy Stock" value={data?.healthyStockCount ?? 0} icon={Package} accent="bg-emerald-50 text-emerald-600" />
                <KPICard label="Low Stock" value={data?.lowStockCount ?? 0} icon={Activity} accent="bg-amber-50 text-amber-600" />
                <KPICard label="Out of Stock" value={data?.outOfStockCount ?? 0} icon={Activity} accent="bg-red-50 text-red-600" />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                <div className="lg:col-span-2">
                  <ChartCard title="Stock Health" subtitle="Overall inventory status" tab={tab} chartId="stock-health">
                    <Chart type="radialBar" height={300} options={{
                      ...baseApex,
                      labels: ['Healthy'],
                      plotOptions: {
                        radialBar: {
                          startAngle: -135, endAngle: 135,
                          hollow: { size: '60%' },
                          track: { background: 'var(--surface-3)', strokeWidth: '100%' },
                          dataLabels: {
                            name: { fontSize: '14px', color: 'var(--muted)', offsetY: 60 },
                            value: { fontSize: '32px', fontWeight: 700, color: 'var(--ink)', offsetY: -10, formatter: (v) => `${v}%` },
                          },
                        },
                      },
                      colors: ['#16a34a'],
                    }} series={[Math.round(((data?.healthyStockCount || 0) / (data?.totalSKUs || 1)) * 100)]} />
                  </ChartCard>
                </div>

                <div className="lg:col-span-3">
                  <ChartCard title="Low Stock Items" subtitle={`${data?.lowStock?.length || 0} items need restocking`}
                    onDownload={() => downloadCSV('low-stock.csv', ['name', 'stock', 'threshold'], data?.lowStock || [])}>
                    <div className="space-y-3 max-h-[280px] overflow-y-auto pr-1">
                      {(data?.lowStock || []).map((p, index) => {
                        const pctFilled = Math.max(5, Math.round((p.stock / (p.threshold || 1)) * 100));
                        const barColor = pctFilled <= 30 ? '#ef4444' : '#f59e0b'; // Always Red or Orange for Low Stock
                        return (
                          <div key={p.id || p._id || index}>
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-sm text-ink font-medium">{p.name}</span>
                              <span className="text-xs font-medium" style={{ color: barColor }}>{p.stock} left <span className="text-muted font-normal text-[10px] ml-1">(Threshold: {p.threshold})</span></span>
                            </div>
                            <div className="h-1.5 bg-surface-2 rounded-full overflow-hidden">
                              <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pctFilled}%`, background: barColor }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </ChartCard>
                </div>

                {(data?.outOfStock?.length > 0) && (
                  <div className="lg:col-span-5">
                    <ChartCard title="Out of Stock" subtitle="Products with zero inventory">
                      <div className="flex flex-wrap gap-2">
                        {data?.outOfStock.map((p, index) => (
                          <span key={p.id || p._id || index} className="badge badge-error">{p.name}</span>
                        ))}
                      </div>
                    </ChartCard>
                  </div>
                )}
              </div>
            </>
          )}
        </StateBlock>
      )}

      {/* ════════════════ COUPONS TAB ════════════════ */}
      {tab === 'coupons' && (
        <StateBlock loading={loading} error={error} empty={!loading && !error && !(data?.rows?.length)} onRetry={load}>
          {data && (() => {
            const rows = data?.rows || [];
            return (
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                <div className="lg:col-span-3">
                  <ChartCard title="Coupon Performance" subtitle="Usage vs Discount vs Revenue" tab={tab} chartId="coupon-perf"
                    onDownload={() => downloadCSV('coupons.csv', ['code', 'timesUsed', 'totalDiscount', 'revenueInfluenced'], rows)}>
                    <Chart type="bar" height={380} options={{
                      ...baseApex,
                      chart: { ...baseApex.chart, id: 'coupon-perf', stacked: false },
                      plotOptions: { bar: { borderRadius: 4, columnWidth: '55%' } },
                      colors: ['#C46B2C', '#16a34a', '#0ea5e9'],
                      xaxis: { ...baseApex.xaxis, categories: rows.map((r) => r.code) },
                      yaxis: [
                        { title: { text: 'Times Used', style: { color: 'var(--muted)', fontSize: '11px' } }, labels: { style: { colors: 'var(--muted)', fontSize: '11px' } } },
                        { opposite: true, title: { text: 'Amount (₹)', style: { color: 'var(--muted)', fontSize: '11px' } }, labels: { style: { colors: 'var(--muted)', fontSize: '11px' }, formatter: (v) => `₹${(v / 1000).toFixed(0)}k` } },
                      ],
                      tooltip: { ...baseApex.tooltip, y: { formatter: (v, { seriesIndex }) => seriesIndex === 0 ? `${v} times` : inr(v) } },
                    }} series={[
                      { name: 'Times Used', type: 'column', data: rows.map((r) => r.timesUsed) },
                      { name: 'Total Discount', type: 'column', data: rows.map((r) => r.totalDiscount) },
                      { name: 'Revenue Influenced', type: 'line', data: rows.map((r) => r.revenueInfluenced) },
                    ]} />
                  </ChartCard>
                </div>

                <div className="lg:col-span-2">
                  <ChartCard title="Coupon Data" subtitle="Detailed breakdown">
                    <div className="space-y-3 max-h-[380px] overflow-y-auto">
                      {rows.map((r, i) => (
                        <div key={`${r.code || 'coupon'}-${i}`} className="p-3 rounded-lg bg-surface-2 border border-line hover:border-line-strong transition-colors">
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-mono text-sm font-bold text-ink">{r.code}</span>
                            <span className="badge badge-info">{r.timesUsed}×</span>
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div><span className="text-muted">Discount Given</span><div className="text-ink font-semibold tnum">{inr(r.totalDiscount)}</div></div>
                            <div><span className="text-muted">Revenue Influenced</span><div className="text-ink font-semibold tnum">{inr(r.revenueInfluenced)}</div></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </ChartCard>
                </div>
              </div>
            );
          })()}
        </StateBlock>
      )}

      {/* ════════════════ TAX TAB ════════════════ */}
      {tab === 'tax' && (
        <StateBlock loading={loading} error={error} empty={!loading && !error && !(data?.rows?.length)} onRetry={load}>
          {data && (() => {
            const rows = data?.rows || [];
            return (
              <>
                {data?.taxTracked === false && (
                  <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 flex items-start gap-3">
                    <Activity size={18} className="shrink-0 mt-0.5" />
                    <div>
                      <strong>Note:</strong> Tax/GST is not stored separately. Figures below are <strong>gross collected revenue</strong> by period, not a filing-ready tax breakdown.
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                  <KPICard label="Gross Collected" value={inr(data?.grossTotal)} icon={IndianRupee} accent="bg-emerald-50 text-emerald-600" />
                  <KPICard label="Periods" value={rows.length} icon={Receipt} accent="bg-blue-50 text-blue-600" />
                  <KPICard label="Avg / Period" value={inr(Math.round((data?.grossTotal || 0) / (rows.length || 1)))} icon={TrendingUp} accent="bg-violet-50 text-violet-600" />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <ChartCard title="Gross Collection Trend" subtitle="Period-wise tax collection" tab={tab} chartId="tax-trend"
                    onDownload={() => downloadCSV('tax-report.csv', ['period', 'orders', 'grossCollected'], rows)}>
                    <Chart type="bar" height={350} options={{
                      ...baseApex,
                      chart: { ...baseApex.chart, id: 'tax-trend' },
                      plotOptions: { bar: { borderRadius: 6, columnWidth: '50%' } },
                      colors: ['#C46B2C'],
                      xaxis: { ...baseApex.xaxis, categories: rows.map((r) => r.period) },
                      yaxis: { ...baseApex.yaxis, labels: { ...baseApex.yaxis.labels, formatter: (v) => `₹${(v / 100000).toFixed(1)}L` } },
                      tooltip: { ...baseApex.tooltip, y: { formatter: (v) => inr(v) } },
                    }} series={[{ name: 'Gross Collected', data: rows.map((r) => r.grossCollected) }]} />
                  </ChartCard>

                  <ChartCard title="Tax Data Table" subtitle="Period details">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead>
                          <tr className="text-xs uppercase text-muted border-b border-line">
                            <th className="p-3">Period</th>
                            <th className="p-3 text-right">Orders</th>
                            <th className="p-3 text-right">Gross Collected</th>
                          </tr>
                        </thead>
                        <tbody>
                          {rows.map((r) => (
                            <tr key={r.period} className="border-b border-line last:border-0 hover:bg-surface-2/50 transition-colors">
                              <td className="p-3 text-ink font-medium">{r.period}</td>
                              <td className="p-3 text-right text-ink-2 tnum">{r.orders}</td>
                              <td className="p-3 text-right text-ink font-medium tnum">{inr(r.grossCollected)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </ChartCard>
                </div>
              </>
            );
          })()}
        </StateBlock>
      )}
    </div>
  );
}

import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import Chart from 'react-apexcharts';
import {
  ArrowLeft, Download, Maximize2, BarChart3, TrendingUp, PieChart as PieIcon,
  Activity, IndianRupee,
} from 'lucide-react';
import reportService from '../../lib/reportService';
import toast from 'react-hot-toast';
import { DatePicker } from '../../components/ui/date-picker';

const PALETTE = ['#C46B2C', '#0ea5e9', '#16a34a', '#8b5cf6', '#f59e0b', '#ef4444', '#14b8a6', '#ec4899', '#64748b'];
const inr = (n) => `₹${(n ?? 0).toLocaleString('en-IN')}`;

const CHART_TYPES = [
  { key: 'area', label: 'Area', icon: TrendingUp },
  { key: 'bar', label: 'Bar', icon: BarChart3 },
  { key: 'line', label: 'Line', icon: Activity },
  { key: 'donut', label: 'Donut', icon: PieIcon },
];

const baseApex = {
  chart: {
    fontFamily: 'Manrope, system-ui, sans-serif',
    toolbar: { show: true, tools: { download: true, selection: true, zoom: true, zoomin: true, zoomout: true, pan: true, reset: true } },
    animations: { enabled: true, easing: 'easeinout', speed: 800 },
    background: 'transparent',
  },
  colors: PALETTE,
  grid: { borderColor: 'var(--line)', strokeDashArray: 4 },
  xaxis: { labels: { style: { colors: 'var(--muted)', fontSize: '12px', fontFamily: 'Manrope' } }, axisBorder: { show: false }, axisTicks: { show: false } },
  yaxis: { labels: { style: { colors: 'var(--muted)', fontSize: '12px', fontFamily: 'Manrope' } } },
  tooltip: { theme: 'light', style: { fontSize: '13px', fontFamily: 'Manrope' } },
  dataLabels: { enabled: false },
  stroke: { curve: 'smooth', width: 2.5 },
  legend: { fontSize: '13px', fontFamily: 'Manrope', labels: { colors: 'var(--ink-2)' }, markers: { size: 6 } },
  fill: { opacity: 1 },
};

function downloadCSV(filename, headers, rows) {
  const csv = [headers.join(','), ...rows.map((r) => headers.map((h) => JSON.stringify(r[h] ?? '')).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; a.click();
  toast.success('CSV downloaded');
}

/* ── Chart data builders ── */
function buildChartData(tabId, chartId, data) {
  if (!data) return null;

  if (tabId === 'sales' && chartId === 'revenue') {
    const rows = data.rows || [];
    return {
      title: 'Revenue Trend',
      subtitle: 'Revenue & orders over time',
      categories: rows.map((r) => r.period),
      series: [
        { name: 'Revenue', data: rows.map((r) => r.revenue) },
        { name: 'Orders', data: rows.map((r) => r.orders) },
      ],
      colors: ['#16a34a', '#0ea5e9'],
      yaxis: [
        { title: { text: 'Revenue (₹)', style: { color: 'var(--muted)', fontSize: '11px' } }, labels: { style: { colors: 'var(--muted)', fontSize: '11px' }, formatter: (v) => `₹${(v / 1000).toFixed(0)}k` } },
        { opposite: true, title: { text: 'Orders', style: { color: 'var(--muted)', fontSize: '11px' } }, labels: { style: { colors: 'var(--muted)', fontSize: '11px' } } },
      ],
      donutSeries: rows.map((r) => r.revenue),
      donutLabels: rows.map((r) => r.period),
      csvHeaders: ['period', 'revenue', 'orders', 'itemsSold'],
      csvRows: rows,
      yFormatter: (v) => `₹${(v / 1000).toFixed(0)}k`,
      tooltipFormatter: (v, { seriesIndex }) => seriesIndex === 0 ? inr(v) : `${v} orders`,
    };
  }

  if (tabId === 'orders' && chartId === 'status') {
    const entries = Object.entries(data.counts || {}).map(([s, c]) => ({ status: s.replace(/([A-Z])/g, ' $1').trim(), count: c }));
    const STATUS_COLORS = { 'pending': '#f59e0b', 'confirmed': '#3b82f6', 'packed': '#6366f1', 'ready For Dispatch': '#06b6d4', 'out For Delivery': '#8b5cf6', 'delivered': '#16a34a', 'cancelled': '#ef4444', 'returned': '#f97316', 'refunded': '#ec4899' };
    return {
      title: 'Orders by Status',
      subtitle: 'Full breakdown of order statuses',
      categories: entries.map((e) => e.status),
      series: [{ name: 'Orders', data: entries.map((e) => e.count) }],
      colors: entries.map((e) => STATUS_COLORS[e.status.toLowerCase()] || '#64748b'),
      donutSeries: entries.map((e) => e.count),
      donutLabels: entries.map((e) => e.status),
      csvHeaders: ['status', 'count'],
      csvRows: entries,
    };
  }

  if (tabId === 'products' && chartId === 'top-products') {
    const rows = data.rows || [];
    return {
      title: 'Top Products',
      subtitle: 'Best-performing products',
      categories: rows.map((r) => r.name),
      series: [
        { name: 'Quantity', data: rows.map((r) => r.quantity) },
        { name: 'Revenue', data: rows.map((r) => r.revenue) },
      ],
      colors: ['#C46B2C', '#16a34a'],
      donutSeries: rows.map((r) => r.revenue),
      donutLabels: rows.map((r) => r.name),
      csvHeaders: ['name', 'quantity', 'revenue'],
      csvRows: rows,
      tooltipFormatter: (v, { seriesIndex }) => seriesIndex === 1 ? inr(v) : `${v} sold`,
    };
  }

  if (tabId === 'categories' && chartId === 'category-revenue') {
    const rows = Array.isArray(data) ? data : (data.rows || []);
    return {
      title: 'Revenue by Category',
      subtitle: 'Category-wise revenue distribution',
      categories: rows.map((r) => r.name),
      series: [{ name: 'Revenue', data: rows.map((r) => r.revenue) }],
      donutSeries: rows.map((r) => r.revenue),
      donutLabels: rows.map((r) => r.name),
      csvHeaders: ['name', 'orders', 'revenue', 'percentage'],
      csvRows: rows,
      tooltipFormatter: (v) => inr(v),
    };
  }

  if (tabId === 'customers' && chartId === 'customer-metrics') {
    return {
      title: 'Customer Metrics',
      subtitle: 'Customer engagement breakdown',
      categories: ['New', 'Total', 'Active', 'Repeat'],
      series: [{ name: 'Customers', data: [data.newCustomers || 0, data.totalCustomers || 0, data.activeCustomers || 0, data.repeatBuyers || 0] }],
      donutSeries: [data.newCustomers || 0, data.totalCustomers || 0, data.activeCustomers || 0, data.repeatBuyers || 0],
      donutLabels: ['New', 'Total', 'Active', 'Repeat'],
      colors: ['#14b8a6', '#0ea5e9', '#16a34a', '#C46B2C'],
      csvHeaders: ['metric', 'value'],
      csvRows: [
        { metric: 'New Registrations', value: data.newCustomers },
        { metric: 'Total', value: data.totalCustomers },
        { metric: 'Active', value: data.activeCustomers },
        { metric: 'Repeat', value: data.repeatBuyers },
      ],
    };
  }

  if (tabId === 'inventory' && chartId === 'stock-health') {
    return {
      title: 'Stock Health Overview',
      subtitle: 'Inventory status breakdown',
      categories: ['Healthy', 'Low Stock', 'Out of Stock'],
      series: [{ name: 'Items', data: [data.healthyStockCount || 0, data.lowStockCount || 0, data.outOfStockCount || 0] }],
      donutSeries: [data.healthyStockCount || 0, data.lowStockCount || 0, data.outOfStockCount || 0],
      donutLabels: ['Healthy', 'Low Stock', 'Out of Stock'],
      csvHeaders: ['category', 'count'],
      csvRows: [
        { category: 'Healthy', count: data.healthyStockCount },
        { category: 'Low Stock', count: data.lowStockCount },
        { category: 'Out of Stock', count: data.outOfStockCount },
      ],
    };
  }

  if (tabId === 'coupons' && chartId === 'coupon-perf') {
    const rows = data.rows || [];
    return {
      title: 'Coupon Performance',
      subtitle: 'Usage, discounts & influenced revenue',
      categories: rows.map((r) => r.code),
      series: [
        { name: 'Times Used', data: rows.map((r) => r.timesUsed) },
        { name: 'Total Discount', data: rows.map((r) => r.totalDiscount) },
        { name: 'Revenue Influenced', data: rows.map((r) => r.revenueInfluenced) },
      ],
      donutSeries: rows.map((r) => r.timesUsed),
      donutLabels: rows.map((r) => r.code),
      colors: ['#C46B2C', '#16a34a', '#0ea5e9'],
      csvHeaders: ['code', 'timesUsed', 'totalDiscount', 'revenueInfluenced'],
      csvRows: rows,
    };
  }

  if (tabId === 'tax' && chartId === 'tax-trend') {
    const rows = data.rows || [];
    return {
      title: 'Tax / GST Collection Trend',
      subtitle: 'Period-wise gross collection',
      categories: rows.map((r) => r.period),
      series: [
        { name: 'Gross Collected', data: rows.map((r) => r.grossCollected) },
        { name: 'Orders', data: rows.map((r) => r.orders) },
      ],
      colors: ['#C46B2C', '#0ea5e9'],
      donutSeries: rows.map((r) => r.grossCollected),
      donutLabels: rows.map((r) => r.period),
      csvHeaders: ['period', 'orders', 'grossCollected'],
      csvRows: rows,
      yFormatter: (v) => `₹${(v / 100000).toFixed(1)}L`,
      tooltipFormatter: (v, { seriesIndex }) => seriesIndex === 0 ? inr(v) : `${v} orders`,
    };
  }

  return null;
}

/* ── Chart Detail Page ── */
export default function ChartDetailPage() {
  const { tabId, chartId } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [chartType, setChartType] = useState('area');
  const [period, setPeriod] = useState('daily');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [productMetric, setProductMetric] = useState('quantity');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    const range = { from: from || undefined, to: to || undefined };
    try {
      let res;
      if (tabId === 'sales')      res = await reportService.sales({ period, ...range });
      else if (tabId === 'orders')    res = await reportService.orders(range);
      else if (tabId === 'products')  res = await reportService.products({ metric: productMetric, limit: 10, ...range });
      else if (tabId === 'categories') res = await reportService.categories(range);
      else if (tabId === 'customers') res = await reportService.customers(range);
      else if (tabId === 'inventory') res = await reportService.inventory({});
      else if (tabId === 'coupons')   res = await reportService.coupons(range);
      else if (tabId === 'tax')       res = await reportService.tax({ period: period === 'daily' ? 'monthly' : period, ...range });
      setData(res.data);
    } catch (err) {
      setError(err.message || 'Failed to load data');
    } finally { setLoading(false); }
  }, [tabId, period, from, to, productMetric]);

  useEffect(() => { load(); }, [load]);

  const chartData = buildChartData(tabId, chartId, data);

  if (loading) return (
    <div className="space-y-6 animate-pulse">
      <div className="h-8 w-48 bg-line rounded-md" />
      <div className="card h-[500px]" />
    </div>
  );
  if (error) return (
    <div className="flex flex-col items-center justify-center py-20 gap-4">
      <p className="text-ink font-medium">{error}</p>
      <button onClick={load} className="btn btn-secondary btn-sm">Retry</button>
    </div>
  );
  if (!chartData) return (
    <div className="flex flex-col items-center justify-center py-20 gap-4">
      <p className="text-muted">Chart not found.</p>
      <Link to={`/reports/${tabId}`} className="btn btn-secondary btn-sm">← Back to Reports</Link>
    </div>
  );

  const showDonut = chartType === 'donut' && chartData.donutSeries;
  const actualType = showDonut ? 'donut' : chartType;

  const options = showDonut ? {
    ...baseApex,
    colors: chartData.colors || baseApex.colors,
    labels: chartData.donutLabels || chartData.categories,
    plotOptions: { pie: { donut: { size: '55%', labels: { show: true, total: { show: true, label: 'Total' } } } } },
    legend: { ...baseApex.legend, position: 'bottom' },
    tooltip: { ...baseApex.tooltip, y: chartData.tooltipFormatter ? { formatter: chartData.tooltipFormatter } : {} },
  } : {
    ...baseApex,
    colors: chartData.colors || baseApex.colors,
    chart: { ...baseApex.chart, zoom: { enabled: true } },
    xaxis: { ...baseApex.xaxis, categories: chartData.categories },
    yaxis: chartData.yaxis || { ...baseApex.yaxis, labels: { ...baseApex.yaxis.labels, formatter: chartData.yFormatter || undefined } },
    tooltip: { ...baseApex.tooltip, y: chartData.tooltipFormatter ? { formatter: chartData.tooltipFormatter } : {} },
    fill: actualType === 'area' ? { type: 'gradient', gradient: { shadeIntensity: 1, opacityFrom: 0.35, opacityTo: 0.05 } } : { type: 'solid', opacity: 1 },
    plotOptions: actualType === 'bar' ? { bar: { borderRadius: 6, columnWidth: '55%' } } : {},
    stroke: { ...baseApex.stroke, width: actualType === 'bar' ? 0 : 2.5 },
  };

  const series = showDonut ? (chartData.donutSeries || chartData.series[0]?.data || []) : chartData.series;

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-3">
        <button onClick={() => navigate(`/reports/${tabId}`)} className="btn btn-icon btn-secondary">
          <ArrowLeft size={16} />
        </button>
        <div>
          <div className="flex items-center gap-2 text-sm text-muted">
            <Link to={`/reports/${tabId}`} className="hover:text-ink transition-colors">Reports</Link>
            <span>/</span>
            <span className="capitalize">{tabId}</span>
            <span>/</span>
            <span className="text-ink font-medium">{chartData.title}</span>
          </div>
          <h1 className="text-2xl font-bold text-ink tracking-tight mt-1">{chartData.title}</h1>
          <p className="text-sm text-muted">{chartData.subtitle}</p>
        </div>
      </div>

      {/* Filters */}
      {tabId !== 'inventory' && (
        <div className="card !p-4 border-line-strong mb-2">
          <div className="flex flex-wrap items-end gap-4">
            {(tabId === 'sales' || tabId === 'tax') && (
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
            {tabId === 'products' && (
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

      {/* Chart type selector + Download */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-paper border border-line">
          {CHART_TYPES.map((ct) => {
            const CIcon = ct.icon;
            const disabled = ct.key === 'donut' && !chartData.donutSeries;
            return (
              <button key={ct.key} onClick={() => !disabled && setChartType(ct.key)} disabled={disabled}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${
                  chartType === ct.key
                    ? 'bg-ink text-paper shadow-sm'
                    : disabled
                      ? 'text-line-strong cursor-not-allowed'
                      : 'text-muted hover:text-ink hover:bg-surface-2'
                }`}
              >
                <CIcon size={14} />
                {ct.label}
              </button>
            );
          })}
        </div>

        <button onClick={() => downloadCSV(`${tabId}-${chartId}.csv`, chartData.csvHeaders, chartData.csvRows)}
          className="btn btn-secondary btn-sm gap-1.5">
          <Download size={14} /> Download CSV
        </button>
      </div>

      {/* Main chart */}
      <div className="card !p-0 relative min-h-[500px]">
        {loading ? (
          <div className="absolute inset-0 flex items-center justify-center bg-paper/50 backdrop-blur-sm z-10">
            <span className="spinner spinner-lg text-ink" />
          </div>
        ) : (
          <div className="p-5">
            <Chart key={actualType} type={actualType} height={500} options={options} series={series} />
          </div>
        )}
      </div>

      {/* Data table */}
      <div className="card">
        <h3 className="text-base font-semibold text-ink mb-4">Raw Data</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line">
                {chartData.csvHeaders.map((h) => (
                  <th key={h} className="p-3 text-xs uppercase text-muted font-semibold tracking-wider">{h.replace(/([A-Z])/g, ' $1')}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {chartData.csvRows.map((row, i) => (
                <tr key={i} className="border-b border-line last:border-0 hover:bg-surface-2/50 transition-colors">
                  {chartData.csvHeaders.map((h) => (
                    <td key={h} className="p-3 text-ink tnum">
                      {typeof row[h] === 'number' && h.toLowerCase().includes('revenue') || h.toLowerCase().includes('discount') || h.toLowerCase().includes('gross') || h.toLowerCase().includes('total') && typeof row[h] === 'number'
                        ? inr(row[h])
                        : row[h] ?? '—'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

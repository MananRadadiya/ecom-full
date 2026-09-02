import { useState, useEffect, useRef } from 'react';
import Chart from 'react-apexcharts';
import {
  Package, IndianRupee, Users, ShoppingBag, Clock, AlertTriangle,
  TrendingUp, ArrowUpRight, ArrowDownRight, Eye, ChevronRight,
  Calendar, Zap, Target, Flame, BarChart3, RefreshCw
} from 'lucide-react';
import apiClient from '../../lib/apiClient';
import reportService from '../../lib/reportService';
import toast from 'react-hot-toast';
import { DatePicker } from '../../components/ui/date-picker';
import { useNavigate } from 'react-router-dom';
import { useAiAssistant } from '../../context/AiAssistantContext';

const inr = (n) => `\u20B9${Number(n ?? 0).toLocaleString('en-IN')}`;

const pct = (current, previous) => {
  if (!previous) return null;
  return (((current - previous) / previous) * 100).toFixed(1);
};

const timeAgo = (dateStr) => {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
};

const STATUS_CONFIG = {
  pending: { label: 'Pending', dot: 'bg-amber-400', bg: 'bg-amber-50', text: 'text-amber-700' },
  confirmed: { label: 'Confirmed', dot: 'bg-blue-400', bg: 'bg-blue-50', text: 'text-blue-700' },
  packed: { label: 'Packed', dot: 'bg-indigo-400', bg: 'bg-indigo-50', text: 'text-indigo-700' },
  readyForDispatch: { label: 'Ready', dot: 'bg-cyan-400', bg: 'bg-cyan-50', text: 'text-cyan-700' },
  outForDelivery: { label: 'Out for Delivery', dot: 'bg-violet-400', bg: 'bg-violet-50', text: 'text-violet-700' },
  delivered: { label: 'Delivered', dot: 'bg-emerald-500', bg: 'bg-emerald-50', text: 'text-emerald-700' },
  cancelled: { label: 'Cancelled', dot: 'bg-red-400', bg: 'bg-red-50', text: 'text-red-600' },
  returned: { label: 'Returned', dot: 'bg-orange-400', bg: 'bg-orange-50', text: 'text-orange-600' },
  refunded: { label: 'Refunded', dot: 'bg-rose-400', bg: 'bg-rose-50', text: 'text-rose-600' },
};

const PIE_COLORS = ['#C46B2C', '#2B5F8E', '#22A06B', '#E79A2B', '#7C3AED'];

const CHART_TOOLTIP_STYLE = {
  background: 'var(--paper)',
  border: '1px solid var(--line)',
  borderRadius: 10,
  boxShadow: '0 8px 32px -8px rgba(0,0,0,0.12)',
  fontSize: 13,
  padding: '10px 14px',
};

/* ── Animated counter ── */
function AnimatedNum({ value, prefix = '', suffix = '' }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    if (!value) { setDisplay(0); return; }
    let start = 0;
    const step = value / 35;
    const timer = setInterval(() => {
      start += step;
      if (start >= value) { setDisplay(value); clearInterval(timer); }
      else setDisplay(Math.floor(start));
    }, 18);
    return () => clearInterval(timer);
  }, [value]);
  return <>{prefix}{display.toLocaleString('en-IN')}{suffix}</>;
}

/* ── Dashboard ── */
export default function Dashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [trend, setTrend] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [activePreset, setActivePreset] = useState('all');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [lowStockPage, setLowStockPage] = useState(0);

  /* Register dashboard data with the global AI assistant */
  const { registerPageData } = useAiAssistant();

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, trendRes, prodRes, catRes] = await Promise.all([
        apiClient.get('/orders/stats', { from, to }),
        reportService.salesTrend({ from, to }),
        reportService.products({ metric: 'quantity', limit: 5, from, to }),
        reportService.categories({ limit: 5, from, to }),
      ]);
      setStats(statsRes.data || {});
      setTrend(trendRes.data || []);
      setTopProducts(prodRes.data?.rows || []);
      setCategories(catRes.data?.rows || catRes.data || []);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err.message || 'Failed to load dashboard');
      toast.error(err.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [from, to]);

  const dateRangeLabel = (() => {
    if (!from || !to) return 'All time';
    const f = new Date(from), t = new Date(to);
    const sameYear = f.getFullYear() === t.getFullYear();
    const fmtFrom = f.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', ...(sameYear ? {} : { year: 'numeric' }) });
    const fmtTo = t.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    if (from === to) return fmtTo;
    return `${fmtFrom} \u2013 ${fmtTo}`;
  })();

  // Register dashboard data with the global AI assistant whenever data changes
  useEffect(() => {
    if (stats) {
      registerPageData('dashboard', {
        stats, topProducts, categories,
        dateContext: {
          from: from || 'all time',
          to: to || 'all time',
          activePreset: activePreset || 'custom',
          label: dateRangeLabel,
        }
      });
    }
  }, [stats, topProducts, categories, from, to, activePreset, dateRangeLabel, registerPageData]);

  /* ── Loading skeleton ── */
  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-32 rounded-2xl bg-line/40" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card h-44">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-10 h-10 bg-line/40 rounded-xl" />
                <div className="h-3 w-24 bg-line/40 rounded" />
              </div>
              <div className="h-8 w-32 bg-line/40 rounded mb-2" />
              <div className="h-3 w-28 bg-line/40 rounded mb-4" />
              <div className="border-t border-line pt-3">
                <div className="h-2 bg-line/40 rounded-full w-full" />
              </div>
            </div>
          ))}
        </div>
        <div className="card h-80 bg-line/40" />
      </div>
    );
  }

  /* ── Error state ── */
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center gap-4">
        <div className="w-16 h-16 rounded-2xl bg-red-50 grid place-items-center">
          <AlertTriangle size={28} className="text-red-500" />
        </div>
        <p className="text-ink font-semibold text-lg">{error}</p>
        <button onClick={() => window.location.reload()} className="btn btn-primary">
          <RefreshCw size={15} /> Retry
        </button>
      </div>
    );
  }

  const s = stats || {};
  const recentOrders = s.recentOrders || [];
  const categoryBreakdown = categories;
  const topProductsData = topProducts;
  const lowStockItems = s.lowStockItems || [];
  const weekRevenue = trend.reduce((a, r) => a + (Number(r.revenue) || 0), 0);
  const weekOrders = trend.reduce((a, r) => a + (Number(r.orders) || 0), 0);
  const revGrowth = pct(s.totalRevenue, s.lastMonthRevenue);
  const ordersGrowth = pct(s.todayOrders, s.yesterdayOrders);
  const custGrowth = pct(s.totalCustomers, s.lastWeekCustomers);
  const aovGrowth = pct(s.avgOrderValue, s.lastMonthAvgOrderValue);
  const weekRevGrowth = pct(weekRevenue, s.lastWeekRevenue);
  const weekOrdGrowth = pct(weekOrders, s.lastWeekOrders);
  const pendGrowth = pct(s.pendingOrders, s.yesterdayPendingOrders);
  const lowStockGrowth = pct(s.lowStockCount, s.yesterdayLowStock);
  const goalPct = Math.round(((s.totalRevenue || 0) / (s.monthlyGoal || 1)) * 100);
  const aovPct = Math.round(((s.avgOrderValue || 0) / (s.avgOrderTarget || 1)) * 100);

  const lowStockItemsPerPage = 5;
  const paginatedLowStock = lowStockItems.slice(lowStockPage * lowStockItemsPerPage, (lowStockPage + 1) * lowStockItemsPerPage);
  const totalLowStockPages = Math.ceil(lowStockItems.length / lowStockItemsPerPage);

  const DATE_PRESETS = [
    { label: 'All Time', key: 'all' },
    { label: 'Today', key: 'today' },
    { label: '7 Days', key: '7D' },
    { label: '30 Days', key: '30D' },
    { label: 'This Month', key: 'month' },
  ];

  const applyPreset = (key) => {
    if (key === 'all') {
      setFrom('');
      setTo('');
      setActivePreset('all');
      return;
    }
    const today = new Date();
    const t = today.toISOString().slice(0, 10);
    let f;
    switch (key) {
      case 'today': f = t; break;
      case '7D': { const d = new Date(); d.setDate(d.getDate() - 6); f = d.toISOString().slice(0, 10); break; }
      case '30D': { const d = new Date(); d.setDate(d.getDate() - 29); f = d.toISOString().slice(0, 10); break; }
      case 'month': { const d = new Date(); d.setDate(1); f = d.toISOString().slice(0, 10); break; }
      default: f = t;
    }
    setFrom(f);
    setTo(t);
    setActivePreset(key);
  };

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good Morning';
    if (h < 17) return 'Good Afternoon';
    return 'Good Evening';
  })();

  /* ── Mini sparkline options ── */
  const sparkOpts = (color) => ({
    chart: { type: 'area', sparkline: { enabled: true }, animations: { enabled: true, easing: 'easeinout', speed: 800 } },
    stroke: { curve: 'smooth', width: 2, colors: [color] },
    fill: { type: 'gradient', gradient: { shadeIntensity: 1, opacityFrom: 0.35, opacityTo: 0, stops: [0, 100] } },
    colors: [color],
    tooltip: { enabled: false },
  });

  /* ── BgGlow SVG wave ── */
  const BgGlow = ({ color, data }) => {
    if (!data || data.length < 2) return null;
    const w = 300, h = 120;
    const max = Math.max(...data);
    const min = Math.min(...data);
    const range = max - min || 1;
    const pts = data.map((v, i) => ({
      x: (i / (data.length - 1)) * w,
      y: h - ((v - min) / range) * h * 0.8 - h * 0.1,
    }));
    let d = `M${pts[0].x},${pts[0].y}`;
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const curr = pts[i];
      d += ` C${prev.x + (curr.x - prev.x) * 0.4},${prev.y} ${prev.x + (curr.x - prev.x) * 0.6},${curr.y} ${curr.x},${curr.y}`;
    }
    const areaD = d + ` L${w},${h} L0,${h} Z`;
    const id = `glow-${color.replace('#', '')}`;
    return (
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden" style={{ opacity: 0.12, filter: 'blur(12px)' }}>
        <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="absolute bottom-0 left-0 w-full h-[75%]">
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.9" />
              <stop offset="100%" stopColor={color} stopOpacity="0.05" />
            </linearGradient>
          </defs>
          <path d={areaD} fill={`url(#${id})`} />
          <path d={d} fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" />
        </svg>
      </div>
    );
  };

  const barSparkOpts = {
    chart: { type: 'bar', sparkline: { enabled: true }, animations: { enabled: true, easing: 'easeinout', speed: 800 } },
    plotOptions: { bar: { borderRadius: 3, columnWidth: '55%' } },
    colors: ['#6366f1'],
    tooltip: { enabled: false },
  };

  const AVATARS = [
    'https://randomuser.me/api/portraits/women/44.jpg',
    'https://randomuser.me/api/portraits/men/32.jpg',
    'https://randomuser.me/api/portraits/women/68.jpg',
    'https://randomuser.me/api/portraits/men/75.jpg',
  ];

  /* ── Trend badge ── */
  const TrendBadge = ({ value }) => {
    const v = parseFloat(value);
    if (value === null || value === undefined || isNaN(v)) return null;
    const up = v >= 0;
    return (
      <span className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-semibold ${up ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-500'}`}>
        {up ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
        {Math.abs(v)}%
      </span>
    );
  };

  /* ── ApexCharts — Production-Grade Config ── */
  const xLabels = trend.map((d, i) => {
    const date = new Date(d.period);
    // For long ranges, only show every Nth label to avoid crowding
    const step = trend.length > 20 ? Math.ceil(trend.length / 10) : 1;
    if (i % step !== 0 && i !== trend.length - 1) return '';
    return date.toLocaleDateString('en-IN', trend.length > 7
      ? { day: 'numeric', month: 'short' }
      : { weekday: 'short', day: 'numeric' });
  });

  const areaOptions = {
    chart: {
      type: 'area',
      toolbar: { show: false },
      fontFamily: 'Manrope, inherit',
      parentHeightOffset: 0,
      animations: { enabled: true, easing: 'easeinout', speed: 600, animateGradually: { enabled: true, delay: 60 } },
      dropShadow: { enabled: true, top: 8, left: 0, blur: 12, color: '#C46B2C', opacity: 0.12 },
    },
    colors: ['#C46B2C', '#3B82F6'],
    fill: {
      type: ['gradient', 'gradient'],
      gradient: {
        type: 'vertical',
        shadeIntensity: 0.5,
        opacityFrom: [0.35, 0.25],
        opacityTo: [0.01, 0.01],
        stops: [0, 90, 100],
      },
    },
    dataLabels: { enabled: false },
    stroke: { curve: 'smooth', width: [3, 2.5], dashArray: [0, 0] },
    markers: {
      size: 0,
      hover: { size: 6, sizeOffset: 2 },
      strokeColors: ['#C46B2C', '#3B82F6'],
      strokeWidth: 2,
      fillOpacity: 1,
      colors: ['#fff'],
    },
    xaxis: {
      categories: xLabels,
      axisBorder: { show: false },
      axisTicks: { show: false },
      labels: {
        style: { colors: '#766A61', fontSize: '11px', fontFamily: 'Manrope, inherit', fontWeight: 500 },
        rotate: -20,
        rotateAlways: false,
        hideOverlappingLabels: true,
      },
      crosshairs: {
        show: true,
        width: 1,
        stroke: { color: '#D4C8B8', width: 1.5, dashArray: 4 },
      },
      tooltip: { enabled: false },
    },
    yaxis: [
      {
        seriesName: 'Revenue',
        labels: {
          style: { colors: '#C46B2C', fontSize: '11px', fontFamily: 'Manrope, inherit', fontWeight: 600 },
          formatter: (v) => v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`,
        },
        axisBorder: { show: false },
        axisTicks: { show: false },
      },
      {
        seriesName: 'Orders',
        opposite: true,
        labels: {
          style: { colors: '#3B82F6', fontSize: '11px', fontFamily: 'Manrope, inherit', fontWeight: 600 },
          formatter: (v) => Math.round(v),
        },
        axisBorder: { show: false },
        axisTicks: { show: false },
      },
    ],
    grid: {
      borderColor: '#E8DED2',
      strokeDashArray: 4,
      xaxis: { lines: { show: false } },
      yaxis: { lines: { show: true } },
      padding: { top: 8, right: 16, bottom: 0, left: 8 },
    },
    tooltip: {
      shared: true,
      intersect: false,
      theme: false,
      custom: ({ series, seriesIndex, dataPointIndex, w }) => {
        const rev = series[0][dataPointIndex] || 0;
        const ord = series[1][dataPointIndex] || 0;
        const label = w.globals.categoryLabels[dataPointIndex] || xLabels[dataPointIndex] || '';
        return `<div style="background:#FFFDFC;border:1px solid #E8DED2;border-radius:10px;padding:12px 16px;box-shadow:0 8px 32px -8px rgba(36,27,22,0.18);font-family:Manrope,sans-serif;min-width:160px;">
          <div style="font-size:11px;font-weight:700;color:#766A61;text-transform:uppercase;letter-spacing:.07em;margin-bottom:8px;">${label}</div>
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">
            <span style="width:10px;height:10px;border-radius:50%;background:#C46B2C;flex-shrink:0;"></span>
            <span style="font-size:13px;font-weight:700;color:#241B16;">₹${Number(rev).toLocaleString('en-IN')}</span>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <span style="width:10px;height:10px;border-radius:50%;background:#3B82F6;flex-shrink:0;"></span>
            <span style="font-size:13px;font-weight:700;color:#241B16;">${ord} orders</span>
          </div>
        </div>`;
      },
    },
    legend: { show: false },
  };
  const areaSeries = [
    { name: 'Revenue', data: trend.map(d => Number(d.revenue) || 0) },
    { name: 'Orders', data: trend.map(d => Number(d.orders) || 0) },
  ];
  const pieOptions = {
    chart: { type: 'donut', fontFamily: 'inherit' },
    labels: categoryBreakdown.map(c => c.name),
    colors: PIE_COLORS,
    dataLabels: { enabled: false },
    stroke: { show: false },
    legend: { show: false },
    plotOptions: { pie: { donut: { size: '72%', labels: { show: true, name: { fontSize: '12px', color: 'var(--muted)' }, value: { fontSize: '16px', fontWeight: 700, color: 'var(--ink)', formatter: (val) => inr(val) }, total: { show: true, label: 'Total', fontSize: '11px', color: 'var(--muted)', formatter: (w) => inr(w.globals.seriesTotals.reduce((a, b) => a + b, 0)) } } } } },
    tooltip: { y: { formatter: (val) => inr(val) } }
  };
  const pieSeries = categoryBreakdown.map(c => c.revenue || 0);

  return (
    <div className="space-y-6">

      {/* ═══ PROFESSIONAL HEADER ═══ */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-ink">Dashboard</h1>
          <p className="text-sm text-muted mt-0.5">{dateRangeLabel}</p>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Live {lastUpdated ? ` \u2022 ${lastUpdated.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}` : ''}
          </div>

          <button onClick={load} className="btn btn-secondary btn-sm gap-1.5">
            <RefreshCw size={13} /> Refresh
          </button>
        </div>
      </div>



      {/* Date Range Controls */}
      <div className="flex flex-wrap items-center gap-2">
        {DATE_PRESETS.map(p => (
          <button key={p.key} onClick={() => applyPreset(p.key)}
            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200"
            style={activePreset === p.key ? { background: 'var(--ink)', color: 'var(--paper)' } : { background: 'var(--surface-2)', color: 'var(--ink-2)', border: '1px solid var(--line)' }}>
            {p.label}
          </button>
        ))}
        <div className="w-px h-6 mx-1" style={{ background: 'var(--line)' }} />
        <div className="flex items-center gap-2">
          <DatePicker value={from} onChange={(e) => { setFrom(e.target.value); setActivePreset(''); }} className="w-40" />
          <span className="text-xs" style={{ color: 'var(--muted)' }}>to</span>
          <DatePicker value={to} onChange={(e) => { setTo(e.target.value); setActivePreset(''); }} className="w-40" />
        </div>
      </div>

      {/* \u2550\u2550\u2550 PRIMARY KPI CARDS \u2550\u2550\u2550 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

        {/* Card 1: Total Revenue */}
        <div className="card relative overflow-hidden group hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300">
          <BgGlow color="#16a34a" data={trend.map(d => d.revenue || 0)} />
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-10 h-10 rounded-xl bg-emerald-50 grid place-items-center">
                  <IndianRupee size={18} className="text-emerald-600" />
                </span>
                <span className="text-[13px] text-muted font-medium">Total Revenue</span>
              </div>
              <TrendBadge value={revGrowth} />
            </div>
            <div className="flex items-end justify-between gap-2">
              <div>
                <div className="text-[28px] font-bold tracking-tight text-ink tnum leading-none">{inr(s.totalRevenue)}</div>
                <div className="text-xs text-muted mt-1.5">Total revenue for period</div>
              </div>
              <div className="w-24 h-14 -mb-1">
                <Chart options={sparkOpts('#16a34a')} series={[{ data: trend.map(d => d.revenue || 0) }]} type="area" height={56} />
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-line">
              <div className="flex items-center justify-between text-[11px] text-muted mb-1.5">
                <span className="flex items-center gap-1"><Target size={11} /> {goalPct}% of monthly goal</span>
                <span className="tnum font-semibold text-ink">{inr(s.monthlyGoal)}</span>
              </div>
              <div className="h-2 bg-surface-2 rounded-full overflow-hidden">
                <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600 transition-all duration-700" style={{ width: `${Math.min(goalPct, 100)}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: Today's Orders */}
        <div className="card relative overflow-hidden group hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300">
          <BgGlow color="#3b82f6" data={trend.map(d => d.orders || 0)} />
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-10 h-10 rounded-xl bg-blue-50 grid place-items-center">
                  <Package size={18} className="text-blue-600" />
                </span>
                <span className="text-[13px] text-muted font-medium">Today's Orders</span>
              </div>
              <TrendBadge value={ordersGrowth} />
            </div>
            <div className="flex items-end justify-between gap-2">
              <div>
                <div className="text-[28px] font-bold tracking-tight text-ink tnum leading-none">{s.todayOrders ?? 0}</div>
                <div className="text-xs text-muted mt-1.5">Orders placed today</div>
              </div>
              <div className="w-24 h-14 -mb-1">
                <Chart options={barSparkOpts} series={[{ data: trend.map(d => d.orders || 0) }]} type="bar" height={56} />
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-line flex items-center gap-4">
              <div className="flex items-center gap-1.5 text-xs">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                <span className="font-semibold text-ink tnum">{s.pendingOrders ?? 0}</span>
                <span className="text-muted">Pending</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="font-semibold text-ink tnum">{s.deliveredToday ?? 0}</span>
                <span className="text-muted">Delivered</span>
              </div>
            </div>
          </div>
        </div>

        {/* Card 3: Total Customers */}
        <div className="card relative overflow-hidden group hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300">
          <BgGlow color="#8b5cf6" data={[320, 340, 355, 348, 380, 395, 410]} />
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-10 h-10 rounded-xl bg-violet-50 grid place-items-center">
                  <Users size={18} className="text-orange-600" />
                </span>
                <span className="text-[13px] text-muted font-medium">Total Customers</span>
              </div>
              <TrendBadge value={custGrowth} />
            </div>
            <div className="flex items-end justify-between gap-2">
              <div>
                <div className="text-[28px] font-bold tracking-tight text-ink tnum leading-none">{(s.totalCustomers ?? 0).toLocaleString('en-IN')}</div>
                <div className="text-xs text-muted mt-1.5">Total registered customers</div>
              </div>
              <div className="flex items-center -space-x-2 shrink-0">
                {AVATARS.map((src, i) => (
                  <img key={i} src={src} alt="" className="w-8 h-8 rounded-full border-2 border-paper object-cover" />
                ))}
                <span className="w-8 h-8 rounded-full border-2 border-paper bg-violet-100 grid place-items-center text-[10px] font-bold text-violet-700">+{s.newCustomersToday ?? 0}</span>
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-line flex items-center gap-4">
              <div className="flex items-center gap-1.5 text-xs">
                <Users size={13} className="text-muted" />
                <span className="font-semibold text-ink tnum">{s.newCustomersThisWeek ?? 0}</span>
                <span className="text-muted">new this week</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs">
                <span className="w-2 h-2 rounded-full bg-violet-400" />
                <span className="font-semibold text-ink tnum">{s.newCustomersToday ?? 0}</span>
                <span className="text-muted">new today</span>
              </div>
            </div>
          </div>
        </div>

        {/* Card 4: Avg. Order Value */}
        <div className="card relative overflow-hidden group hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300">
          <BgGlow color="#f59e0b" data={trend.map(d => Math.round((d.revenue || 0) / Math.max(d.orders || 1, 1)))} />
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-10 h-10 rounded-xl bg-amber-50 grid place-items-center">
                  <ShoppingBag size={18} className="text-amber-600" />
                </span>
                <span className="text-[13px] text-muted font-medium">Avg. Order Value</span>
              </div>
              <TrendBadge value={aovGrowth} />
            </div>
            <div className="flex items-end justify-between gap-2">
              <div>
                <div className="text-[28px] font-bold tracking-tight text-ink tnum leading-none">{inr(s.avgOrderValue)}</div>
                <div className="text-xs text-muted mt-1.5">Revenue per order (avg)</div>
              </div>
              <div className="w-24 h-14 -mb-1">
                <Chart options={sparkOpts('#f59e0b')} series={[{ data: trend.map(d => Math.round((d.revenue || 0) / Math.max(d.orders || 1, 1))) }]} type="area" height={56} />
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-line">
              <div className="flex items-center justify-between text-[11px] text-muted mb-1.5">
                <span className="flex items-center gap-1"><Target size={11} /> Target {inr(s.avgOrderTarget)}</span>
                <span className="font-semibold text-ink">{aovPct}%</span>
              </div>
              <div className="h-2 bg-surface-2 rounded-full overflow-hidden">
                <div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500 transition-all duration-700" style={{ width: `${Math.min(aovPct, 100)}%` }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ═══ SECONDARY QUICK-STATS ═══ */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        {[
          { label: 'Period Orders', value: weekOrders, icon: Package, accent: 'bg-blue-50', iconColor: 'text-blue-600', sub: `${weekOrders} orders in range` },
          { label: 'Pending Orders', value: s.pendingOrders ?? 0, icon: Clock, accent: 'bg-amber-50', iconColor: 'text-amber-600', sub: 'Awaiting fulfilment' },
          { label: 'Low Stock Items', value: s.lowStockCount ?? 0, icon: AlertTriangle, accent: 'bg-red-50', iconColor: 'text-red-600', sub: 'Items below threshold' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="card !p-4 sm:!p-5 group hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 relative overflow-hidden">
              <div className={`absolute -top-6 -right-6 w-16 h-16 rounded-full ${item.accent} opacity-40 group-hover:opacity-70 transition-opacity duration-500`} />
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-2.5">
                  <div className="flex items-center gap-2">
                    <span className={`w-9 h-9 rounded-xl grid place-items-center ${item.accent} ${item.iconColor}`}>
                      <Icon size={16} />
                    </span>
                    <span className="text-[11px] uppercase tracking-wider text-muted font-bold">{item.label}</span>
                  </div>
                  <TrendBadge value={item.growth} />
                </div>
                <div className="text-xl font-bold text-ink tnum leading-none">{item.value}</div>
                <div className="text-[11px] text-muted mt-1.5">{item.sub}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* \u2550\u2550\u2550 REVENUE CHART \u2550\u2550\u2550 */}
      <div className="card p-0 overflow-hidden">
        <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-line flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-ink flex items-center gap-2">
              <span className="w-1.5 h-5 rounded-full bg-accent" />
              Revenue Overview
            </h2>
            <div className="flex items-center gap-4 text-xs text-muted mt-1.5">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: '#C46B2C' }} /> Revenue
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: '#2B5F8E' }} /> Orders
              </span>
            </div>
          </div>
          <span className="text-xs font-medium px-2.5 py-1 rounded-lg" style={{ background: 'var(--surface-2)', color: 'var(--ink-2)', border: '1px solid var(--line)' }}>
            {dateRangeLabel}
          </span>
        </div>
        <div className="px-3 sm:px-4 py-4">
          {trend.every((d) => !d.revenue) ? (
            <div className="text-center text-muted py-16">
              <BarChart3 size={36} className="mx-auto text-line-strong mb-3" />
              <p className="font-medium text-ink mb-1">No sales data</p>
              <p className="text-xs">No revenue recorded for this period.</p>
            </div>
          ) : (
            <div className="h-64 sm:h-80 xl:h-96">
              <Chart options={areaOptions} series={areaSeries} type="area" height="100%" />
            </div>
          )}
        </div>
      </div>

      {/* \u2550\u2550\u2550 MIDDLE ROW: CATEGORY BREAKDOWN + TOP PRODUCTS \u2550\u2550\u2550 */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 sm:gap-6">
        {/* Category Breakdown (donut) */}
        <div className="card p-0 overflow-hidden lg:col-span-2">
          <div className="px-5 py-4 border-b border-line">
            <h2 className="text-sm font-bold text-ink flex items-center gap-2">
              <span className="w-1.5 h-5 rounded-full bg-violet-500" />
              Sales by Category
            </h2>
            <p className="text-xs text-muted mt-1">Revenue distribution</p>
          </div>
          {categoryBreakdown.length === 0 ? (
            <div className="text-center text-muted py-16 px-5">
              <BarChart3 size={32} className="mx-auto text-line-strong mb-3" />
              <p className="font-medium text-ink text-sm">No category data</p>
            </div>
          ) : (
            <div className="p-5">
              <div className="h-52">
                <Chart options={pieOptions} series={pieSeries} type="donut" height="100%" />
              </div>
              <div className="space-y-2.5 mt-3">
                {categoryBreakdown.map((cat, i) => (
                  <div key={cat.name} className="flex items-center gap-3 group/cat">
                    <span className="w-3 h-3 rounded-full shrink-0" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                    <span className="flex-1 text-sm text-ink-2 truncate">{cat.name}</span>
                    <span className="text-xs text-muted tnum">{inr(cat.revenue)}</span>
                    <span className="text-xs font-bold text-ink tnum w-10 text-right">{cat.percentage}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Top Selling Products */}
        <div className="card p-0 overflow-hidden lg:col-span-3">
          <div className="px-5 py-4 border-b border-line flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-ink flex items-center gap-2">
                <span className="w-1.5 h-5 rounded-full bg-amber-500" />
                Top Selling Products
              </h2>
              <p className="text-xs text-muted mt-1">Best performers by quantity sold</p>
            </div>
            {topProductsData.length > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-600 text-[11px] font-bold">{topProductsData.length}</span>
            )}
          </div>
          {topProductsData.length === 0 ? (
            <div className="text-center text-muted py-16 px-5">
              <Flame size={32} className="mx-auto text-line-strong mb-3" />
              <p className="font-medium text-ink text-sm">No sales data yet</p>
            </div>
          ) : (
            <div className="divide-y divide-line">
              {topProductsData.map((p, i) => {
                const maxQty = topProductsData[0]?.totalQty || topProductsData[0]?.quantity || 1;
                const barWidth = ((p.totalQty || p.quantity || 0) / maxQty) * 100;
                return (
                  <div key={p.name} className="flex items-center gap-4 px-5 py-3.5 hover:bg-surface-2/50 transition-colors group/prod">
                    <span className="text-xs font-bold text-muted w-5 text-center shrink-0">
                      {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
                    </span>
                    <div className="w-10 h-10 rounded-xl bg-surface-2 border border-line overflow-hidden shrink-0">
                      {(p.thumbnail || p.image) ? (
                        <img src={p.thumbnail || p.image} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full grid place-items-center"><Package size={16} className="text-muted" /></div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-sm font-medium text-ink truncate">{p.name}</span>
                        <span className="text-xs text-muted tnum shrink-0">{p.totalQty || p.quantity || 0} sold</span>
                      </div>
                      <div className="h-1.5 bg-surface-2 rounded-full overflow-hidden">
                        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${barWidth}%`, background: PIE_COLORS[i % PIE_COLORS.length] }} />
                      </div>
                    </div>
                    <span className="text-sm font-bold text-ink tnum w-20 text-right shrink-0">{inr(p.totalRevenue || p.revenue)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* \u2550\u2550\u2550 BOTTOM ROW: RECENT ORDERS + LOW STOCK \u2550\u2550\u2550 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        {/* Recent Orders */}
        <div className="card p-0 overflow-hidden lg:col-span-2">
          <div className="px-5 py-4 border-b border-line flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-ink flex items-center gap-2">
                <span className="w-1.5 h-5 rounded-full bg-blue-500" />
                Recent Orders
                {recentOrders.length > 0 && (
                  <span className="ml-1 px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 text-[11px] font-bold">{recentOrders.length}</span>
                )}
              </h2>
              <p className="text-xs text-muted mt-1">Latest transactions</p>
            </div>
            <button onClick={() => navigate('/orders')} className="text-xs font-semibold text-accent hover:text-accent-hover flex items-center gap-1 transition-colors">
              View All <ChevronRight size={14} />
            </button>
          </div>
          {recentOrders.length === 0 ? (
            <div className="py-16 text-center">
              <div className="w-14 h-14 rounded-2xl bg-surface-3 grid place-items-center mx-auto mb-3">
                <Package size={24} className="text-line-strong" />
              </div>
              <p className="text-sm font-semibold text-ink mb-1">No orders yet</p>
              <p className="text-xs text-muted">Orders will show up here.</p>
            </div>
          ) : (
            <div className="divide-y divide-line">
              {recentOrders.map((o) => {
                const statusConf = STATUS_CONFIG[o.status] || STATUS_CONFIG.pending;
                return (
                  <div key={o.Id || (o.id || o._id) || o.id || o.orderId} onClick={() => navigate(`/orders/${o.Id || o.id || o._id}`)} className="flex items-center gap-4 px-5 py-3.5 hover:bg-surface-2/50 cursor-pointer transition-colors group/row">
                    <div className="w-10 h-10 rounded-xl bg-surface-2 group-hover/row:bg-accent/10 grid place-items-center transition-colors shrink-0">
                      <Package size={17} className="text-muted group-hover/row:text-accent transition-colors" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-ink font-mono">#{o.orderId}</span>
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold capitalize ${statusConf.bg} ${statusConf.text}`}>
                          {statusConf.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted mt-0.5">
                        <span>{o.customer}</span>
                        <span className="text-line-strong">\u2022</span>
                        <span>{o.paymentMethod}</span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-bold text-ink tnum">{inr(o.total)}</div>
                      <div className="text-[11px] text-muted">{timeAgo(o.createdAt)}</div>
                    </div>
                    <ChevronRight size={16} className="text-line-strong group-hover/row:text-muted transition-colors shrink-0" />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Low Stock Alert */}
        <div className="card p-0 overflow-hidden">
          <div className="px-5 py-4 border-b border-line flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-ink flex items-center gap-2">
                <span className="w-1.5 h-5 rounded-full bg-red-500" />
                Low Stock Alert
                {lowStockItems.length > 0 && (
                  <span className="ml-1 px-2 py-0.5 rounded-full bg-red-50 text-red-600 text-[11px] font-bold">{lowStockItems.length}</span>
                )}
              </h2>
              <p className="text-xs text-muted mt-1">Items needing restock</p>
            </div>
            <button onClick={() => navigate('/inventory')} className="text-xs font-semibold text-accent hover:text-accent-hover flex items-center gap-1 transition-colors">
              Inventory <ChevronRight size={14} />
            </button>
          </div>
          {lowStockItems.length === 0 ? (
            <div className="py-16 text-center">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 grid place-items-center mx-auto mb-3">
                <Zap size={24} className="text-emerald-500" />
              </div>
              <p className="text-sm font-semibold text-ink mb-1">All stocked up!</p>
              <p className="text-xs text-muted">No items below threshold.</p>
            </div>
          ) : (
            <div className="p-5 flex flex-col h-[calc(100%-61px)]">
              <div className="space-y-4 flex-1">
                {paginatedLowStock.map((item) => {
                  const pctFilled = Math.max(5, Math.round((item.stock / Math.max(item.threshold, 1)) * 100));
                  const barColor = pctFilled <= 30 ? 'critical' : 'warning';
                  return (
                    <div key={item.name} className="group/stock">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-sm text-ink font-medium truncate flex-1">{item.name}</span>
                        <span className={`text-xs font-bold tnum ml-2 ${barColor === 'critical' ? 'text-red-600' : 'text-orange-500'}`}>
                          {item.stock} left <span className="text-muted font-normal text-[10px] ml-1">(Threshold: {item.threshold})</span>
                        </span>
                      </div>
                      <div className="h-1.5 bg-surface-2 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full transition-all duration-500 ${barColor === 'critical' ? 'bg-red-500' : 'bg-orange-500'}`} style={{ width: `${Math.min(pctFilled, 100)}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
              {lowStockItems.length > lowStockItemsPerPage && (
                <div className="flex items-center justify-between pt-4 mt-4 border-t border-line">
                  <span className="text-[11px] text-muted">Showing {lowStockPage * lowStockItemsPerPage + 1}-{Math.min((lowStockPage + 1) * lowStockItemsPerPage, lowStockItems.length)} of {lowStockItems.length}</span>
                  <div className="flex items-center gap-1">
                    <button onClick={() => setLowStockPage(p => Math.max(0, p - 1))} disabled={lowStockPage === 0} className="w-7 h-7 rounded flex items-center justify-center bg-surface-1 hover:bg-surface-2 text-ink disabled:opacity-30 disabled:hover:bg-surface-1 transition-colors border border-line">
                      <ChevronRight className="rotate-180" size={14} />
                    </button>
                    <button onClick={() => setLowStockPage(p => Math.min(totalLowStockPages - 1, p + 1))} disabled={lowStockPage === totalLowStockPages - 1} className="w-7 h-7 rounded flex items-center justify-center bg-surface-1 hover:bg-surface-2 text-ink disabled:opacity-30 disabled:hover:bg-surface-1 transition-colors border border-line">
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>

  );
}



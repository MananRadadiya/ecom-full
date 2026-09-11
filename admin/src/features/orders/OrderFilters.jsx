import { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Calendar, CreditCard, Truck, IndianRupee, SlidersHorizontal, 
  X, Check, ChevronDown, Search, RotateCcw
} from 'lucide-react';
import SlidePanel from '../../components/ui/SlidePanel';
import apiClient from '../../lib/apiClient';

// Helper to format Date to YYYY-MM-DD
function toDateStr(d) {
  if (!d) return '';
  const date = new Date(d);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// Compute date ranges
export function getDateRangeFromPreset(preset) {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  switch (preset) {
    case 'today':
      return {
        dateFrom: `${toDateStr(todayStart)} 00:00:00`,
        dateTo: `${toDateStr(todayEnd)} 23:59:59`,
        label: 'Today'
      };
    case 'yesterday': {
      const yStart = new Date(todayStart);
      yStart.setDate(yStart.getDate() - 1);
      return {
        dateFrom: `${toDateStr(yStart)} 00:00:00`,
        dateTo: `${toDateStr(yStart)} 23:59:59`,
        label: 'Yesterday'
      };
    }
    case 'last7': {
      const d7 = new Date(todayStart);
      d7.setDate(d7.getDate() - 6);
      return {
        dateFrom: `${toDateStr(d7)} 00:00:00`,
        dateTo: `${toDateStr(todayEnd)} 23:59:59`,
        label: 'Last 7 days'
      };
    }
    case 'last30': {
      const d30 = new Date(todayStart);
      d30.setDate(d30.getDate() - 29);
      return {
        dateFrom: `${toDateStr(d30)} 00:00:00`,
        dateTo: `${toDateStr(todayEnd)} 23:59:59`,
        label: 'Last 30 days'
      };
    }
    case 'thisMonth': {
      const mStart = new Date(now.getFullYear(), now.getMonth(), 1);
      return {
        dateFrom: `${toDateStr(mStart)} 00:00:00`,
        dateTo: `${toDateStr(todayEnd)} 23:59:59`,
        label: 'This month'
      };
    }
    default:
      return null;
  }
}

export default function OrderFilters({
  filters,
  onFilterChange,
  onResetFilters,
  deliveryPartners = [],
}) {
  // Popover state ('date' | 'payment' | 'partner' | 'value' | null)
  const [activePopover, setActivePopover] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Custom date local inputs
  const [customFrom, setCustomFrom] = useState(filters.customFrom || '');
  const [customTo, setCustomTo] = useState(filters.customTo || '');

  // Partner search input in popover
  const [partnerSearch, setPartnerSearch] = useState('');

  // Order value local inputs in popover
  const [minValue, setMinValue] = useState(filters.minTotal || '');
  const [maxValue, setMaxValue] = useState(filters.maxTotal || '');

  // Drawer draft state (only committed on "Apply Filters")
  const [drawerDraft, setDrawerDraft] = useState({ ...filters });

  // Delivery slots and coupons fetched from store
  const [deliverySlots, setDeliverySlots] = useState([]);
  const [availableCoupons, setAvailableCoupons] = useState([]);

  // Fetch slots & coupons once
  useEffect(() => {
    apiClient.get('/settings/public')
      .then(res => {
        if (res.data?.deliverySlots) {
          setDeliverySlots(res.data.deliverySlots);
        }
      })
      .catch(() => {});

    apiClient.get('/coupons', { limit: 100 })
      .then(res => {
        if (res.data) {
          setAvailableCoupons(Array.isArray(res.data) ? res.data : []);
        }
      })
      .catch(() => {});
  }, []);

  // Update local states when external filters prop changes
  useEffect(() => {
    setCustomFrom(filters.customFrom || '');
    setCustomTo(filters.customTo || '');
    setMinValue(filters.minTotal || '');
    setMaxValue(filters.maxTotal || '');
  }, [filters]);

  // Click outside listener to close popovers
  const containerRef = useRef(null);
  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setActivePopover(null);
      }
    }
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setActivePopover(null);
      }
    }
    if (activePopover) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [activePopover]);

  const togglePopover = (name) => {
    setActivePopover(prev => prev === name ? null : name);
  };

  // ── Date presets handling ──
  const handleDatePreset = (presetKey) => {
    if (!presetKey) {
      onFilterChange({ datePreset: '', dateFrom: '', dateTo: '', customFrom: '', customTo: '' });
      setActivePopover(null);
      return;
    }
    const range = getDateRangeFromPreset(presetKey);
    if (range) {
      onFilterChange({
        datePreset: presetKey,
        dateFrom: range.dateFrom,
        dateTo: range.dateTo,
        customFrom: '',
        customTo: '',
      });
    }
    setActivePopover(null);
  };

  const handleApplyCustomDate = () => {
    if (!customFrom && !customTo) return;
    onFilterChange({
      datePreset: 'custom',
      dateFrom: customFrom ? `${customFrom} 00:00:00` : '',
      dateTo: customTo ? `${customTo} 23:59:59` : '',
      customFrom,
      customTo,
    });
    setActivePopover(null);
  };

  // ── Payment handling ──
  const handlePaymentSelect = (val) => {
    if (!val || val === 'all') {
      onFilterChange({ payment: '' });
    } else {
      onFilterChange({ payment: val });
    }
    setActivePopover(null);
  };

  // ── Partner handling ──
  const handlePartnerSelect = (val) => {
    onFilterChange({ deliveryPartner: val === 'all' ? '' : val });
    setActivePopover(null);
    setPartnerSearch('');
  };

  // ── Value handling ──
  const handleValuePreset = (presetKey) => {
    if (!presetKey || presetKey === 'any') {
      onFilterChange({ valuePreset: '', minTotal: '', maxTotal: '' });
      setActivePopover(null);
      return;
    }
    let min = '';
    let max = '';
    if (presetKey === 'under500') max = '500';
    else if (presetKey === '500-1000') { min = '500'; max = '1000'; }
    else if (presetKey === '1000-2500') { min = '1000'; max = '2500'; }
    else if (presetKey === '2500plus') min = '2500';

    onFilterChange({
      valuePreset: presetKey,
      minTotal: min,
      maxTotal: max,
    });
    setActivePopover(null);
  };

  const handleApplyCustomValue = () => {
    if (!minValue && !maxValue) return;
    onFilterChange({
      valuePreset: 'custom',
      minTotal: minValue,
      maxTotal: maxValue,
    });
    setActivePopover(null);
  };

  // ── Drawer handling ──
  const openDrawer = () => {
    setDrawerDraft({ ...filters });
    setIsDrawerOpen(true);
    setActivePopover(null);
  };

  const closeDrawer = () => {
    setIsDrawerOpen(false);
  };

  const applyDrawer = () => {
    let dateFrom = drawerDraft.dateFrom;
    let dateTo = drawerDraft.dateTo;
    if (drawerDraft.datePreset && drawerDraft.datePreset !== 'custom') {
      const r = getDateRangeFromPreset(drawerDraft.datePreset);
      if (r) {
        dateFrom = r.dateFrom;
        dateTo = r.dateTo;
      }
    } else if (drawerDraft.customFrom || drawerDraft.customTo) {
      dateFrom = drawerDraft.customFrom ? `${drawerDraft.customFrom} 00:00:00` : '';
      dateTo = drawerDraft.customTo ? `${drawerDraft.customTo} 23:59:59` : '';
    }

    onFilterChange({
      ...drawerDraft,
      dateFrom,
      dateTo,
    });
    setIsDrawerOpen(false);
  };

  const resetDrawer = () => {
    const emptyState = {
      datePreset: '',
      dateFrom: '',
      dateTo: '',
      customFrom: '',
      customTo: '',
      payment: '',
      deliveryPartner: '',
      valuePreset: '',
      minTotal: '',
      maxTotal: '',
      customer: '',
      itemCount: '',
      coupon: '',
      deliverySlot: '',
    };
    setDrawerDraft(emptyState);
    onResetFilters();
    setIsDrawerOpen(false);
  };

  // ── Calculate Active Filter Chips ──
  const activeChips = useMemo(() => {
    const list = [];

    // Date
    if (filters.datePreset) {
      let label = 'Date';
      if (filters.datePreset === 'today') label = 'Today';
      else if (filters.datePreset === 'yesterday') label = 'Yesterday';
      else if (filters.datePreset === 'last7') label = 'Last 7 days';
      else if (filters.datePreset === 'last30') label = 'Last 30 days';
      else if (filters.datePreset === 'thisMonth') label = 'This month';
      else if (filters.datePreset === 'custom' && (filters.customFrom || filters.customTo)) {
        label = `${filters.customFrom || '...'} → ${filters.customTo || '...'}`;
      }
      list.push({ key: 'date', label, clear: () => onFilterChange({ datePreset: '', dateFrom: '', dateTo: '', customFrom: '', customTo: '' }) });
    }

    // Payment
    if (filters.payment) {
      const payments = filters.payment.split(',').map(p => p.trim()).filter(Boolean);
      payments.forEach(p => {
        let pLabel = p.toUpperCase();
        if (p === 'paid') pLabel = 'Paid';
        if (p === 'pending') pLabel = 'Pending Payment';
        if (p === 'failed') pLabel = 'Failed';
        if (p === 'cod') pLabel = 'COD';
        if (p === 'online') pLabel = 'Online';

        list.push({
          key: `payment-${p}`,
          label: pLabel,
          clear: () => {
            const next = payments.filter(item => item !== p).join(',');
            onFilterChange({ payment: next });
          }
        });
      });
    }

    // Delivery Partner
    if (filters.deliveryPartner) {
      const label = filters.deliveryPartner === 'unassigned' ? 'Unassigned' : `🚚 ${filters.deliveryPartner}`;
      list.push({ key: 'deliveryPartner', label, clear: () => onFilterChange({ deliveryPartner: '' }) });
    }

    // Order Value
    if (filters.valuePreset || filters.minTotal || filters.maxTotal) {
      let label = 'Order Value';
      if (filters.valuePreset === 'under500') label = 'Under ₹500';
      else if (filters.valuePreset === '500-1000') label = '₹500 – ₹1,000';
      else if (filters.valuePreset === '1000-2500') label = '₹1,000 – ₹2,500';
      else if (filters.valuePreset === '2500plus') label = '₹2,500+';
      else if (filters.minTotal && filters.maxTotal) label = `₹${filters.minTotal} – ₹${filters.maxTotal}`;
      else if (filters.minTotal) label = `Min ₹${filters.minTotal}`;
      else if (filters.maxTotal) label = `Max ₹${filters.maxTotal}`;
      list.push({ key: 'orderValue', label, clear: () => onFilterChange({ valuePreset: '', minTotal: '', maxTotal: '' }) });
    }

    // Customer
    if (filters.customer) {
      list.push({ key: 'customer', label: `Customer: ${filters.customer}`, clear: () => onFilterChange({ customer: '' }) });
    }

    // Item Count
    if (filters.itemCount) {
      let label = `${filters.itemCount} items`;
      if (filters.itemCount === '1') label = '1 item';
      else if (filters.itemCount === '2-5') label = '2–5 items';
      else if (filters.itemCount === '5+') label = '5+ items';
      list.push({ key: 'itemCount', label, clear: () => onFilterChange({ itemCount: '' }) });
    }

    // Coupon
    if (filters.coupon) {
      const label = filters.coupon === 'any' ? 'Coupon Applied' : `Coupon: ${filters.coupon}`;
      list.push({ key: 'coupon', label, clear: () => onFilterChange({ coupon: '' }) });
    }

    // Slot
    if (filters.deliverySlot) {
      list.push({ key: 'deliverySlot', label: `Slot: ${filters.deliverySlot}`, clear: () => onFilterChange({ deliverySlot: '' }) });
    }

    return list;
  }, [filters, onFilterChange]);

  const activeCount = activeChips.length;

  // Filtered partners for search in popover
  const filteredPartners = useMemo(() => {
    if (!partnerSearch.trim()) return deliveryPartners;
    return deliveryPartners.filter(p => 
      p.name?.toLowerCase().includes(partnerSearch.toLowerCase()) ||
      p.mobile?.includes(partnerSearch)
    );
  }, [deliveryPartners, partnerSearch]);

  // Common button classes for quick filter chips
  const getChipBtnClass = (isActive) => `
    inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-xs font-medium 
    transition-all duration-150 whitespace-nowrap cursor-pointer select-none border shadow-2xs
    ${isActive 
      ? 'border-accent bg-accent-wash text-accent font-semibold' 
      : 'bg-paper border-line text-ink-2 hover:border-ink hover:text-ink hover:bg-surface-2'}
  `;

  return (
    <div className="relative z-30 flex flex-col gap-2.5 mb-4" ref={containerRef}>
      {/* Secondary Quick Filter Row */}
      <div className="flex flex-wrap items-center gap-2">
        {/* ── 1. Date Filter ── */}
        <div className="relative">
          <button
            type="button"
            onClick={() => togglePopover('date')}
            className={getChipBtnClass(Boolean(filters.datePreset))}
            aria-expanded={activePopover === 'date'}
          >
            <Calendar size={14} className={filters.datePreset ? 'text-accent' : 'text-muted'} />
            <span>
              {filters.datePreset === 'today' ? 'Today' :
               filters.datePreset === 'yesterday' ? 'Yesterday' :
               filters.datePreset === 'last7' ? 'Last 7 days' :
               filters.datePreset === 'last30' ? 'Last 30 days' :
               filters.datePreset === 'thisMonth' ? 'This month' :
               filters.datePreset === 'custom' ? 'Custom Date' : 'Date'}
            </span>
            <ChevronDown size={13} className={`transition-transform duration-150 ${activePopover === 'date' ? 'rotate-180' : ''}`} />
          </button>

          {activePopover === 'date' && (
            <div className="absolute left-0 top-full mt-2 w-64 bg-paper rounded-xl border border-line shadow-elevated z-50 p-1.5 overflow-hidden animate-scale-in">
              <div className="space-y-0.5">
                {[
                  { key: '', label: 'All time' },
                  { key: 'today', label: 'Today' },
                  { key: 'yesterday', label: 'Yesterday' },
                  { key: 'last7', label: 'Last 7 days' },
                  { key: 'last30', label: 'Last 30 days' },
                  { key: 'thisMonth', label: 'This month' },
                ].map(opt => {
                  const isSelected = (!filters.datePreset && opt.key === '') || filters.datePreset === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => handleDatePreset(opt.key)}
                      className={`w-full flex items-center justify-between px-3 py-2 text-xs rounded-lg transition-colors cursor-pointer text-left ${
                        isSelected ? 'font-semibold bg-accent-wash text-accent' : 'text-ink-2 hover:bg-surface-2 hover:text-ink'
                      }`}
                    >
                      <span>{opt.label}</span>
                      {isSelected && <Check size={14} className="text-accent shrink-0" />}
                    </button>
                  );
                })}
              </div>

              <div className="border-t border-line p-2.5 mt-1.5 bg-surface-2/40 rounded-lg">
                <p className="text-[11px] font-bold text-ink uppercase tracking-wider mb-2">Custom range</p>
                <div className="space-y-1.5">
                  <div>
                    <label className="text-[10px] uppercase font-bold text-muted block mb-0.5">From</label>
                    <input
                      type="date"
                      value={customFrom}
                      onChange={e => setCustomFrom(e.target.value)}
                      className="form-input text-xs w-full py-1 px-2 h-8 bg-paper"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase font-bold text-muted block mb-0.5">To</label>
                    <input
                      type="date"
                      value={customTo}
                      onChange={e => setCustomTo(e.target.value)}
                      className="form-input text-xs w-full py-1 px-2 h-8 bg-paper"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyCustomDate}
                    disabled={!customFrom && !customTo}
                    className="btn btn-primary w-full py-1 text-xs mt-1 disabled:opacity-40"
                  >
                    Apply Range
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ── 2. Payment Filter ── */}
        <div className="relative">
          <button
            type="button"
            onClick={() => togglePopover('payment')}
            className={getChipBtnClass(Boolean(filters.payment))}
            aria-expanded={activePopover === 'payment'}
          >
            <CreditCard size={14} className={filters.payment ? 'text-accent' : 'text-muted'} />
            <span>
              {filters.payment === 'paid' ? 'Paid' :
               filters.payment === 'pending' ? 'Pending' :
               filters.payment === 'failed' ? 'Failed' :
               filters.payment === 'cod' ? 'COD' :
               filters.payment === 'online' ? 'Online' :
               filters.payment?.includes(',') ? `Payment (${filters.payment.split(',').length})` : 'Payment'}
            </span>
            <ChevronDown size={13} className={`transition-transform duration-150 ${activePopover === 'payment' ? 'rotate-180' : ''}`} />
          </button>

          {activePopover === 'payment' && (
            <div className="absolute left-0 top-full mt-2 w-56 bg-paper rounded-xl border border-line shadow-elevated z-50 p-1.5 overflow-hidden animate-scale-in">
              <div className="space-y-0.5">
                {[
                  { key: 'all', label: 'All Payments' },
                  { key: 'paid', label: 'Paid' },
                  { key: 'pending', label: 'Pending Payment' },
                  { key: 'failed', label: 'Failed' },
                  { key: 'cod', label: 'Cash on Delivery (COD)' },
                  { key: 'online', label: 'Online Payment' },
                ].map(opt => {
                  const isSelected = (!filters.payment && opt.key === 'all') || filters.payment === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => handlePaymentSelect(opt.key)}
                      className={`w-full flex items-center justify-between px-3 py-2 text-xs rounded-lg transition-colors cursor-pointer text-left ${
                        isSelected ? 'font-semibold bg-accent-wash text-accent' : 'text-ink-2 hover:bg-surface-2 hover:text-ink'
                      }`}
                    >
                      <span>{opt.label}</span>
                      {isSelected && <Check size={14} className="text-accent shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* ── 3. Delivery Partner Filter ── */}
        <div className="relative">
          <button
            type="button"
            onClick={() => togglePopover('partner')}
            className={getChipBtnClass(Boolean(filters.deliveryPartner))}
            aria-expanded={activePopover === 'partner'}
          >
            <Truck size={14} className={filters.deliveryPartner ? 'text-accent' : 'text-muted'} />
            <span className="truncate max-w-[140px]">
              {filters.deliveryPartner === 'unassigned' ? 'Unassigned' :
               filters.deliveryPartner ? filters.deliveryPartner : 'Delivery Partner'}
            </span>
            <ChevronDown size={13} className={`transition-transform duration-150 ${activePopover === 'partner' ? 'rotate-180' : ''}`} />
          </button>

          {activePopover === 'partner' && (
            <div className="absolute left-0 top-full mt-2 w-72 bg-paper rounded-xl border border-line shadow-elevated z-50 overflow-hidden animate-scale-in">
              <div className="p-2 border-b border-line bg-surface-2/40">
                <div className="relative">
                  <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
                  <input
                    type="text"
                    placeholder="Search partner by name/mobile..."
                    value={partnerSearch}
                    onChange={e => setPartnerSearch(e.target.value)}
                    className="form-input text-xs w-full pl-8 pr-2 py-1 h-8 bg-paper"
                    autoFocus
                  />
                </div>
              </div>

              <div className="p-1.5 max-h-60 overflow-y-auto space-y-0.5 custom-scrollbar">
                <button
                  type="button"
                  onClick={() => handlePartnerSelect('all')}
                  className={`w-full flex items-center justify-between px-3 py-2 text-xs rounded-lg transition-colors cursor-pointer text-left ${
                    !filters.deliveryPartner ? 'font-semibold bg-accent-wash text-accent' : 'text-ink-2 hover:bg-surface-2 hover:text-ink'
                  }`}
                >
                  <span>All Partners</span>
                  {!filters.deliveryPartner && <Check size={14} className="text-accent" />}
                </button>

                <button
                  type="button"
                  onClick={() => handlePartnerSelect('unassigned')}
                  className={`w-full flex items-center justify-between px-3 py-2 text-xs rounded-lg transition-colors cursor-pointer text-left ${
                    filters.deliveryPartner === 'unassigned' ? 'font-semibold bg-accent-wash text-accent' : 'text-amber-700 hover:bg-surface-2'
                  }`}
                >
                  <span className="font-medium">Unassigned Orders</span>
                  {filters.deliveryPartner === 'unassigned' && <Check size={14} className="text-accent" />}
                </button>

                {filteredPartners.map(p => {
                  const isSelected = filters.deliveryPartner === p.name;
                  return (
                    <button
                      key={p.id || p._id}
                      type="button"
                      onClick={() => handlePartnerSelect(p.name)}
                      className={`w-full flex items-center justify-between px-3 py-2 text-xs rounded-lg transition-colors cursor-pointer text-left ${
                        isSelected ? 'font-semibold bg-accent-wash text-accent' : 'text-ink-2 hover:bg-surface-2 hover:text-ink'
                      }`}
                    >
                      <div className="text-left truncate">
                        <p className="font-medium text-xs text-ink truncate">{p.name}</p>
                        {p.mobile && <p className="text-[10px] text-muted">{p.mobile}</p>}
                      </div>
                      {isSelected && <Check size={14} className="text-accent shrink-0 ml-1" />}
                    </button>
                  );
                })}

                {filteredPartners.length === 0 && partnerSearch && (
                  <div className="p-3 text-center text-xs text-muted">
                    No matching partner found
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* ── 4. Order Value Filter ── */}
        <div className="relative">
          <button
            type="button"
            onClick={() => togglePopover('value')}
            className={getChipBtnClass(Boolean(filters.valuePreset || filters.minTotal || filters.maxTotal))}
            aria-expanded={activePopover === 'value'}
          >
            <IndianRupee size={14} className={(filters.valuePreset || filters.minTotal || filters.maxTotal) ? 'text-accent' : 'text-muted'} />
            <span>
              {filters.valuePreset === 'under500' ? 'Under ₹500' :
               filters.valuePreset === '500-1000' ? '₹500–₹1k' :
               filters.valuePreset === '1000-2500' ? '₹1k–₹2.5k' :
               filters.valuePreset === '2500plus' ? '₹2,500+' :
               (filters.minTotal || filters.maxTotal) ? `₹${filters.minTotal || 0} - ₹${filters.maxTotal || '∞'}` : 'Order Value'}
            </span>
            <ChevronDown size={13} className={`transition-transform duration-150 ${activePopover === 'value' ? 'rotate-180' : ''}`} />
          </button>

          {activePopover === 'value' && (
            <div className="absolute left-0 top-full mt-2 w-64 bg-paper rounded-xl border border-line shadow-elevated z-50 p-1.5 overflow-hidden animate-scale-in">
              <div className="space-y-0.5">
                {[
                  { key: 'any', label: 'Any value' },
                  { key: 'under500', label: 'Under ₹500' },
                  { key: '500-1000', label: '₹500 – ₹1,000' },
                  { key: '1000-2500', label: '₹1,000 – ₹2,500' },
                  { key: '2500plus', label: '₹2,500+' },
                ].map(opt => {
                  const isSelected = filters.valuePreset === opt.key || (!filters.valuePreset && !filters.minTotal && !filters.maxTotal && opt.key === 'any');
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => handleValuePreset(opt.key)}
                      className={`w-full flex items-center justify-between px-3 py-2 text-xs rounded-lg transition-colors cursor-pointer text-left ${
                        isSelected ? 'font-semibold bg-accent-wash text-accent' : 'text-ink-2 hover:bg-surface-2 hover:text-ink'
                      }`}
                    >
                      <span>{opt.label}</span>
                      {isSelected && <Check size={14} className="text-accent shrink-0" />}
                    </button>
                  );
                })}
              </div>

              <div className="border-t border-line p-2.5 mt-1.5 bg-surface-2/40 rounded-lg">
                <p className="text-[11px] font-bold text-ink uppercase tracking-wider mb-2">Custom range</p>
                <div className="grid grid-cols-2 gap-2 mb-2">
                  <div>
                    <label className="text-[10px] uppercase font-bold text-muted block mb-0.5">Min ₹</label>
                    <input
                      type="number"
                      placeholder="0"
                      value={minValue}
                      onChange={e => setMinValue(e.target.value)}
                      className="form-input text-xs w-full py-1 px-2 h-8 bg-paper"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase font-bold text-muted block mb-0.5">Max ₹</label>
                    <input
                      type="number"
                      placeholder="Max"
                      value={maxValue}
                      onChange={e => setMaxValue(e.target.value)}
                      className="form-input text-xs w-full py-1 px-2 h-8 bg-paper"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleApplyCustomValue}
                  disabled={!minValue && !maxValue}
                  className="btn btn-primary w-full py-1 text-xs disabled:opacity-40"
                >
                  Apply Range
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ── 5. + More Filters ── */}
        <div>
          <button
            type="button"
            onClick={openDrawer}
            className={`inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-xs font-medium transition-all duration-150 whitespace-nowrap cursor-pointer select-none border shadow-2xs ${
              activeCount > 0 
                ? 'border-accent bg-accent-wash text-accent font-semibold' 
                : 'bg-paper border-line text-ink-2 hover:border-ink hover:text-ink hover:bg-surface-2'
            }`}
          >
            <SlidersHorizontal size={14} className={activeCount > 0 ? 'text-accent' : 'text-muted'} />
            <span>More Filters</span>
            {activeCount > 0 && (
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-accent text-paper text-[10px] font-bold ml-0.5">
                {activeCount}
              </span>
            )}
          </button>
        </div>

        {/* Clear all link right next to More Filters (matching Photo 1) */}
        {activeCount > 0 && (
          <button
            type="button"
            onClick={onResetFilters}
            className="text-xs font-semibold text-accent hover:text-accent-hover hover:underline ml-2 cursor-pointer transition-colors"
          >
            Clear all
          </button>
        )}
      </div>

      {/* ── Active Filters Chips Row (matching Photo 1) ── */}
      {activeChips.length > 0 && (
        <div className="flex items-center flex-wrap gap-2 pt-1">
          <span className="text-xs font-semibold text-muted mr-1">Active filters:</span>
          {activeChips.map(chip => (
            <span
              key={chip.key}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-2 border border-line text-xs font-medium text-ink shadow-2xs hover:border-line-strong transition-colors"
            >
              <span>{chip.label}</span>
              <button
                type="button"
                onClick={chip.clear}
                className="w-4 h-4 rounded-full grid place-items-center text-muted hover:text-ink hover:bg-surface-3 transition-colors cursor-pointer"
                title={`Remove ${chip.label}`}
              >
                <X size={11} />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* ── Advanced Filter Drawer (SlidePanel) ── */}
      <SlidePanel
        open={isDrawerOpen}
        onClose={closeDrawer}
        title="Filter Orders"
        subtitle="Narrow down orders using multiple criteria"
        width="max-w-[440px]"
        footer={
          <div className="w-full flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={resetDrawer}
              className="btn btn-secondary text-xs h-9 px-3 flex items-center gap-1.5"
            >
              <RotateCcw size={13} />
              <span>Reset</span>
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={closeDrawer}
                className="btn btn-secondary text-xs h-9 px-4"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={applyDrawer}
                className="btn btn-primary text-xs h-9 px-5 font-semibold"
              >
                Apply Filters
              </button>
            </div>
          </div>
        }
      >
        <div className="space-y-5 text-ink pb-6">
          {/* 1. Date Range */}
          <div>
            <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-2">
              Date Range
            </label>
            <div className="grid grid-cols-3 gap-2 mb-2.5">
              {[
                { key: 'today', label: 'Today' },
                { key: 'yesterday', label: 'Yesterday' },
                { key: 'last7', label: 'Last 7 days' },
                { key: 'last30', label: 'Last 30 days' },
                { key: 'thisMonth', label: 'This month' },
                { key: '', label: 'All time' },
              ].map(preset => (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => {
                    if (!preset.key) {
                      setDrawerDraft(p => ({ ...p, datePreset: '', dateFrom: '', dateTo: '', customFrom: '', customTo: '' }));
                    } else {
                      const r = getDateRangeFromPreset(preset.key);
                      setDrawerDraft(p => ({
                        ...p,
                        datePreset: preset.key,
                        dateFrom: r ? r.dateFrom : '',
                        dateTo: r ? r.dateTo : '',
                        customFrom: '',
                        customTo: '',
                      }));
                    }
                  }}
                  className={`py-2 px-2 rounded-lg border text-xs font-medium text-center transition-all ${
                    drawerDraft.datePreset === preset.key || (!drawerDraft.datePreset && !drawerDraft.customFrom && !preset.key)
                      ? 'border-ink bg-ink text-paper shadow-sm'
                      : 'border-line text-muted hover:text-ink hover:bg-surface-2'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <div>
                <label className="text-[10px] uppercase font-bold text-muted block mb-1">From</label>
                <input
                  type="date"
                  value={drawerDraft.customFrom || ''}
                  onChange={e => setDrawerDraft(p => ({ ...p, customFrom: e.target.value, datePreset: 'custom' }))}
                  className="form-input text-xs w-full py-1.5 px-2.5 h-9 bg-paper"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase font-bold text-muted block mb-1">To</label>
                <input
                  type="date"
                  value={drawerDraft.customTo || ''}
                  onChange={e => setDrawerDraft(p => ({ ...p, customTo: e.target.value, datePreset: 'custom' }))}
                  className="form-input text-xs w-full py-1.5 px-2.5 h-9 bg-paper"
                />
              </div>
            </div>
          </div>

          {/* 2. Payment Status & Method */}
          <div>
            <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-2">
              Payment Status & Method
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'paid', label: 'Paid' },
                { id: 'pending', label: 'Pending Payment' },
                { id: 'failed', label: 'Failed' },
                { id: 'cod', label: 'Cash on Delivery' },
                { id: 'online', label: 'Online' },
              ].map(opt => {
                const currentList = drawerDraft.payment ? drawerDraft.payment.split(',').map(s => s.trim()) : [];
                const checked = currentList.includes(opt.id);

                return (
                  <label
                    key={opt.id}
                    className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-xs cursor-pointer transition-colors select-none ${
                      checked ? 'border-accent bg-accent-wash text-ink font-medium' : 'border-line hover:bg-surface-2 text-muted hover:text-ink'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={e => {
                        let next;
                        if (e.target.checked) {
                          next = [...currentList, opt.id];
                        } else {
                          next = currentList.filter(id => id !== opt.id);
                        }
                        setDrawerDraft(p => ({ ...p, payment: next.join(',') }));
                      }}
                      className="rounded border-line text-accent focus:ring-accent w-4 h-4 cursor-pointer"
                    />
                    <span>{opt.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* 3. Delivery Partner */}
          <div>
            <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-2">
              Assigned Delivery Partner
            </label>
            <select
              value={drawerDraft.deliveryPartner || ''}
              onChange={e => setDrawerDraft(p => ({ ...p, deliveryPartner: e.target.value }))}
              className="form-input text-sm w-full py-2 bg-paper"
            >
              <option value="">All Partners</option>
              <option value="unassigned">Unassigned Orders Only</option>
              {deliveryPartners.map(p => (
                <option key={p.id || p._id} value={p.name}>
                  {p.name} {p.mobile ? `(${p.mobile})` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* 4. Customer Search */}
          <div>
            <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-2">
              Customer Search
            </label>
            <input
              type="text"
              placeholder="Search by customer name, email, or mobile..."
              value={drawerDraft.customer || ''}
              onChange={e => setDrawerDraft(p => ({ ...p, customer: e.target.value }))}
              className="form-input text-sm w-full py-2 bg-paper"
            />
          </div>

          {/* 5. Order Value */}
          <div>
            <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-2">
              Order Value (₹)
            </label>
            <div className="grid grid-cols-2 gap-2 mb-2">
              <div>
                <label className="text-[10px] uppercase font-bold text-muted block mb-1">Min Value</label>
                <input
                  type="number"
                  placeholder="₹ Min"
                  value={drawerDraft.minTotal || ''}
                  onChange={e => setDrawerDraft(p => ({ ...p, minTotal: e.target.value, valuePreset: 'custom' }))}
                  className="form-input text-sm w-full py-2 bg-paper"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase font-bold text-muted block mb-1">Max Value</label>
                <input
                  type="number"
                  placeholder="₹ Max"
                  value={drawerDraft.maxTotal || ''}
                  onChange={e => setDrawerDraft(p => ({ ...p, maxTotal: e.target.value, valuePreset: 'custom' }))}
                  className="form-input text-sm w-full py-2 bg-paper"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: '< ₹500', min: '', max: '500', key: 'under500' },
                { label: '₹500 - ₹1,000', min: '500', max: '1000', key: '500-1000' },
                { label: '₹1,000 - ₹2,500', min: '1000', max: '2500', key: '1000-2500' },
                { label: '₹2,500+', min: '2500', max: '', key: '2500plus' },
              ].map(chip => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => setDrawerDraft(p => ({ ...p, minTotal: chip.min, maxTotal: chip.max, valuePreset: chip.key }))}
                  className="px-2.5 py-1 text-xs rounded-md bg-surface-2 hover:bg-surface-3 text-muted hover:text-ink transition-colors border border-line cursor-pointer"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>

          {/* 6. Items Count */}
          <div>
            <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-2">
              Items in Order
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[
                { value: '', label: 'Any' },
                { value: '1', label: '1 item' },
                { value: '2-5', label: '2–5' },
                { value: '5+', label: '5+ items' },
              ].map(opt => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setDrawerDraft(p => ({ ...p, itemCount: opt.value }))}
                  className={`py-2 px-2 rounded-lg border text-xs font-medium text-center transition-all cursor-pointer ${
                    drawerDraft.itemCount === opt.value
                      ? 'border-ink bg-ink text-paper shadow-sm'
                      : 'border-line text-muted hover:text-ink hover:bg-surface-2'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* 7. Coupon / Offer */}
          <div>
            <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-2">
              Coupon / Offer Applied
            </label>
            <select
              value={drawerDraft.coupon || ''}
              onChange={e => setDrawerDraft(p => ({ ...p, coupon: e.target.value }))}
              className="form-input text-sm w-full py-2 bg-paper"
            >
              <option value="">All (with or without coupon)</option>
              <option value="any">Any Coupon Applied</option>
              {availableCoupons.map(c => (
                <option key={c.id || c._id} value={c.code}>
                  {c.code} {c.title ? `— ${c.title}` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* 8. Delivery Slot */}
          <div>
            <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-2">
              Delivery Slot
            </label>
            <select
              value={drawerDraft.deliverySlot || ''}
              onChange={e => setDrawerDraft(p => ({ ...p, deliverySlot: e.target.value }))}
              className="form-input text-sm w-full py-2 bg-paper"
            >
              <option value="">All Slots</option>
              {deliverySlots.map(s => (
                <option key={s.id || s._id} value={s.label}>
                  {s.label} ({s.startTime} - {s.endTime})
                </option>
              ))}
            </select>
          </div>
        </div>
      </SlidePanel>
    </div>
  );
}

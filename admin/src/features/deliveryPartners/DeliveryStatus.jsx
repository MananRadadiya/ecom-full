import { useState, useEffect, useMemo } from 'react';
import {
  Save, Truck, Clock, CreditCard, RotateCcw, Plus, Trash2,
  CheckCircle2, MapPin, Zap, IndianRupee, Package,
  Timer, Shield, AlertTriangle,
} from 'lucide-react';
import apiClient from '../../lib/apiClient';
import toast from 'react-hot-toast';

const inr = (n) => `₹${(n ?? 0).toLocaleString('en-IN')}`;

export default function DeliveryStatus() {
  const [settings, setSettings] = useState({
    deliveryCharge: 0,
    deliveryRadius: 0,
    minOrderAmount: 0,
    freeDeliveryThreshold: 0,
    estimatedDeliveryTime: '',
    timeSlots: [],
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [partners, setPartners] = useState([]);

  const fetchSettings = async () => {
    try {
      const res = await apiClient.get('/settings');
      setSettings({
        deliveryCharge: res.data.deliveryCharge || 0,
        deliveryRadius: 0,
        minOrderAmount: res.data.minOrderAmount || 0,
        freeDeliveryThreshold: res.data.freeDeliveryThreshold || 0,
        estimatedDeliveryTime: res.data.estimatedDeliveryTime || '',
        timeSlots: res.data.deliverySlots || [],
      });
      setIsDirty(false);
    } catch (err) {
      toast.error('Failed to load delivery settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { 
    fetchSettings();
    apiClient.get('/users/delivery-partners', { limit: 100 })
      .then(res => setPartners(res.data || []))
      .catch(() => {});
  }, []);

  const handleChange = (field, value) => {
    setSettings((prev) => ({ ...prev, [field]: value }));
    setIsDirty(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await apiClient.put('/settings', {
        deliveryCharge: settings.deliveryCharge,
        freeDeliveryThreshold: settings.freeDeliveryThreshold,
        minOrderAmount: settings.minOrderAmount,
        estimatedDeliveryTime: settings.estimatedDeliveryTime,
      });
      toast.success('Delivery settings updated successfully');
      setIsDirty(false);
    } catch (err) {
      toast.error(err.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  /* Live stats from partners data */
  const liveStats = useMemo(() => {
    const active = partners.filter(p => p.status === 'active');
    const onDelivery = partners.filter(p => p.currentOrder);
    const totalToday = partners.reduce((s, p) => s + (p.totalDeliveries || 0), 0);
    const ratedPartners = active.filter(p => p.rating);
    const avgRating = ratedPartners.length
      ? (ratedPartners.reduce((s, p) => s + (p.rating || 0), 0) / ratedPartners.length).toFixed(1)
      : '—';
    return {
      activeDrivers: active.length,
      onDelivery: onDelivery.length,
      availableNow: active.length - onDelivery.length,
      todayDeliveries: totalToday,
      avgRating,
    };
  }, [partners]);

  if (loading) {
    return (
      <div className="flex flex-col gap-4 animate-pulse">
        <div className="h-8 w-56 rounded-lg" style={{ background: 'var(--line)' }} />
        <div className="h-4 w-80 rounded" style={{ background: 'var(--line)' }} />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mt-4">
          {[...Array(5)].map((_, i) => <div key={i} className="h-20 rounded-xl" style={{ background: 'var(--line)' }} />)}
        </div>
        <div className="h-64 rounded-xl mt-4" style={{ background: 'var(--line)' }} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shrink-0">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight" style={{ color: 'var(--ink)' }}>Delivery Status</h1>
          <p className="text-[13px] mt-0.5" style={{ color: 'var(--muted)' }}>
            Live overview & delivery configuration
          </p>
        </div>
        <div className="flex items-center gap-3">
          {isDirty && (
            <button onClick={fetchSettings} className="btn btn-secondary gap-2 text-[13px] !h-9" disabled={saving}>
              <RotateCcw size={14} /> Discard
            </button>
          )}
          <button
            onClick={handleSave}
            disabled={!isDirty || saving}
            className={`btn gap-2 text-[13px] !h-9 transition-all duration-300 ${
              isDirty ? 'btn-primary shadow-lg shadow-accent/20' : ''
            }`}
            style={!isDirty ? { background: 'var(--surface-2)', color: 'var(--muted)', cursor: 'not-allowed', border: '1px solid var(--line)' } : {}}
          >
            {saving ? <span className="spinner" /> : <Save size={14} />}
            {saving ? 'Saving...' : 'Save Configuration'}
          </button>
        </div>
      </div>

      {/* Live Status Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 shrink-0">
        {[
          { label: 'Active Drivers', value: liveStats.activeDrivers, icon: Truck, accent: 'bg-emerald-50 text-emerald-600' },
          { label: 'On Delivery', value: liveStats.onDelivery, icon: Zap, accent: 'bg-violet-50 text-violet-600' },
          { label: 'Available', value: liveStats.availableNow, icon: CheckCircle2, accent: 'bg-blue-50 text-blue-600' },
          { label: 'Today\'s Runs', value: liveStats.todayDeliveries, icon: Package, accent: 'bg-amber-50 text-amber-600' },
          { label: 'Avg. Rating', value: `${liveStats.avgRating} ★`, icon: Shield, accent: 'bg-rose-50 text-rose-500' },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="card !p-3 flex items-center gap-3 text-left">
              <span className={`w-8 h-8 rounded-lg grid place-items-center shrink-0 ${s.accent}`}><Icon size={15} /></span>
              <div>
                <div className="text-[10px] uppercase tracking-[0.1em] font-semibold" style={{ color: 'var(--muted)' }}>{s.label}</div>
                <div className="text-base font-semibold tnum" style={{ color: 'var(--ink)' }}>{s.value}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Two Column Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
        {/* Left Column - Core Settings */}
        <div className="md:col-span-2 space-y-5">

          {/* Charges & Thresholds */}
          <div className="card !p-0 overflow-hidden shadow-sm">
            <div className="px-5 py-3.5 flex items-center gap-3" style={{ borderBottom: '1px solid var(--line)' }}>
              <span className="w-8 h-8 rounded-lg grid place-items-center shrink-0 bg-amber-50 text-amber-600"><CreditCard size={15} /></span>
              <div>
                <h3 className="text-[14px] font-semibold" style={{ color: 'var(--ink)' }}>Pricing & Thresholds</h3>
                <p className="text-[11px]" style={{ color: 'var(--muted)' }}>Manage delivery fees and minimums</p>
              </div>
            </div>
            <div className="p-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {/* Delivery Charge */}
                <div>
                  <label className="text-[12px] font-semibold mb-1.5 block" style={{ color: 'var(--ink)' }}>
                    Base Delivery Charge
                  </label>
                  <div className="relative group">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[13px] font-medium" style={{ color: 'var(--muted)' }}>₹</span>
                    <input
                      type="number"
                      className="form-input w-full pl-7"
                      placeholder="0"
                      value={settings.deliveryCharge === 0 ? '' : settings.deliveryCharge}
                      onChange={(e) => handleChange('deliveryCharge', e.target.value === '' ? 0 : Number(e.target.value))}
                    />
                  </div>
                  <p className="text-[10px] mt-1" style={{ color: 'var(--muted)' }}>Flat fee for standard orders</p>
                </div>

                {/* Free Delivery Limit */}
                <div>
                  <label className="text-[12px] font-semibold mb-1.5 block" style={{ color: 'var(--ink)' }}>
                    Free Delivery Above
                  </label>
                  <div className="relative group">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[13px] font-medium" style={{ color: 'var(--muted)' }}>₹</span>
                    <input
                      type="number"
                      className="form-input w-full pl-7"
                      placeholder="0"
                      value={settings.freeDeliveryThreshold === 0 ? '' : settings.freeDeliveryThreshold}
                      onChange={(e) => handleChange('freeDeliveryThreshold', e.target.value === '' ? 0 : Number(e.target.value))}
                    />
                  </div>
                  <p className="text-[10px] mt-1" style={{ color: 'var(--muted)' }}>Free delivery threshold</p>
                </div>

                {/* Minimum Order Amount */}
                <div>
                  <label className="text-[12px] font-semibold mb-1.5 block" style={{ color: 'var(--ink)' }}>
                    Minimum Order
                  </label>
                  <div className="relative group">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[13px] font-medium" style={{ color: 'var(--muted)' }}>₹</span>
                    <input
                      type="number"
                      className="form-input w-full pl-7"
                      placeholder="0"
                      value={settings.minOrderAmount === 0 ? '' : settings.minOrderAmount}
                      onChange={(e) => handleChange('minOrderAmount', e.target.value === '' ? 0 : Number(e.target.value))}
                    />
                  </div>
                  <p className="text-[10px] mt-1" style={{ color: 'var(--muted)' }}>Below this, checkout is blocked</p>
                </div>
              </div>

              {/* Visual summary */}
              <div className="mt-5 rounded-xl p-4 flex items-start gap-3" style={{ background: 'var(--surface-2)', border: '1px solid var(--line)' }}>
                <AlertTriangle size={14} className="text-amber-500 shrink-0 mt-0.5" />
                <p className="text-[11px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                  Orders below <strong>{inr(settings.minOrderAmount)}</strong> are blocked at checkout. 
                  Orders above <strong>{inr(settings.freeDeliveryThreshold)}</strong> get free delivery. 
                  Otherwise, a flat <strong>{inr(settings.deliveryCharge)}</strong> fee is applied.
                </p>
              </div>
            </div>
          </div>

          {/* Time Slots */}
          <div className="card !p-0 overflow-hidden shadow-sm">
            <div className="px-5 py-3.5 flex items-center justify-between" style={{ borderBottom: '1px solid var(--line)' }}>
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-lg grid place-items-center shrink-0 bg-blue-50 text-blue-600"><Clock size={15} /></span>
                <div>
                  <h3 className="text-[14px] font-semibold" style={{ color: 'var(--ink)' }}>Delivery Time Slots</h3>
                  <p className="text-[11px]" style={{ color: 'var(--muted)' }}>Manage time slots in System Settings</p>
                </div>
              </div>
            </div>
            <div className="p-5">
              {settings.timeSlots.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-center gap-1.5 rounded-xl" style={{ border: '2px dashed var(--line)' }}>
                  <Clock size={28} style={{ color: 'var(--line-strong)' }} />
                  <div className="text-sm font-medium" style={{ color: 'var(--ink)' }}>No time slots configured</div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {settings.timeSlots.map((slot) => (
                    <div key={slot.id || slot._id}
                      className="flex items-center gap-4 rounded-xl px-4 py-3"
                      style={{
                        background: slot.isActive ? 'var(--paper)' : 'var(--surface-2)',
                        border: `1px solid ${slot.isActive ? 'var(--line)' : 'transparent'}`,
                        opacity: slot.isActive ? 1 : 0.7,
                      }}>
                      <div className="w-8 h-8 rounded-lg grid place-items-center shrink-0"
                        style={{ background: slot.isActive ? 'var(--accent-wash)' : 'var(--surface-3)' }}>
                        <Timer size={14} style={{ color: slot.isActive ? 'var(--accent)' : 'var(--muted)' }} />
                      </div>
                      <div className="flex-1">
                        <div className="text-[13px] font-semibold" style={{ color: 'var(--ink)' }}>{slot.label}</div>
                        <div className="text-xs text-muted">{slot.startTime} – {slot.endTime}</div>
                      </div>
                      <div className="text-[11px] px-2 py-0.5 rounded-full" style={{ background: slot.isActive ? '#E9F8F1' : 'var(--line)', color: slot.isActive ? '#22A06B' : 'var(--ink-2)' }}>
                        {slot.isActive ? 'Active' : 'Inactive'}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-5">

          {/* Service Area */}
          <div className="card !p-0 overflow-hidden shadow-sm">
            <div className="px-5 py-3.5 flex items-center gap-3" style={{ borderBottom: '1px solid var(--line)' }}>
              <span className="w-8 h-8 rounded-lg grid place-items-center shrink-0 bg-indigo-50 text-indigo-600"><MapPin size={15} /></span>
              <div>
                <h3 className="text-[14px] font-semibold" style={{ color: 'var(--ink)' }}>Service Area</h3>
                <p className="text-[11px]" style={{ color: 'var(--muted)' }}>Delivery coverage zone</p>
              </div>
            </div>
            <div className="p-5">
              <div className="flex justify-between items-center mb-3">
                <label className="text-[12px] font-semibold" style={{ color: 'var(--ink)' }}>
                  Delivery Radius
                </label>
                <span className="text-[12px] font-bold px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-600 tnum">{settings.deliveryRadius} km</span>
              </div>
              <input
                type="range"
                min="1"
                max="50"
                step="1"
                value={settings.deliveryRadius}
                onChange={(e) => handleChange('deliveryRadius', Number(e.target.value))}
                className="w-full h-2 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                style={{ background: 'var(--surface-3)' }}
              />
              <div className="flex justify-between text-[10px] font-medium mt-1.5" style={{ color: 'var(--muted)' }}>
                <span>1 km</span>
                <span>50 km</span>
              </div>

              <div className="mt-4 rounded-xl p-3 flex gap-2.5 bg-indigo-50/70" style={{ border: '1px solid rgba(99,102,241,0.15)' }}>
                <CheckCircle2 size={14} className="text-indigo-500 shrink-0 mt-0.5" />
                <p className="text-[11px] text-indigo-900 leading-relaxed">Customers outside this radius will be notified that delivery is unavailable during checkout.</p>
              </div>
            </div>
          </div>

          {/* Delivery SLA */}
          <div className="card !p-0 overflow-hidden shadow-sm">
            <div className="px-5 py-3.5 flex items-center gap-3" style={{ borderBottom: '1px solid var(--line)' }}>
              <span className="w-8 h-8 rounded-lg grid place-items-center shrink-0 bg-emerald-50 text-emerald-600"><Truck size={15} /></span>
              <div>
                <h3 className="text-[14px] font-semibold" style={{ color: 'var(--ink)' }}>Delivery SLA</h3>
                <p className="text-[11px]" style={{ color: 'var(--muted)' }}>Customer expectations</p>
              </div>
            </div>
            <div className="p-5">
              <label className="text-[12px] font-semibold mb-1.5 block" style={{ color: 'var(--ink)' }}>
                Estimated Delivery Time
              </label>
              <input
                type="text"
                className="form-input w-full"
                value={settings.estimatedDeliveryTime}
                onChange={(e) => handleChange('estimatedDeliveryTime', e.target.value)}
                placeholder="e.g., 45-60 mins"
              />
              <p className="text-[10px] mt-1.5" style={{ color: 'var(--muted)' }}>Shown on product and checkout pages when time slots aren't selected.</p>
            </div>
          </div>

          {/* Quick Summary Card */}
          <div className="card !p-0 overflow-hidden shadow-sm">
            <div className="px-5 py-3.5 flex items-center gap-3" style={{ borderBottom: '1px solid var(--line)' }}>
              <span className="w-8 h-8 rounded-lg grid place-items-center shrink-0 bg-rose-50 text-rose-500"><Zap size={15} /></span>
              <div>
                <h3 className="text-[14px] font-semibold" style={{ color: 'var(--ink)' }}>Current Config</h3>
                <p className="text-[11px]" style={{ color: 'var(--muted)' }}>At a glance</p>
              </div>
            </div>
            <div className="p-5 space-y-0">
              {[
                ['Delivery Fee', inr(settings.deliveryCharge)],
                ['Free Above', inr(settings.freeDeliveryThreshold)],
                ['Min. Order', inr(settings.minOrderAmount)],
                ['Radius', `${settings.deliveryRadius} km`],
                ['ETA', settings.estimatedDeliveryTime || '—'],
                ['Active Slots', `${settings.timeSlots.filter(s => s.isActive).length} of ${settings.timeSlots.length}`],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between py-2" style={{ borderBottom: '1px solid var(--line)' }}>
                  <span className="text-[12px]" style={{ color: 'var(--muted)' }}>{label}</span>
                  <span className="text-[12px] font-semibold tnum" style={{ color: 'var(--ink)' }}>{value}</span>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

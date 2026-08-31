import { useState, useEffect } from 'react';
import { useConfirm } from '../../context/ConfirmContext';
import apiClient from '../../lib/apiClient';
import {
  Settings as SettingsIcon, Store, Truck, Receipt, Globe, Plus,
  Pencil, Trash2, Clock, Check, X, Save, AlertTriangle, Target,
} from 'lucide-react';
import toast from 'react-hot-toast';

const TABS = [
  { key: 'general', label: 'General', icon: Store },
  { key: 'delivery', label: 'Delivery', icon: Truck },
  { key: 'invoice', label: 'Invoice', icon: Receipt },
  { key: 'social', label: 'Social', icon: Globe },
];

const SOCIAL_COLORS = {
  facebook: { bg: 'bg-blue-50', text: 'text-blue-600', placeholder: 'https://facebook.com/...' },
  instagram: { bg: 'bg-pink-50', text: 'text-pink-600', placeholder: 'https://instagram.com/...' },
  twitter: { bg: 'bg-sky-50', text: 'text-sky-600', placeholder: 'https://twitter.com/...' },
  youtube: { bg: 'bg-red-50', text: 'text-red-600', placeholder: 'https://youtube.com/...' },
};

export default function Settings() {
  const confirm = useConfirm();
  const [tab, setTab] = useState('general');
  const [s, setS] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [slotModal, setSlotModal] = useState(null);

  const load = async () => {
    setLoading(true); setError('');
    try {
      const res = await apiClient.get('/settings');
      setS(res.data || {});
    } catch (err) {
      setError(err.message || 'Failed to load settings');
      toast.error(err.message);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const save = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const body = {
      site: {
        storeName: fd.get('storeName'),
        logo: fd.get('logo'),
        currency: fd.get('currency'),
        timezone: fd.get('timezone'),
      },
      deliveryCharge: Number(fd.get('deliveryCharge')) || 0,
      freeDeliveryThreshold: Number(fd.get('freeDeliveryThreshold')) || 0,
      minOrderAmount: Number(fd.get('minOrderAmount')) || 0,
      monthlyRevenueGoal: Number(fd.get('monthlyRevenueGoal')) || 100000,
      aovTarget: Number(fd.get('aovTarget')) || 1500,
      estimatedDeliveryTime: fd.get('estimatedDeliveryTime'),
      invoice: {
        gstNumber: fd.get('gstNumber'),
        invoicePrefix: fd.get('invoicePrefix'),
        invoiceFooter: fd.get('invoiceFooter'),
      },
      contact: {
        email: fd.get('contactEmail'),
        phone: fd.get('contactPhone'),
        address: fd.get('contactAddress'),
      },
      social: {
        facebook: fd.get('facebook'),
        instagram: fd.get('instagram'),
        twitter: fd.get('twitter'),
        youtube: fd.get('youtube'),
      },
    };
    setSaving(true);
    try {
      const res = await apiClient.put('/settings', body);
      setS(res.data);
      setSaved(true);
      toast.success('Settings saved');
      setTimeout(() => setSaved(false), 2000);
    } catch (err) { toast.error(err.message || 'Save failed'); }
    finally { setSaving(false); }
  };

  const saveSlot = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const body = {
      label: fd.get('label'), startTime: fd.get('startTime'), endTime: fd.get('endTime'),
      sortOrder: Number(fd.get('sortOrder')) || 0, isActive: fd.get('isActive') === 'on',
    };
    try {
      const res = slotModal.mode === 'edit'
        ? await apiClient.put(`/settings/slots/${(slotModal.data.id || slotModal.data._id)}`, body)
        : await apiClient.post('/settings/slots', body);
      setS(res.data); setSlotModal(null); toast.success('Slot saved');
    } catch (err) { toast.error(err.message); }
  };

  const deleteSlot = async (id) => {
    if (!(await confirm({ title: 'Delete Slot', message: 'Are you sure you want to delete this delivery slot?' }))) return;
    try { const res = await apiClient.delete(`/settings/slots/${id}`); setS(res.data); toast.success('Slot deleted'); }
    catch (err) { toast.error(err.message); }
  };

  if (loading) return (
    <div className="space-y-6 animate-pulse">
      <div className="h-8 w-48 bg-line rounded-md" />
      <div className="flex gap-2">{[...Array(4)].map((_, i) => <div key={i} className="h-10 w-24 bg-surface-2 rounded-lg" />)}</div>
      <div className="card h-80" />
    </div>
  );

  if (error) return (
    <div className="flex flex-col items-center justify-center py-20 gap-4">
      <div className="w-14 h-14 rounded-full bg-red-50 grid place-items-center">
        <AlertTriangle size={24} className="text-red-500" />
      </div>
      <p className="text-ink font-medium">{error}</p>
      <button onClick={load} className="btn btn-secondary btn-sm">Retry</button>
    </div>
  );

  const site = s.site || {}, invoice = s.invoice || {}, contact = s.contact || {}, social = s.social || {};
  const slots = s.deliverySlots || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-ink tracking-tight flex items-center gap-2">
          <SettingsIcon size={24} className="text-muted" /> Settings
        </h1>
        <p className="text-sm text-muted mt-0.5">Store identity, delivery, invoice and social configuration.</p>
      </div>

      {/* Tab bar */}
      <div className="flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-paper border border-line">
        {TABS.map((t) => {
          const TIcon = t.icon;
          return (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${
                tab === t.key
                  ? 'bg-ink text-paper shadow-sm'
                  : 'text-muted hover:text-ink hover:bg-surface-2'
              }`}>
              <TIcon size={14} />
              {t.label}
            </button>
          );
        })}
      </div>

      <form onSubmit={save} className="space-y-6">
        {/* ══ General ══ */}
        <div className={tab === 'general' ? 'space-y-6 block' : 'hidden'}>
            <div className="card space-y-5">
              <div className="flex items-center gap-3 mb-1">
                <div className="w-9 h-9 rounded-lg bg-surface-2 grid place-items-center">
                  <Store size={16} className="text-muted" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-ink">Store Identity</h2>
                  <p className="text-xs text-muted">Brand name, logo and locale settings</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="form-label mb-1 block">Store Name</label>
                  <input name="storeName" defaultValue={site.storeName || ''} className="form-input" />
                </div>
                <div>
                  <label className="form-label mb-1 block">Logo URL</label>
                  <input name="logo" defaultValue={site.logo || ''} className="form-input" placeholder="/logo.png" />
                </div>
                <div>
                  <label className="form-label mb-1 block">Currency</label>
                  <input name="currency" defaultValue={site.currency || 'INR'} className="form-input" />
                </div>
                <div>
                  <label className="form-label mb-1 block">Timezone</label>
                  <input name="timezone" defaultValue={site.timezone || 'Asia/Kolkata'} className="form-input" />
                </div>
              </div>
            </div>

            <div className="card space-y-5">
              <div className="flex items-center gap-3 mb-1">
                <div className="w-9 h-9 rounded-lg bg-surface-2 grid place-items-center">
                  <Target size={16} className="text-muted" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-ink">Business Goals (KPI)</h2>
                  <p className="text-xs text-muted">Targets for dashboard metrics</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="form-label mb-1 block">Monthly Revenue Goal (₹)</label>
                  <input type="number" name="monthlyRevenueGoal" max="1000000000" defaultValue={s.monthlyRevenueGoal || 100000} className="form-input" />
                </div>
                <div>
                  <label className="form-label mb-1 block">Target AOV (₹)</label>
                  <input type="number" name="aovTarget" max="1000000000" defaultValue={s.aovTarget || 1500} className="form-input" />
                </div>
              </div>
            </div>

            <div className="card space-y-5">
              <div className="flex items-center gap-3 mb-1">
                <div className="w-9 h-9 rounded-lg bg-surface-2 grid place-items-center">
                  <Globe size={16} className="text-muted" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-ink">Contact Information</h2>
                  <p className="text-xs text-muted">Support email, phone and address</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="form-label mb-1 block">Email</label>
                  <input name="contactEmail" defaultValue={contact.email || ''} className="form-input" type="email" />
                </div>
                <div>
                  <label className="form-label mb-1 block">Phone</label>
                  <input name="contactPhone" defaultValue={contact.phone || ''} className="form-input" />
                </div>
                <div>
                  <label className="form-label mb-1 block">Address</label>
                  <input name="contactAddress" defaultValue={contact.address || ''} className="form-input" />
                </div>
              </div>
            </div>
        </div>

        {/* ══ Delivery ══ */}
        <div className={tab === 'delivery' ? 'space-y-6 block' : 'hidden'}>
            <div className="card space-y-5">
              <div className="flex items-center gap-3 mb-1">
                <div className="w-9 h-9 rounded-lg bg-surface-2 grid place-items-center">
                  <Truck size={16} className="text-muted" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-ink">Delivery Configuration</h2>
                  <p className="text-xs text-muted">Charges, thresholds and estimated times</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="form-label mb-1 block">Delivery Charge (₹)</label>
                  <input name="deliveryCharge" type="number" defaultValue={s.deliveryCharge === 0 ? '' : (s.deliveryCharge ?? '')} placeholder="0" className="form-input" />
                </div>
                <div>
                  <label className="form-label mb-1 block">Free Above (₹)</label>
                  <input name="freeDeliveryThreshold" type="number" defaultValue={s.freeDeliveryThreshold === 0 ? '' : (s.freeDeliveryThreshold ?? '')} placeholder="0" className="form-input" />
                </div>
                <div>
                  <label className="form-label mb-1 block">Min Order (₹)</label>
                  <input name="minOrderAmount" type="number" defaultValue={s.minOrderAmount === 0 ? '' : (s.minOrderAmount ?? '')} placeholder="0" className="form-input" />
                </div>
                <div>
                  <label className="form-label mb-1 block">Est. Time</label>
                  <input name="estimatedDeliveryTime" defaultValue={s.estimatedDeliveryTime ?? ''} className="form-input" placeholder="45-60 mins" />
                </div>
              </div>
            </div>

            {/* Delivery Slots */}
            <div className="card space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-surface-2 grid place-items-center">
                    <Clock size={16} className="text-muted" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-ink">Delivery Time Slots</h2>
                    <p className="text-xs text-muted">{slots.length} slot{slots.length !== 1 ? 's' : ''} configured</p>
                  </div>
                </div>
                <button type="button" onClick={() => setSlotModal({ mode: 'create', data: {} })} className="btn btn-primary btn-sm gap-1.5">
                  <Plus size={14} /> Add Slot
                </button>
              </div>

              {slots.length === 0 ? (
                <p className="text-muted text-sm py-4 text-center">No delivery slots configured yet.</p>
              ) : (
                <div className="space-y-2">
                  {slots.slice().sort((a, b) => a.sortOrder - b.sortOrder).map((slot) => (
                    <div key={(slot.id || slot._id)} className="flex items-center justify-between p-3 rounded-xl bg-surface-2 border border-line hover:border-line-strong transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-paper grid place-items-center">
                          <Clock size={14} className="text-muted" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-ink">{slot.label}</p>
                          <p className="text-xs text-muted">{slot.startTime} – {slot.endTime}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`badge ${slot.isActive ? 'badge-success' : 'badge-error'} !text-xs`}>
                          {slot.isActive ? 'Active' : 'Inactive'}
                        </span>
                        <button type="button" onClick={() => setSlotModal({ mode: 'edit', data: slot })}
                          className="btn btn-icon btn-secondary !h-7 !w-7"><Pencil size={12} /></button>
                        <button type="button" onClick={() => deleteSlot((slot.id || slot._id))}
                          className="btn btn-icon btn-secondary !h-7 !w-7 text-red-400"><Trash2 size={12} /></button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
        </div>

        {/* ══ Invoice ══ */}
        <div className={tab === 'invoice' ? 'space-y-6 block' : 'hidden'}>
          <div className="card space-y-5">
            <div className="flex items-center gap-3 mb-1">
              <div className="w-9 h-9 rounded-lg bg-surface-2 grid place-items-center">
                <Receipt size={16} className="text-muted" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-ink">Invoice Settings</h2>
                <p className="text-xs text-muted">GST, prefix and footer configuration</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="form-label mb-1 block">GST Number</label>
                <input name="gstNumber" defaultValue={invoice.gstNumber || ''} className="form-input" placeholder="e.g. 27AABCU9603R1ZM" />
              </div>
              <div>
                <label className="form-label mb-1 block">Invoice Prefix</label>
                <input name="invoicePrefix" defaultValue={invoice.invoicePrefix || 'INV'} className="form-input" />
              </div>
            </div>
            <div>
              <label className="form-label mb-1 block">Invoice Footer</label>
              <textarea name="invoiceFooter" rows={3} defaultValue={invoice.invoiceFooter || ''}
                className="form-input !h-auto py-3 resize-y" placeholder="e.g. Thank you for your purchase!" style={{ minHeight: 80 }} />
            </div>
          </div>
        </div>

        {/* ══ Social ══ */}
        <div className={tab === 'social' ? 'space-y-6 block' : 'hidden'}>
          <div className="card space-y-5">
            <div className="flex items-center gap-3 mb-1">
              <div className="w-9 h-9 rounded-lg bg-surface-2 grid place-items-center">
                <Globe size={16} className="text-muted" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-ink">Social Links</h2>
                <p className="text-xs text-muted">Connect your social media accounts</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {['facebook', 'instagram', 'twitter', 'youtube'].map((k) => {
                const sc = SOCIAL_COLORS[k];
                return (
                  <div key={k}>
                    <label className="form-label mb-1 block capitalize flex items-center gap-2">
                      <span className={`w-5 h-5 rounded grid place-items-center text-[10px] font-bold ${sc.bg} ${sc.text}`}>
                        {k[0].toUpperCase()}
                      </span>
                      {k}
                    </label>
                    <input name={k} defaultValue={social[k] || ''} className="form-input" placeholder={sc.placeholder} />
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Save button */}
        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="btn btn-primary gap-1.5 min-w-[140px]">
            {saving ? (
              <><span className="spinner spinner-sm" /> Saving…</>
            ) : saved ? (
              <><Check size={16} /> Saved!</>
            ) : (
              <><Save size={16} /> Save Settings</>
            )}
          </button>
        </div>
      </form>

      {/* Slot Modal */}
      {slotModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto" onClick={() => setSlotModal(null)}>
          <div className="fixed inset-0 bg-ink/30 backdrop-blur-sm" style={{ animation: 'fadeIn 0.2s ease' }} />
          <form onSubmit={saveSlot} onClick={(e) => e.stopPropagation()}
            className="relative bg-paper rounded-2xl border border-line shadow-xl w-full max-w-md my-8 mx-4 overflow-hidden"
            style={{ animation: 'scaleIn 0.25s var(--ease-premium)' }}>

            <div className="flex items-center justify-between px-6 py-4 border-b border-line bg-surface-2">
              <h2 className="text-lg font-semibold text-ink">{slotModal.mode === 'edit' ? 'Edit Slot' : 'New Slot'}</h2>
              <button type="button" onClick={() => setSlotModal(null)} className="btn btn-icon btn-secondary !h-8 !w-8">
                <X size={16} />
              </button>
            </div>

            <div className="px-6 py-5 space-y-4">
              <div>
                <label className="form-label mb-1 block">Label *</label>
                <input name="label" defaultValue={slotModal.data.label || ''} className="form-input" placeholder="Morning (9 AM - 12 PM)" required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label mb-1 block">Start (HH:mm) *</label>
                  <input name="startTime" defaultValue={slotModal.data.startTime || ''} className="form-input" placeholder="09:00" required />
                </div>
                <div>
                  <label className="form-label mb-1 block">End (HH:mm) *</label>
                  <input name="endTime" defaultValue={slotModal.data.endTime || ''} className="form-input" placeholder="12:00" required />
                </div>
              </div>
              <div>
                <label className="form-label mb-1 block">Sort Order</label>
                <input name="sortOrder" type="number" defaultValue={slotModal.data.sortOrder === 0 ? '' : (slotModal.data.sortOrder ?? '')} placeholder="0" className="form-input" />
              </div>
              <label className="flex items-center gap-2 text-sm text-ink-2 cursor-pointer">
                <input type="checkbox" name="isActive" defaultChecked={slotModal.data.isActive ?? true}
                  className="w-4 h-4 rounded accent-ink" />
                Active
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-line bg-surface-2">
              <button type="button" onClick={() => setSlotModal(null)} className="btn btn-secondary">Cancel</button>
              <button type="submit" className="btn btn-primary">{slotModal.mode === 'edit' ? 'Update' : 'Add Slot'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

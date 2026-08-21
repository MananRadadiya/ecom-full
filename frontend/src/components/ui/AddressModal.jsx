'use client';

import { useState, useEffect } from 'react';
import { X, MapPin } from 'lucide-react';
import { createPortal } from 'react-dom';

export default function AddressModal({ isOpen, onClose, onSave, loading, initialData = null }) {
  const [formData, setFormData] = useState({
    type: initialData?.type || 'home',
    name: initialData?.name || '',
    mobile: initialData?.mobile || '',
    addressLine1: initialData?.addressLine1 || '',
    addressLine2: initialData?.addressLine2 || '',
    city: initialData?.city || '',
    state: initialData?.state || '',
    pincode: initialData?.pincode || '',
    landmark: initialData?.landmark || '',
    isDefault: initialData?.isDefault || false
  });

  useEffect(() => {
    if (isOpen) {
      const originalBodyOverflow = document.body.style.overflow;
      const originalHtmlOverflow = document.documentElement.style.overflow;
      
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
      
      return () => {
        document.body.style.overflow = originalBodyOverflow;
        document.documentElement.style.overflow = originalHtmlOverflow;
      };
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm animate-fade-in" onClick={onClose} />
      
      <form id="address-form" onSubmit={handleSubmit} className="bg-paper w-full max-w-lg rounded-xl shadow-xl overflow-hidden relative z-10 animate-slide-up flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between p-4 border-b border-line shrink-0">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <MapPin size={20} className="text-primary-600" />
            {initialData ? 'Edit Address' : 'Add New Address'}
          </h2>
          <button type="button" onClick={onClose} className="p-2 hover:bg-surface-2 rounded-full text-muted hover:text-ink transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-5 overflow-y-auto">
          <div className="flex flex-col gap-5">
            <div>
              <label className="block text-sm font-semibold text-ink mb-2">Save as</label>
              <div className="flex gap-3">
                {['home', 'work', 'other'].map(type => (
                  <label key={type} className="cursor-pointer">
                    <input 
                      type="radio" 
                      name="type" 
                      value={type}
                      checked={formData.type === type}
                      onChange={(e) => setFormData({...formData, type: e.target.value})}
                      className="sr-only peer"
                    />
                    <div className="px-4 py-2 border rounded-lg text-sm font-medium capitalize peer-checked:bg-surface-2 peer-checked:border-ink peer-checked:text-ink text-muted border-line hover:bg-surface-2 transition-colors">
                      {type}
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-muted uppercase tracking-wider">Full Name *</span>
                <input 
                  type="text" 
                  value={formData.name} 
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  className="field" 
                  placeholder="John Doe"
                  required 
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-muted uppercase tracking-wider">Mobile Number *</span>
                <input 
                  type="tel" 
                  value={formData.mobile} 
                  onChange={e => setFormData({...formData, mobile: e.target.value.replace(/\D/g, '').slice(0, 10)})}
                  className="field" 
                  placeholder="10-digit mobile number"
                  maxLength={10}
                  pattern="[6-9][0-9]{9}"
                  title="Please enter a valid 10-digit mobile number starting with 6-9"
                  required 
                />
              </label>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-muted uppercase tracking-wider">Flat, House no., Building, Company, Apartment *</span>
              <input 
                type="text" 
                value={formData.addressLine1} 
                onChange={e => setFormData({...formData, addressLine1: e.target.value})}
                className="field" 
                required 
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-muted uppercase tracking-wider">Area, Street, Sector, Village</span>
              <input 
                type="text" 
                value={formData.addressLine2} 
                onChange={e => setFormData({...formData, addressLine2: e.target.value})}
                className="field" 
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-muted uppercase tracking-wider">Landmark</span>
              <input 
                type="text" 
                value={formData.landmark} 
                onChange={e => setFormData({...formData, landmark: e.target.value})}
                className="field" 
                placeholder="E.g. near apollo hospital"
              />
            </label>

            <div className="grid grid-cols-6 gap-4">
              <label className="flex flex-col gap-1.5 col-span-2">
                <span className="text-xs font-semibold text-muted uppercase tracking-wider">Pincode *</span>
                <input 
                  type="text" 
                  value={formData.pincode} 
                  onChange={e => setFormData({...formData, pincode: e.target.value.replace(/\D/g, '').slice(0, 6)})}
                  className="field" 
                  maxLength={6}
                  pattern="[0-9]{6}"
                  title="6-digit pincode"
                  required 
                />
              </label>
              <label className="flex flex-col gap-1.5 col-span-2">
                <span className="text-xs font-semibold text-muted uppercase tracking-wider">Town/City *</span>
                <input 
                  type="text" 
                  value={formData.city} 
                  onChange={e => setFormData({...formData, city: e.target.value})}
                  className="field" 
                  required 
                />
              </label>
              <label className="flex flex-col gap-1.5 col-span-2">
                <span className="text-xs font-semibold text-muted uppercase tracking-wider">State *</span>
                <input 
                  type="text" 
                  value={formData.state} 
                  onChange={e => setFormData({...formData, state: e.target.value})}
                  className="field" 
                  required 
                />
              </label>
            </div>

            <label className="flex items-center gap-3 p-3 border border-line rounded-lg bg-surface-2 cursor-pointer mt-2">
              <input 
                type="checkbox" 
                checked={formData.isDefault}
                onChange={e => setFormData({...formData, isDefault: e.target.checked})}
                className="w-4 h-4 accent-ink rounded"
              />
              <span className="text-sm font-medium">Make this my default address</span>
            </label>
          </div>
        </div>

        <div className="p-4 border-t border-line shrink-0 flex justify-end gap-3 bg-surface-2">
          <button 
            type="button"
            onClick={onClose} 
            className="btn btn-secondary px-6"
            disabled={loading}
          >
            Cancel
          </button>
          <button 
            type="submit" 
            className="btn btn-primary px-8"
            disabled={loading}
          >
            {loading ? 'Saving...' : 'Save Address'}
          </button>
        </div>
      </form>
    </div>,
    document.body
  );
}

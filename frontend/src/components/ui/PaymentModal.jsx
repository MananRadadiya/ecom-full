'use client';

import { useState, useEffect } from 'react';
import { X, CreditCard, Smartphone } from 'lucide-react';
import { createPortal } from 'react-dom';

export default function PaymentModal({ isOpen, onClose, onSave, loading }) {
  const [methodType, setMethodType] = useState('upi'); // 'upi' or 'card'
  const [formData, setFormData] = useState({
    label: '',
    upiVpa: '',
    brand: '',
    last4: '',
    isDefault: false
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
    } else {
      // Reset form
      setMethodType('upi');
      setFormData({
        label: '',
        upiVpa: '',
        brand: '',
        last4: '',
        isDefault: false
      });
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      type: methodType,
      label: formData.label,
      isDefault: formData.isDefault
    };

    if (methodType === 'upi') {
      payload.upiVpa = formData.upiVpa;
    } else {
      payload.brand = formData.brand;
      payload.last4 = formData.last4;
    }

    onSave(payload);
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm animate-fade-in" onClick={onClose} />
      
      <form onSubmit={handleSubmit} className="bg-paper w-full max-w-md rounded-xl shadow-xl overflow-hidden relative z-10 animate-slide-up flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between p-4 border-b border-line shrink-0">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <CreditCard size={20} className="text-primary-600" />
            Add Payment Method
          </h2>
          <button 
            type="button"
            onClick={onClose}
            className="p-1 text-muted hover:text-ink bg-surface hover:bg-surface-2 rounded-md transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-5 overflow-y-auto custom-scrollbar">
          <div className="flex gap-2 mb-6">
            <button
              type="button"
              onClick={() => setMethodType('upi')}
              className={`flex-1 py-2 px-4 rounded-md border-2 font-medium flex items-center justify-center gap-2 transition-colors ${methodType === 'upi' ? 'border-ink bg-surface-2 text-ink' : 'border-line text-muted hover:border-line-strong'}`}
            >
              <Smartphone size={18} /> UPI
            </button>
            <button
              type="button"
              onClick={() => setMethodType('card')}
              className={`flex-1 py-2 px-4 rounded-md border-2 font-medium flex items-center justify-center gap-2 transition-colors ${methodType === 'card' ? 'border-ink bg-surface-2 text-ink' : 'border-line text-muted hover:border-line-strong'}`}
            >
              <CreditCard size={18} /> Card
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">Label (e.g., Personal, HDFC Bank)</label>
              <input 
                type="text" 
                required
                maxLength={100}
                value={formData.label}
                onChange={e => setFormData({...formData, label: e.target.value})}
                className="field w-full"
                placeholder="Give this payment method a name"
              />
            </div>

            {methodType === 'upi' ? (
              <div>
                <label className="block text-sm font-medium mb-1.5">UPI ID (VPA)</label>
                <input 
                  type="text" 
                  required
                  maxLength={100}
                  value={formData.upiVpa}
                  onChange={e => setFormData({...formData, upiVpa: e.target.value})}
                  className="field w-full"
                  placeholder="e.g. name@okaxis"
                />
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1.5">Card Brand</label>
                  <select
                    required
                    value={formData.brand}
                    onChange={e => setFormData({...formData, brand: e.target.value})}
                    className="field w-full"
                  >
                    <option value="">Select Brand</option>
                    <option value="Visa">Visa</option>
                    <option value="Mastercard">Mastercard</option>
                    <option value="RuPay">RuPay</option>
                    <option value="Amex">Amex</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">Last 4 Digits</label>
                  <input 
                    type="text" 
                    required
                    maxLength={4}
                    pattern="\d{4}"
                    value={formData.last4}
                    onChange={e => setFormData({...formData, last4: e.target.value.replace(/\D/g, '')})}
                    className="field w-full text-center tracking-widest font-mono"
                    placeholder="1234"
                  />
                </div>
              </div>
            )}

            <div className="pt-2">
              <label className="flex items-center gap-3 cursor-pointer group">
                <input 
                  type="checkbox" 
                  checked={formData.isDefault}
                  onChange={e => setFormData({...formData, isDefault: e.target.checked})}
                  className="w-4 h-4 accent-ink rounded"
                />
                <span className="text-sm font-medium">Make this my default payment method</span>
              </label>
            </div>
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
            {loading ? 'Saving...' : 'Save Method'}
          </button>
        </div>
      </form>
    </div>,
    document.body
  );
}

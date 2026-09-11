'use client';

import { useState, useEffect } from 'react';
import { CreditCard, Smartphone, Building2, Banknote, Check, Loader2 } from 'lucide-react';
import apiClient from '@/lib/apiClient';

const STANDARD_METHODS = [
  { id: 'online', label: 'Pay Online', icon: CreditCard, desc: 'UPI, Credit/Debit Cards, NetBanking via Razorpay' },
  { id: 'cod', label: 'Cash on Delivery', icon: Banknote, desc: 'Pay at your doorstep' }
];

export default function PaymentMethod({ selectedPayment, onSelect, onNext, onBack }) {
  const [savedPayments, setSavedPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchPayments() {
      try {
        const res = await apiClient.get('/users/payments');
        setSavedPayments(res.data || []);
        
        // Auto-select default payment if nothing is selected
        if (!selectedPayment && res.data?.length > 0) {
          const defaultPayment = res.data.find(p => p.isDefault === 1) || res.data[0];
          onSelect(`saved_${defaultPayment.id}`);
        } else if (!selectedPayment) {
          onSelect('online'); // default to standard online if no saved payments
        }
      } catch {
        // Fall back gracefully to online method
        if (!selectedPayment) onSelect('online');
      } finally {
        setLoading(false);
      }
    }
    fetchPayments();
  }, [selectedPayment, onSelect]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-muted">
        <Loader2 className="animate-spin mb-4" size={32} />
        <p>Loading payment methods...</p>
      </div>
    );
  }

  const renderPaymentOption = (id, label, desc, Icon, isSelected) => (
    <div
      key={id}
      onClick={() => onSelect(id)}
      className={`relative p-4 rounded-md border-2 cursor-pointer transition-all flex items-center justify-between ${isSelected ? 'border-ink bg-surface-2' : 'border-line hover:border-line-strong bg-paper'}`}
    >
      <div className="flex items-center gap-4">
        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isSelected ? 'bg-ink text-paper' : 'bg-surface-2 text-muted'}`}>
          <Icon size={20} />
        </div>
        <div>
          <div className={`font-semibold ${isSelected ? 'text-ink' : 'text-ink-2'}`}>{label}</div>
          <div className="text-sm text-muted">{desc}</div>
        </div>
      </div>
      {isSelected && <Check size={20} className="text-ink" />}
    </div>
  );

  return (
    <div className="animate-fade-in">
      <h2 className="text-xl font-semibold mb-6">Select Payment Method</h2>

      {savedPayments.length > 0 && (
        <div className="mb-8">
          <h3 className="text-sm font-bold uppercase tracking-wider text-muted mb-3">Saved Payments</h3>
          <div className="flex flex-col gap-3">
            {savedPayments.map(payment => {
              const id = `saved_${payment.id}`;
              const isSelected = selectedPayment === id;
              const Icon = payment.type === 'card' ? CreditCard : Smartphone;
              const label = payment.label;
              const desc = payment.type === 'card' 
                ? `${payment.brand} ending in ${payment.last4}`
                : payment.upiVpa;

              return renderPaymentOption(id, label, desc, Icon, isSelected);
            })}
          </div>
        </div>
      )}

      <div>
        <h3 className="text-sm font-bold uppercase tracking-wider text-muted mb-3">Other Methods</h3>
        <div className="flex flex-col gap-3 mb-8">
          {STANDARD_METHODS.map(method => {
            const isSelected = selectedPayment === method.id;
            return renderPaymentOption(method.id, method.label, method.desc, method.icon, isSelected);
          })}
        </div>
      </div>

      {selectedPayment === 'upi' && (
        <div className="mb-8 p-4 bg-surface-2 rounded-md border border-line">
          <p className="text-sm font-medium mb-3 text-ink-2">Enter your UPI ID</p>
          <div className="flex gap-2">
            <input type="text" placeholder="e.g. name@okhdfcbank" className="field flex-1" />
            <button className="btn btn-secondary">Verify</button>
          </div>
        </div>
      )}

      {selectedPayment === 'card' && (
        <div className="mb-8 p-4 bg-surface-2 rounded-md border border-line">
          <p className="text-sm font-medium mb-3 text-ink-2">Enter Card Details</p>
          <div className="flex flex-col gap-3">
            <input type="text" placeholder="Card Number" className="field w-full" />
            <div className="flex gap-3">
              <input type="text" placeholder="MM/YY" className="field flex-1" />
              <input type="password" placeholder="CVV" className="field flex-1" />
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between pt-6 border-t border-line mt-6">
        <button onClick={onBack} className="btn btn-secondary px-8">
          Back
        </button>
        <button onClick={onNext} disabled={!selectedPayment} className="btn btn-primary px-8">
          Continue
        </button>
      </div>
    </div>
  );
}

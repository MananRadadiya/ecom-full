'use client';

import { useState, useEffect, useCallback } from 'react';
import { CreditCard, Smartphone, Trash2, Plus, Loader2, Star } from 'lucide-react';
import toast from 'react-hot-toast';
import apiClient from '@/lib/apiClient';
import PaymentModal from '@/components/ui/PaymentModal';

export default function SavedPaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchPayments = useCallback(async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/users/payments');
      setPayments(res.data || []);
    } catch (error) {
      toast.error('Failed to load saved payments');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  const handleDelete = async (id) => {
    try {
      await apiClient.delete(`/users/payments/${id}`);
      setPayments(payments.filter(p => p.id !== id));
      toast.success('Payment method removed');
    } catch (error) {
      toast.error(error.message || 'Failed to remove payment method');
    }
  };

  const handleSavePayment = async (formData) => {
    try {
      setSaving(true);
      await apiClient.post('/users/payments', formData);
      toast.success('Payment method saved successfully');
      setIsModalOpen(false);
      fetchPayments();
    } catch (error) {
      if (error.errors && error.errors.length > 0) {
        toast.error(`Validation failed: ${error.errors[0].field} - ${error.errors[0].message}`);
      } else {
        toast.error(error.message || 'Failed to save payment method');
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-muted">
        <Loader2 className="animate-spin mr-2" size={24} /> Loading payments...
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-8">
        <h2 className="text-xl font-semibold">Saved Payments</h2>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="btn btn-primary flex items-center gap-2"
        >
          <Plus size={18} /> Add New
        </button>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        {payments.map(payment => (
          <div key={payment.id} className="p-5 rounded-md border border-line bg-paper relative group flex flex-col justify-between">
            {payment.isDefault === 1 && (
              <div className="absolute top-4 right-4 text-[10px] font-bold uppercase tracking-wider bg-primary-100 text-primary-700 px-2 py-0.5 rounded">
                Default
              </div>
            )}
            
            {payment.type === 'card' ? (
              <>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2 text-muted">
                    <CreditCard size={18} />
                    <span className="text-xs font-bold uppercase tracking-wider">Credit Card</span>
                  </div>
                  <span className="font-semibold text-sm">{payment.brand}</span>
                </div>
                <div>
                  <div className="font-mono text-lg mb-2">**** **** **** {payment.last4}</div>
                  <div className="flex justify-between text-sm text-ink-2">
                    <span>{payment.label}</span>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2 text-muted">
                    <Smartphone size={18} />
                    <span className="text-xs font-bold uppercase tracking-wider">UPI</span>
                  </div>
                  <span className="font-semibold text-sm">{payment.label}</span>
                </div>
                <div className="mt-auto">
                  <div className="text-lg font-medium">{payment.upiVpa}</div>
                </div>
              </>
            )}

            <div className="flex gap-2 mt-4 pt-4 border-t border-line opacity-0 group-hover:opacity-100 transition-opacity">
              <button 
                onClick={() => handleDelete(payment.id)}
                className="flex-1 py-1.5 flex items-center justify-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-red-600 hover:bg-red-50 rounded transition-colors"
              >
                <Trash2 size={14} /> Remove
              </button>
            </div>
          </div>
        ))}
      </div>

      {payments.length === 0 && (
        <div className="text-center py-12 border border-dashed border-line rounded-md mt-4">
          <CreditCard size={32} className="mx-auto text-muted mb-3" />
          <h3 className="font-semibold mb-1">No Saved Payments</h3>
          <p className="text-sm text-muted mb-4">Your saved cards and UPI IDs will appear here.</p>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="btn btn-secondary mx-auto"
          >
            Add Payment Method
          </button>
        </div>
      )}

      <PaymentModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSavePayment}
        loading={saving}
      />
    </div>
  );
}

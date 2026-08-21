'use client';

import { useState, useEffect } from 'react';
import { MapPin, Clock, CreditCard, ShoppingBag } from 'lucide-react';
import Image from 'next/image';
import { formatPrice } from '@/lib/formatters';
import { useAuth } from '@/context/AuthContext';
import apiClient from '@/lib/apiClient';

export default function OrderReview({ checkoutData, cart, onBack, onPlaceOrder, processing = false, isOnlinePayment = false }) {
  const { user } = useAuth();
  const [address, setAddress] = useState(null);
  const items = cart?.items || [];

  useEffect(() => {
    if (checkoutData.addressId) {
      apiClient.get('/users/addresses').then(res => {
        const found = res.data?.find(a => a.id === checkoutData.addressId);
        setAddress(found || null);
      }).catch(err => console.error(err));
    }
  }, [checkoutData.addressId]);
  
  const displayAddress = address ? { ...address, name: user?.name || address.name, phone: user?.mobile || address.phone } : null;
  
  const paymentLabels = {
    upi: 'UPI',
    card: 'Credit / Debit Card',
    netbanking: 'Net Banking',
    cod: 'Cash on Delivery'
  };

  return (
    <div className="animate-fade-in">
      <h2 className="text-xl font-semibold mb-6">Review Your Order</h2>

      <div className="flex flex-col gap-6 mb-8">
        
        {/* Delivery Address Review */}
        <div className="p-4 rounded-md border border-line bg-surface-2 flex items-start gap-3">
          <MapPin className="text-muted shrink-0 mt-0.5" size={20} />
          <div>
            <div className="font-semibold text-sm mb-1">Delivery Address</div>
            <div className="text-sm text-ink-2">
              {displayAddress?.name}, {displayAddress?.addressLine1}, {displayAddress?.city}, {displayAddress?.state} {displayAddress?.pincode}
            </div>
          </div>
        </div>

        {/* Slot Review */}
        <div className="p-4 rounded-md border border-line bg-surface-2 flex items-start gap-3">
          <Clock className="text-muted shrink-0 mt-0.5" size={20} />
          <div>
            <div className="font-semibold text-sm mb-1">Delivery Slot</div>
            <div className="text-sm text-ink-2">{checkoutData.slot}</div>
          </div>
        </div>

        {/* Payment Review */}
        <div className="p-4 rounded-md border border-line bg-surface-2 flex items-start gap-3">
          <CreditCard className="text-muted shrink-0 mt-0.5" size={20} />
          <div>
            <div className="font-semibold text-sm mb-1">Payment Method</div>
            <div className="text-sm text-ink-2">{paymentLabels[checkoutData.paymentMethod] || checkoutData.paymentMethod}</div>
          </div>
        </div>

        {/* Items Review */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <ShoppingBag size={18} className="text-muted" />
            <h3 className="font-semibold">Items in Order ({items.length})</h3>
          </div>
          <div className="flex flex-col divide-y divide-line border-t border-b border-line">
            {items.map(item => (
              <div key={(item.id || item._id)} className="flex gap-4 py-3">
                <div className="relative w-16 h-16 shrink-0 bg-surface-2 rounded-md overflow-hidden">
                  {item.product?.thumbnail && (
                    <Image src={item.product.thumbnail} alt={item.product.name} fill className="object-cover" sizes="64px" />
                  )}
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-center">
                  <div className="font-sans text-sm font-semibold truncate">{item.product?.name}</div>
                  <div className="text-meta text-muted mt-0.5">Qty: {item.quantity}</div>
                </div>
                <div className="font-medium text-sm flex items-center">
                  {formatPrice(item.price * item.quantity)}
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      <div className="flex justify-between border-t border-line pt-6">
        <button onClick={onBack} disabled={processing} className="btn btn-ghost">Back</button>
        <button onClick={onPlaceOrder} disabled={processing} className="btn btn-primary">
          {processing ? 'Processing...' : isOnlinePayment ? 'Pay Now' : 'Place Order'}
        </button>
      </div>
    </div>
  );
}

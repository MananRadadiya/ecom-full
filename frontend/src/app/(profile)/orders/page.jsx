'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Package, ChevronRight, Clock, CheckCircle, XCircle, Truck, RefreshCw, RotateCcw, AlertCircle } from 'lucide-react';
import { formatPrice } from '@/lib/formatters';
import apiClient from '@/lib/apiClient';
import toast from 'react-hot-toast';

const StatusBadge = ({ status }) => {
  switch (status) {
    case 'delivered':
      return <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink bg-surface border border-line-strong px-2 py-1 rounded-full"><CheckCircle size={12} /> Delivered</span>;
    case 'out_for_delivery':
      return <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink bg-surface border border-line-strong px-2 py-1 rounded-full"><Truck size={12} /> Out for Delivery</span>;
    case 'pending':
    case 'confirmed':
    case 'packed':
      return <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink bg-surface border border-line px-2 py-1 rounded-full"><Clock size={12} /> {status.charAt(0).toUpperCase() + status.slice(1)}</span>;
    case 'cancelled':
    case 'returned':
    case 'refunded':
      return <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted bg-surface-2 px-2 py-1 rounded-full"><XCircle size={12} /> {status.charAt(0).toUpperCase() + status.slice(1)}</span>;
    default:
      return <span className="text-xs font-semibold text-muted">{status}</span>;
  }
};

const PaymentBadge = ({ order }) => {
  const isAwaitingPayment = order.paymentMethod === 'online'
    && ['pending', 'failed'].includes(order.paymentStatus)
    && order.status !== 'cancelled';

  if (!isAwaitingPayment) return null;

  return (
    <Link
      href={`/orders/${order.orderId}`}
      className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full hover:bg-amber-100 transition-colors"
    >
      <AlertCircle size={12} />
      Awaiting Payment — Pay Now
    </Link>
  );
};

export default function OrderHistoryPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      setError(null);
      const res = await apiClient.get('/orders/my');
      setOrders(res.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load orders');
      toast.error(err.message || 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12 border border-dashed border-line rounded-md">
        <AlertCircle size={32} className="mx-auto text-muted mb-3" />
        <h3 className="font-semibold mb-1">Could not load orders</h3>
        <p className="text-sm text-muted mb-4">{error}</p>
        <button onClick={fetchOrders} className="btn btn-primary btn-sm">
          <RefreshCw size={14} className="mr-1.5" /> Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <h2 className="text-xl font-semibold mb-6">Order History</h2>
      
      <div className="flex flex-col gap-4">
        {orders.map(order => (
          <div key={order.id} className="border border-line bg-paper rounded-md p-4 sm:p-6 transition-colors hover:border-line-strong">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 pb-4 border-b border-line">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <span className="font-semibold text-ink">{order.orderId}</span>
                  <StatusBadge status={order.status} />
                  <PaymentBadge order={order} />
                </div>
                <div className="text-sm text-muted">Placed on {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
              </div>
              <div className="text-left sm:text-right">
                <div className="text-sm text-muted mb-1">Total Amount</div>
                <div className="font-semibold">{formatPrice(order.total)}</div>
              </div>
            </div>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-surface-2 rounded-md flex items-center justify-center text-muted">
                  <Package size={20} />
                </div>
                <div>
                  <div className="text-sm font-medium">
                    {order.items[0]?.name}
                    {(order.items[0]?.variantName || order.items[0]?.packLabel) ? ` (${order.items[0].variantName || order.items[0].packLabel})` : ''}
                    {order.items.length > 1 ? ` +${order.items.length - 1} more` : ''}
                  </div>
                  <div className="text-xs text-muted">{order.items.reduce((s, i) => s + i.quantity, 0)} Items</div>
                </div>
              </div>
              <Link href={`/orders/${order.orderId}`} className="flex items-center gap-1 text-sm font-semibold text-ink-2 hover:text-ink">
                Details <ChevronRight size={16} />
              </Link>
            </div>
          </div>
        ))}
      </div>

      {orders.length === 0 && (
        <div className="text-center py-12 border border-dashed border-line rounded-md">
          <Package size={32} className="mx-auto text-muted mb-3" />
          <h3 className="font-semibold mb-1">No Orders Yet</h3>
          <p className="text-sm text-muted mb-4">You haven't placed any orders.</p>
          <Link href="/shop" className="btn btn-primary btn-sm">Start Shopping</Link>
        </div>
      )}
    </div>
  );
}

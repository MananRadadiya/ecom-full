'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { 
  ArrowLeft, Package, Truck, CheckCircle2, 
  XCircle, RotateCcw, FileText, RefreshCw, 
  ChevronRight, AlertCircle, ShoppingBag,
  Timer, CreditCard, Wallet
} from 'lucide-react';
import apiClient from '@/lib/apiClient';
import { formatPrice } from '@/lib/formatters';
import { generateInvoicePdf } from '@/lib/generateInvoicePdf';
import { useCart } from '@/hooks/useCart';
import { useAuth } from '@/context/AuthContext';
import toast from 'react-hot-toast';
import orderService from '@/services/orderService';
import ReviewModal from '@/components/ui/ReviewModal';

/** Load Razorpay checkout script once */
function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (document.getElementById('razorpay-checkout-script')) {
      return resolve(true);
    }
    const script = document.createElement('script');
    script.id = 'razorpay-checkout-script';
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}
import ConfirmModal from '@/components/ui/ConfirmModal';

export default function OrderDetailsPage({ params }) {
  const unwrappedParams = use(params);
  const orderId = unwrappedParams.orderId;
  const router = useRouter();
  const { user } = useAuth();
  const { addItem } = useCart();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [reviewProduct, setReviewProduct] = useState(null);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [countdown, setCountdown] = useState('');
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
    fetchOrder();
  }, [orderId]);

  // 24-hour countdown timer for unpaid online orders
  useEffect(() => {
    if (!order || order.paymentMethod !== 'online' || order.paymentStatus === 'paid' || order.status === 'cancelled') {
      return;
    }
    const deadline = new Date(new Date(order.createdAt).getTime() + 24 * 60 * 60 * 1000);
    const tick = () => {
      const now = new Date();
      const diff = deadline - now;
      if (diff <= 0) {
        setCountdown('00:00:00');
        setIsExpired(true);
        return;
      }
      const h = String(Math.floor(diff / 3600000)).padStart(2, '0');
      const m = String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0');
      const s = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0');
      setCountdown(`${h}:${m}:${s}`);
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [order]);

  const fetchOrder = async () => {
    try {
      const res = await apiClient.get(`/orders/my/${orderId}`);
      setOrder(res.data);
    } catch (err) {
      toast.error('Failed to load order details');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelOrder = async (reason) => {
    if (!reason || reason.trim() === '') {
      toast.error('Please provide a reason for cancellation');
      return;
    }
    setCancelModalOpen(false);
    try {
      setActionLoading(true);
      await apiClient.patch(`/orders/${order._id}/cancel`, { reason });
      toast.success('Order Cancelled successfully');
      fetchOrder(); // Reload
    } catch (err) {
      toast.error('Failed to cancel order');
    } finally {
      setActionLoading(false);
    }
  };

  const handleStatusAction = async (newStatus, successMessage) => {
    try {
      setActionLoading(true);
      await apiClient.patch(`/orders/${order._id}/status`, { status: newStatus });
      toast.success(successMessage);
      fetchOrder(); // Reload
    } catch (err) {
      toast.error('Failed to update order');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReorder = async () => {
    try {
      setActionLoading(true);
      let addedCount = 0;
      let unavailableCount = 0;

      for (const item of order.items) {
        try {
          // productId comes from order item (already camelCase from snakeToCamel transform)
          const pid = item.productId || item.product_id || item.product;
          const res = await apiClient.get(`/products/${pid}`);
          const product = res.data;
          
          // apiClient transforms keys: is_active → isActive, has_variants → hasVariants
          if (!product || !product.isActive) {
            unavailableCount++;
            continue;
          }

          let stock = 0;
          if (item.variantId && product.hasVariants) {
            const variant = product.variants?.find(v => v.id === item.variantId);
            stock = Number(variant?.stock ?? 0);
          } else {
            stock = Number(product.stock ?? 0);
          }

          if (stock > 0) {
            const addQty = Math.min(item.quantity, stock);
            const addRes = await addItem(pid, addQty, item.variantId || null, { silent: true });
            if (addRes && addRes.success !== false) {
              addedCount++;
            } else {
              unavailableCount++;
            }
          } else {
            unavailableCount++;
          }
        } catch {
          unavailableCount++;
        }
      }

      // Clear any prior toasts so only a single clean summary toast appears
      toast.dismiss();

      if (addedCount > 0 && unavailableCount === 0) {
        toast.success(`Added ${addedCount} item${addedCount > 1 ? 's' : ''} to your cart`, { icon: '🛒' });
      } else if (addedCount > 0 && unavailableCount > 0) {
        toast.success(`Added ${addedCount} item${addedCount > 1 ? 's' : ''} (${unavailableCount} unavailable skipped)`, { icon: '🛒' });
      } else {
        toast.error('None of the items from this order are currently available');
      }

      if (addedCount > 0) {
        router.push('/cart');
      }
    } catch (error) {
      toast.dismiss();
      toast.error('Failed to reorder items');
    } finally {
      setActionLoading(false);
    }
  };

  const handlePayNow = async () => {
    try {
      setActionLoading(true);
      const loadId = toast.loading('Initializing payment...');

      // 1. Create Razorpay order
      const internalOrderId = order?._id || order?.id;
      const payRes = await orderService.createPaymentOrder(internalOrderId);
      const payData = payRes.data;

      // 2. Load Razorpay script
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) {
        toast.error('Failed to load payment gateway. Please try again.', { id: loadId });
        setActionLoading(false);
        return;
      }

      toast.dismiss(loadId);

      // 3. Open Razorpay Checkout
      const options = {
        key: payData.keyId,
        amount: payData.amount,
        currency: payData.currency,
        name: 'Grocery Store',
        description: `Order #${order.orderId || ''}`,
        order_id: payData.razorpayOrderId,
        prefill: {
          name: user?.name || order?.deliveryAddress?.name || '',
          email: user?.email || '',
          contact: user?.mobile || order?.deliveryAddress?.mobile || '',
        },
        theme: { color: '#18181b' },
        retry: { enabled: false },
        handler: async (response) => {
          const verifyId = toast.loading('Verifying payment...');
          try {
            await orderService.verifyPayment({
              orderId: internalOrderId,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            toast.success('Payment successful! Order confirmed.', { id: verifyId });
            fetchOrder();
          } catch (verifyErr) {
            toast.error(verifyErr.message || 'Payment verification failed. Please contact support.', { id: verifyId });
          } finally {
            setActionLoading(false);
          }
        },
        modal: {
          ondismiss: () => {
            toast('Payment not completed. You can retry anytime or switch to Cash on Delivery.', { icon: 'ℹ️' });
            setActionLoading(false);
          },
        },
      };

      const razorpay = new window.Razorpay(options);
      razorpay.on('payment.failed', (resp) => {
        toast.error(resp.error?.description || 'Payment failed. You can retry or switch to Cash on Delivery.');
        // Force-close the Razorpay modal — ondismiss handles cleanup
        razorpay.close();
      });
      razorpay.open();
    } catch (err) {
      toast.error(err.message || 'Failed to initialize payment');
      setActionLoading(false);
    }
  };

  const handleSwitchToCOD = async () => {
    try {
      setActionLoading(true);
      const internalOrderId = order?._id || order?.id;
      await orderService.switchToCOD(internalOrderId);
      toast.success('Switched to Cash on Delivery! Order confirmed.');
      fetchOrder();
    } catch (err) {
      toast.error(err.message || 'Failed to switch payment method');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDownloadInvoice = () => {
    try {
      generateInvoicePdf(order);
      toast.success('Invoice downloaded successfully!');
    } catch (err) {
      console.error('Failed to generate invoice:', err);
      toast.error('Failed to generate invoice. Please try again.');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent"></div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="mx-auto h-12 w-12 text-muted mb-4 opacity-50" />
        <h3 className="text-lg font-medium text-ink">Order not found</h3>
        <button onClick={() => router.push('/orders')} className="mt-4 text-accent hover:underline">
          Go back to orders
        </button>
      </div>
    );
  }

  // Determine active step in timeline
  const statuses = ['pending', 'confirmed', 'packed', 'out_for_delivery', 'delivered'];
  const currentStatusIndex = statuses.indexOf(order.status);
  const isCancelled = order.status === 'cancelled';
  const isReturned = order.status === 'returned';
  const isRefunded = order.status === 'refunded';
  const isAwaitingPayment = order.paymentMethod === 'online' && order.paymentStatus === 'pending' && !isCancelled;

  const getStatusColor = (status) => {
    if (['cancelled', 'returned', 'refunded'].includes(status)) {
      return 'text-muted bg-surface border-line';
    }
    return 'text-ink bg-surface border-line-strong';
  };

  const getStatusLabel = (status) => {
    return status.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  };

  return (
    <div className="max-w-3xl mx-auto pb-12">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => router.push('/orders')} className="p-2 -ml-2 hover:bg-surface rounded-full transition-colors text-muted hover:text-ink">
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-xl sm:text-2xl font-bold text-ink font-display">Order Details</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        
        {/* Left Column: Timeline & Items */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Payment Pending Banner — shown for unpaid online orders */}
          {isAwaitingPayment && (
            <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-5 sm:p-6">
              <div className="flex items-start gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
                  <AlertCircle size={22} className="text-amber-600" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-amber-900">Payment Pending</h2>
                  <p className="text-sm text-amber-700 mt-0.5">
                    {isExpired
                      ? 'The 24-hour payment window has expired. This order will be automatically cancelled.'
                      : 'Complete your payment or switch to Cash on Delivery to confirm your order.'
                    }
                  </p>
                </div>
              </div>

              {/* Countdown Timer */}
              {!isExpired && countdown && (
                <div className="flex items-center gap-2 mb-5 px-4 py-2.5 bg-white/70 rounded-xl border border-amber-200 w-fit">
                  <Timer size={16} className="text-amber-600" />
                  <span className="text-sm font-medium text-amber-800">Time remaining:</span>
                  <span className="font-mono font-bold text-amber-900 text-base tracking-wider">{countdown}</span>
                </div>
              )}

              {/* Action Buttons */}
              {!isExpired && (
                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    onClick={handlePayNow}
                    disabled={actionLoading}
                    className="flex-1 flex items-center justify-center gap-2 py-3 px-5 bg-amber-900 text-white rounded-xl font-bold hover:bg-amber-800 transition-colors disabled:opacity-50"
                  >
                    <CreditCard size={18} />
                    {actionLoading ? 'Please wait...' : 'Pay Online Now'}
                  </button>
                  <button
                    onClick={handleSwitchToCOD}
                    disabled={actionLoading}
                    className="flex-1 flex items-center justify-center gap-2 py-3 px-5 bg-white text-amber-900 border-2 border-amber-300 rounded-xl font-bold hover:bg-amber-50 transition-colors disabled:opacity-50"
                  >
                    <Wallet size={18} />
                    {actionLoading ? 'Please wait...' : 'Switch to Cash on Delivery'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Status Banner (shown when NOT awaiting payment) */}
          {!isAwaitingPayment && (
            <div className={`p-4 rounded-2xl border flex items-center justify-between ${getStatusColor(order.status)}`}>
              <div>
                <p className="text-sm font-medium opacity-80 uppercase tracking-wider mb-1">Order Status</p>
                <h2 className="text-xl font-bold">{getStatusLabel(order.status)}</h2>
              </div>
              {order.status === 'delivered' && <CheckCircle2 size={32} className="opacity-50 hidden sm:block" />}
              {order.status === 'out_for_delivery' && <Truck size={32} className="opacity-50 hidden sm:block" />}
              {(isCancelled || isReturned) && <XCircle size={32} className="opacity-50 hidden sm:block" />}
            </div>
          )}

          {/* Timeline (only show if not cancelled/returned early) */}
          {!isCancelled && !isReturned && !isRefunded && (
            <div className="bg-paper border border-line p-6 rounded-2xl">
              <h3 className="font-bold text-ink mb-6">Tracking History</h3>
              <div className="relative pl-6 space-y-6 border-l-2 border-line ml-3">
                {order.timeline.map((event, idx) => (
                  <div key={idx} className="relative">
                    <div className="absolute -left-[33px] top-[5px] h-4 w-4 rounded-full bg-accent border-[3px] border-paper shadow-sm"></div>
                    <div>
                      <p className="font-medium text-ink">{getStatusLabel(event.status)}</p>
                      <p className="text-xs text-muted mt-1">
                        {new Date(event.timestamp).toLocaleDateString('en-IN', {
                          weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'
                        })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Items */}
          <div className="bg-paper border border-line rounded-2xl overflow-hidden">
            <div className="p-5 border-b border-line">
              <h3 className="font-bold text-ink">Items in this order</h3>
            </div>
            <div className="divide-y divide-line">
              {order.items.map((item, idx) => (
                <div key={idx} className="p-5 flex gap-4">
                  <div className="w-20 h-20 rounded-xl border border-line bg-surface relative flex-shrink-0 overflow-hidden">
                    {(item.image || item.productInfo?.thumbnail) ? (
                      <Image src={item.image || item.productInfo?.thumbnail} alt={item.name} fill className="object-cover" />
                    ) : (
                      <div className="absolute inset-0 bg-surface" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-col items-start gap-1">
                      <Link href={`/product/${item.productInfo?.slug || item.productId}`} className="font-medium text-ink hover:text-accent line-clamp-2 leading-snug">
                        {item.name}
                      </Link>
                      {(item.variantName || item.packLabel || item.variant_name) && (
                        <span className="inline-flex items-center text-xs text-muted font-medium bg-surface-2 px-2 py-0.5 rounded-md border border-line/60">
                          {item.variantName || item.packLabel || item.variant_name}
                        </span>
                      )}
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-sm text-muted">Qty: {item.quantity}</span>
                        {order.status === 'delivered' && (
                          <button 
                            onClick={() => setReviewProduct({
                              id: item.productId,
                              name: item.name,
                              thumbnail: item.image || item.productInfo?.thumbnail
                            })}
                            className="text-xs font-semibold text-accent hover:underline"
                          >
                            Write Review
                          </button>
                        )}
                      </div>
                      <span className="font-bold text-ink">{formatPrice(item.price * item.quantity)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Summary & Actions */}
        <div className="space-y-6 lg:sticky lg:top-[calc(var(--header-h,64px)+24px)] lg:self-start">
          
          {/* Order Info */}
          <div className="bg-paper border border-line rounded-2xl p-5">
            <h3 className="font-bold text-ink mb-4">Order Info</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted">Order ID</span>
                <span className="font-medium text-ink">{order.orderId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Placed On</span>
                <span className="font-medium text-ink">{new Date(order.createdAt).toLocaleDateString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Payment</span>
                <span className="font-medium text-ink">{order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Online Payment'}</span>
              </div>
            </div>
          </div>

          {/* Shipping Address */}
          <div className="bg-paper border border-line rounded-2xl p-5">
            <h3 className="font-bold text-ink mb-3">Shipping Address</h3>
            <div className="text-sm text-ink leading-relaxed">
              <p className="font-medium">{order.deliveryAddress?.name}</p>
              <p className="text-muted mt-1">
                {order.deliveryAddress?.addressLine1}, {order.deliveryAddress?.addressLine2}<br />
                {order.deliveryAddress?.city}, {order.deliveryAddress?.state} - {order.deliveryAddress?.pincode}
              </p>
              <p className="text-muted mt-2">Phone: +91 {order.deliveryAddress?.mobile}</p>
            </div>
          </div>

          {/* Price Summary */}
          <div className="bg-paper border border-line rounded-2xl p-5">
            <h3 className="font-bold text-ink mb-4">Payment Summary</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted">Item Total</span>
                <span className="font-medium text-ink">{formatPrice(order.subtotal)}</span>
              </div>
              {(order.offerDiscount > 0 || order.couponDiscount > 0 || order.discount > 0) && (
                <div className="flex justify-between text-emerald-600">
                  <span>Discount</span>
                  <span className="font-medium">-{formatPrice((order.offerDiscount || 0) + (order.couponDiscount || 0) + (order.discount || 0))}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted">Delivery</span>
                <span className="font-medium text-ink">{order.deliveryCharge === 0 ? 'Free' : formatPrice(order.deliveryCharge)}</span>
              </div>
              
              <div className="pt-3 mt-3 border-t border-dashed border-line flex flex-col gap-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted">Taxable value</span>
                  <span className="text-muted">₹{((order.subtotal - (order.couponDiscount || 0)) / 1.05).toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">CGST (2.5%)</span>
                  <span className="text-muted">₹{(((order.subtotal - (order.couponDiscount || 0)) - ((order.subtotal - (order.couponDiscount || 0)) / 1.05)) / 2).toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">SGST (2.5%)</span>
                  <span className="text-muted">₹{(((order.subtotal - (order.couponDiscount || 0)) - ((order.subtotal - (order.couponDiscount || 0)) / 1.05)) / 2).toFixed(2)}</span>
                </div>
              </div>

              <div className="pt-3 mt-3 border-t border-dashed border-line flex justify-between">
                <span className="font-bold text-ink">Grand Total</span>
                <span className="font-bold text-lg text-ink">{formatPrice(order.total)}</span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="space-y-3">
            <button 
              onClick={handleReorder}
              className="w-full py-3.5 bg-ink text-paper rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-ink/90 transition-colors"
            >
              <ShoppingBag size={18} />
              Reorder Items
            </button>
            
            <button 
              onClick={handleDownloadInvoice}
              className="w-full py-3.5 bg-paper border border-line text-ink rounded-xl font-bold flex items-center justify-center gap-2 hover:border-ink transition-colors"
            >
              <FileText size={18} />
              Download Invoice
            </button>

            {/* Contextual Actions based on Status */}
            {(order.status === 'pending' || order.status === 'confirmed') && (
              <button 
                onClick={() => setCancelModalOpen(true)}
                disabled={actionLoading}
                className="w-full py-3.5 text-rose-600 bg-rose-50 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-rose-100 transition-colors disabled:opacity-50"
              >
                <XCircle size={18} />
                Cancel Order
              </button>
            )}

            {order.status === 'delivered' && (
              <button 
                onClick={() => handleStatusAction('returned', 'Return request submitted')}
                disabled={actionLoading}
                className="w-full py-3.5 text-amber-600 bg-amber-50 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-amber-100 transition-colors disabled:opacity-50"
              >
                <RotateCcw size={18} />
                Request Return
              </button>
            )}
            
            {order.status === 'returned' && (
              <button 
                onClick={() => handleStatusAction('refunded', 'Refund initiated')}
                disabled={actionLoading}
                className="w-full py-3.5 text-blue-600 bg-blue-50 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-blue-100 transition-colors disabled:opacity-50"
              >
                <RefreshCw size={18} />
                Request Refund
              </button>
            )}
          </div>

        </div>
      </div>

      <ReviewModal 
        isOpen={!!reviewProduct}
        onClose={() => setReviewProduct(null)}
        product={reviewProduct}
        onReviewSubmitted={() => {
          // Optionally, we could refresh the product reviews or show a toast
        }}
      />
      <ConfirmModal 
        isOpen={cancelModalOpen}
        title="Cancel Order"
        message="Please let us know why you are cancelling this order."
        isPrompt={true}
        promptPlaceholder="Reason for cancellation"
        onConfirm={handleCancelOrder}
        onCancel={() => setCancelModalOpen(false)}
        confirmText="Cancel Order"
      />
    </div>
  );
}

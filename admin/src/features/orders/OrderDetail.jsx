import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Package, MapPin, CreditCard, User, Phone, Mail, Printer, Truck,
  MessageSquare, ArrowLeft, ArrowRight, RotateCcw, X, Clock, Copy,
  ChevronRight, CheckCircle, IndianRupee, Calendar, ShoppingBag,
  ExternalLink, Hash, Banknote, FileText,
} from 'lucide-react';
import apiClient from '../../lib/apiClient';
import toast from 'react-hot-toast';
import { generateInvoicePdf } from '../../lib/generateInvoicePdf';
import { useConfirm } from '../../context/ConfirmContext';
import { usePermissions } from '../../hooks/usePermissions';
import StatusTimeline from '../../components/ui/StatusTimeline';
import NoImage from '../../components/ui/NoImage';

const inr = (n) => `\u20B9${Number(n ?? 0).toLocaleString('en-IN')}`;

const ORDER_STEPS = [
  { key: 'pending', label: 'Order Placed', icon: ShoppingBag },
  { key: 'confirmed', label: 'Confirmed', icon: CheckCircle },
  { key: 'packed', label: 'Packed', icon: Package },
  { key: 'outForDelivery', label: 'Out for Delivery', icon: Truck },
  { key: 'delivered', label: 'Delivered', icon: CheckCircle },
];

const NEXT_STATUS = {
  pending: 'confirmed', confirmed: 'packed', packed: 'outForDelivery', outForDelivery: 'delivered',
};
const PREV_STATUS = {
  confirmed: 'pending', packed: 'confirmed', outForDelivery: 'packed', delivered: 'outForDelivery',
};

const STATUS_GRADIENT = {
  pending:        'from-[#3D3229] to-[#4A3F35]',
  confirmed:      'from-[#3D3229] to-[#4A3F35]',
  packed:         'from-[#3D3229] to-[#4A3F35]',
  outForDelivery: 'from-[#3D3229] to-[#4A3F35]',
  delivered:      'from-[#2E3A2E] to-[#3A4538]',
  cancelled:      'from-[#3D2929] to-[#4A3535]',
  returned:       'from-[#3D3229] to-[#4A3F35]',
  refunded:       'from-[#3D3229] to-[#4A3F35]',
};

const STATUS_LABEL = {
  pending: 'Pending', confirmed: 'Confirmed', packed: 'Packed',
  outForDelivery: 'Out for Delivery', delivered: 'Delivered',
  cancelled: 'Cancelled', returned: 'Returned', refunded: 'Refunded',
};

function copyToClipboard(text) {
  navigator.clipboard.writeText(text);
  toast.success('Copied!', { duration: 1500 });
}

const formatDateTime = (d) =>
  d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '\u2014';

const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' }) : '\u2014';

export default function OrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const { can } = usePermissions();
  const canUpdate = can('orders', 'update');
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deliveryPartners, setDeliveryPartners] = useState([]);

  const fetchOrder = async () => {
    try {
      const res = await apiClient.get(`/orders/${id}`);
      setOrder(res.data);
    } catch (err) {
      toast.error('Failed to load order');
      navigate('/orders');
    } finally {
      setLoading(false);
    }
  };

  const fetchDeliveryPartners = async () => {
    if (!canUpdate && !can('logistics', 'read')) return;
    try {
      const res = await apiClient.get('/users/delivery-partners', { limit: 100 });
      setDeliveryPartners(res.data?.filter(p => p.status === 'active') || []);
    } catch (err) {}
  };

  useEffect(() => {
    fetchOrder();
    fetchDeliveryPartners();
  }, [id, canUpdate]);

  const updateStatus = async (status) => {
    if (status === 'outForDelivery' && !order.deliveryAgent) {
      return assignAgent(status);
    }
    const isConfirmed = await confirm({ title: 'Confirm Status Change', message: `Mark this order as "${status}"?`, confirmText: 'Yes, update', confirmStyle: 'btn-primary' });
    if (!isConfirmed) return;
    try {
      await apiClient.patch(`/orders/${id}/status`, { status });
      toast.success(`Order ${status}`);
      fetchOrder();
    } catch (err) { toast.error(err.message); }
  };

  const revertStatus = async (status) => {
    const isConfirmed = await confirm({ title: 'Revert Status', message: `Revert to "${status}"? Customer will receive a correction email.`, confirmText: 'Yes, revert', confirmStyle: 'btn-warning' });
    if (!isConfirmed) return;
    try {
      await apiClient.patch(`/orders/${id}/revert-status`, { status });
      toast.success(`Reverted to ${status}`);
      fetchOrder();
    } catch (err) { toast.error(err.message); }
  };

  const cancelOrder = async () => {
    const reason = await confirm({ title: 'Cancel Order', message: 'Reason for cancellation:', isPrompt: true, promptPlaceholder: 'Cancellation reason...', confirmText: 'Cancel Order', confirmStyle: 'btn-danger' });
    if (!reason) return;
    try {
      await apiClient.patch(`/orders/${id}/admin-cancel`, { reason });
      toast.success('Order cancelled');
      fetchOrder();
    } catch (err) { toast.error(err.message); }
  };

  const assignAgent = async (autoUpdateStatus = null) => {
    let options = deliveryPartners.map(p => ({ label: `${p.name} (${p.mobile || p.email})`, value: (p.id || p._id) }));
    options.push({ label: '— Manual Entry —', value: 'manual' });
    let agentId = await confirm({ title: 'Assign Delivery Agent', message: 'Select a delivery partner:', isPrompt: true, promptType: 'select', promptOptions: options, confirmText: 'Continue', confirmStyle: 'btn-primary' });
    if (!agentId) return;
    let agentName = '';
    if (agentId === 'manual') {
      agentName = await confirm({ title: 'Manual Entry', message: 'Enter agent name:', isPrompt: true, promptType: 'text', promptPlaceholder: 'Agent Name...', confirmText: 'Assign', confirmStyle: 'btn-primary' });
      if (!agentName) return;
    } else {
      agentName = deliveryPartners.find(p => (p.id || p._id) === agentId)?.name || agentId;
    }
    try {
      await apiClient.patch(`/orders/${id}/delivery-agent`, { deliveryAgent: agentName });
      if (autoUpdateStatus) {
        await apiClient.patch(`/orders/${id}/status`, { status: autoUpdateStatus });
        toast.success(`Agent assigned & order marked as ${autoUpdateStatus}`);
      } else {
        toast.success('Agent assigned');
      }
      fetchOrder();
    } catch (err) { toast.error(err.message); }
  };

  const printInvoice = () => {
    navigate(`/orders/${id}/packing-slip`);
  };

  /* ── Loading skeleton ── */
  if (loading) {
    return (
      <div className="max-w-6xl mx-auto space-y-6 animate-pulse">
        <div className="h-44 rounded-2xl bg-line/40" />
        <div className="grid grid-cols-3 gap-4">
          {[1,2,3].map(i => <div key={i} className="h-24 rounded-xl bg-line/40" />)}
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-2 h-64 rounded-xl bg-line/40" />
          <div className="h-64 rounded-xl bg-line/40" />
        </div>
      </div>
    );
  }
  if (!order) return null;

  const statusSteps = ORDER_STEPS.map(step => {
    const historyEntry = order.statusHistory?.find(h => h.status === step.key) || order.timeline?.find(h => h.status === step.key);
    return { ...step, date: historyEntry?.timestamp || historyEntry?.date || historyEntry?.createdAt || null };
  });

  if (order.status === 'cancelled') {
    const cancelEntry = order.statusHistory?.find(h => h.status === 'cancelled') || order.timeline?.find(h => h.status === 'cancelled');
    statusSteps.push({ key: 'cancelled', label: 'Cancelled', date: cancelEntry?.timestamp || cancelEntry?.date || cancelEntry?.createdAt || null });
  }

  const grad = STATUS_GRADIENT[order.status] || STATUS_GRADIENT.pending;
  const itemCount = order.items?.length || 0;

  return (
    <div className="max-w-6xl mx-auto space-y-6">

      {/* \u2550\u2550\u2550 HERO BANNER \u2550\u2550\u2550 */}
      <div className="relative overflow-hidden rounded-2xl shadow-lg">
        <div className={`absolute inset-0 bg-gradient-to-r ${grad}`} />
        <div className="absolute inset-0" style={{
          backgroundImage: 'radial-gradient(circle at 15% 50%, rgba(255,255,255,0.12) 0%, transparent 50%), radial-gradient(circle at 85% 20%, rgba(255,255,255,0.08) 0%, transparent 50%)',
        }} />
        <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-white/10 blur-sm" />
        <div className="absolute -right-4 bottom-0 w-32 h-32 rounded-full bg-white/5" />

        <div className="relative z-10 px-6 sm:px-8 py-6 sm:py-8">
          {/* Top row */}
          <div className="flex items-center justify-between mb-5">
            <Link to="/orders" className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white/90 text-sm font-medium transition-all duration-200">
              <ArrowLeft size={16} />
              <span className="hidden sm:inline">Orders</span>
            </Link>
            <div className="flex items-center gap-2 flex-wrap justify-end">
              {canUpdate && PREV_STATUS[order.status] && (
                <button onClick={() => revertStatus(PREV_STATUS[order.status])} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white text-sm font-medium transition-all duration-200">
                  <RotateCcw size={15} /> <span className="hidden sm:inline">Revert</span>
                </button>
              )}
              {canUpdate && ['pending', 'confirmed', 'packed'].includes(order.status) && (
                <button onClick={cancelOrder} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-500/30 hover:bg-red-500/50 backdrop-blur-sm text-white text-sm font-medium transition-all duration-200">
                  <X size={15} /> <span className="hidden sm:inline">Cancel</span>
                </button>
              )}
              {canUpdate && ['packed', 'outForDelivery'].includes(order.status) && (
                <button onClick={() => assignAgent()} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white text-sm font-medium transition-all duration-200">
                  <Truck size={15} /> <span className="hidden sm:inline">Assign Agent</span>
                </button>
              )}
              <button onClick={() => {
                try {
                  generateInvoicePdf(order);
                  toast.success('Tax Invoice PDF downloaded!');
                } catch (err) {
                  toast.error('Failed to generate invoice');
                }
              }} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white text-sm font-medium transition-all duration-200">
                <FileText size={15} /> <span className="hidden sm:inline">Tax Invoice</span>
              </button>
              <button onClick={printInvoice} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white text-sm font-medium transition-all duration-200">
                <Printer size={15} /> <span className="hidden sm:inline">Packing Slip</span>
              </button>
              {canUpdate && NEXT_STATUS[order.status] && (
                <button onClick={() => updateStatus(NEXT_STATUS[order.status])} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white text-ink text-sm font-bold shadow-md hover:shadow-lg transition-all duration-200">
                  Mark {STATUS_LABEL[NEXT_STATUS[order.status]] || NEXT_STATUS[order.status]} <ArrowRight size={15} />
                </button>
              )}
            </div>
          </div>

          {/* Order Info */}
          <div className="flex flex-col sm:flex-row sm:items-end gap-5">
            <div className="relative">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white/20 backdrop-blur-sm grid place-items-center text-white shadow-lg border-2 border-white/20">
                <Package size={36} />
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2.5 mb-1.5">
                <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight font-mono">{order.orderId}</h1>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/90 text-ink capitalize">
                  {STATUS_LABEL[order.status] || order.status}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-white/70 text-sm">
                <span className="flex items-center gap-1.5">
                  <Calendar size={14} /> {formatDateTime(order.createdAt)}
                </span>
                <span className="flex items-center gap-1.5">
                  <ShoppingBag size={14} /> {itemCount} items
                </span>
                <span className="flex items-center gap-1.5">
                  <IndianRupee size={14} /> {inr(order.total)}
                </span>
              </div>
            </div>
            {/* Copy Order ID */}
            <button
              onClick={() => copyToClipboard(order.orderId)}
              className="hidden md:inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white text-sm font-medium transition-all duration-200"
            >
              <Copy size={14} /> Copy ID
            </button>
          </div>
        </div>
      </div>

      {/* \u2550\u2550\u2550 QUICK STATS \u2550\u2550\u2550 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          { label: 'Items', value: `${itemCount}`, icon: ShoppingBag, sub: `${itemCount} product${itemCount !== 1 ? 's' : ''}` },
          { label: 'Order Total', value: inr(order.total), icon: IndianRupee, sub: order.paymentMethod?.toUpperCase() || 'COD' },
          { label: 'Payment', value: order.paymentStatus || 'pending', icon: CreditCard, sub: order.paidAt ? `Paid ${formatDate(order.paidAt)}` : 'Awaiting payment', capitalize: true },
          { label: 'Delivery', value: order.deliveryAgent || 'Unassigned', icon: Truck, sub: order.deliveredAt ? `Delivered ${formatDate(order.deliveredAt)}` : order.expectedDeliveryDate ? `Expected ${formatDate(order.expectedDeliveryDate)}` : 'Pending' },
        ].map(stat => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="card !p-4 sm:!p-5 group hover:shadow-md hover:-translate-y-0.5 transition-all duration-300">
              <div className="flex items-center gap-2 mb-3">
                <span className="w-9 h-9 rounded-xl bg-surface-2 grid place-items-center text-muted">
                  <Icon size={17} />
                </span>
                <span className="text-[11px] uppercase tracking-wider text-muted font-bold">{stat.label}</span>
              </div>
              <div className={`text-xl sm:text-2xl font-bold text-ink tnum leading-none ${stat.capitalize ? 'capitalize' : ''}`}>{stat.value}</div>
              <div className="text-[11px] text-muted mt-1.5">{stat.sub}</div>
            </div>
          );
        })}
      </div>

      {/* \u2550\u2550\u2550 MAIN CONTENT \u2550\u2550\u2550 */}
      <div className="grid md:grid-cols-3 gap-4 sm:gap-6">

        {/* ─── Left Column ─── */}
        <div className="md:col-span-2 space-y-4 sm:space-y-5">

          {/* Order Pipeline */}
          <div className="card">
            <h3 className="text-sm font-bold text-ink flex items-center gap-2 mb-6">
              <span className="w-1.5 h-5 rounded-full bg-line-strong" />
              Order Pipeline
            </h3>
            <StatusTimeline steps={statusSteps} currentStep={order.status} />
          </div>

          {/* Items List */}
          <div className="card p-0 overflow-hidden">
            <div className="px-5 py-4 border-b border-line flex items-center justify-between">
              <h3 className="text-sm font-bold text-ink flex items-center gap-2">
                <span className="w-1.5 h-5 rounded-full bg-line-strong" />
                Items
                <span className="ml-1 px-2 py-0.5 rounded-full bg-surface-2 text-muted text-[11px] font-bold">{itemCount}</span>
              </h3>
            </div>

            <div className="divide-y divide-line">
              {(order.items || []).map((item) => (
                <div key={(item.id || item._id) || item.id} className="flex items-center gap-4 px-5 py-3.5 group/row hover:bg-surface-2/50 transition-colors">
                  {/* Product Image */}
                  <div className="w-14 h-14 rounded-xl bg-surface-2 border border-line overflow-hidden shrink-0">
                    {(item.image || item.productInfo?.thumbnail) ? (
                      <img src={item.image || item.productInfo?.thumbnail} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <NoImage icon={Package} iconSize={20} label="" className="w-full h-full" />
                    )}
                  </div>
                  {/* Details */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-ink truncate">{item.name || item.productInfo?.name || '\u2014'}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      {item.variantName && (
                        <span className="text-[11px] text-muted bg-surface-2 px-1.5 py-0.5 rounded">{item.variantName}</span>
                      )}
                      {item.sku && (
                        <span className="text-[11px] text-muted">SKU: {item.sku}</span>
                      )}
                    </div>
                  </div>
                  {/* Price */}
                  <div className="text-right shrink-0">
                    <div className="text-sm font-bold text-ink tnum">{inr(item.price)} <span className="text-muted font-normal">× {item.quantity}</span></div>
                    <div className="text-xs text-muted mt-0.5 tnum">{inr(item.price * item.quantity)}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Notes */}
          {(order.customerNote || order.notes) && (
            <div className="card">
              <h3 className="text-sm font-bold text-ink flex items-center gap-2 mb-3">
                <span className="w-1.5 h-5 rounded-full bg-line-strong" />
                Customer Note
              </h3>
              <p className="text-sm text-ink-2 leading-relaxed bg-surface-2 p-4 rounded-xl">{order.customerNote || order.notes}</p>
            </div>
          )}

          {(order.cancellationReason || order.cancelReason) && (
            <div className="card border-amber-600/20 bg-amber-50/20">
              <h3 className="text-sm font-bold text-amber-800 flex items-center gap-2 mb-3">
                <span className="w-1.5 h-5 rounded-full bg-line-strong" />
                Cancellation Reason
              </h3>
              <p className="text-sm text-ink-2 leading-relaxed">{order.cancellationReason || order.cancelReason}</p>
            </div>
          )}
        </div>

        {/* ─── Right Column ─── */}
        <div className="space-y-4 sm:space-y-5">

          {/* Customer Profile */}
          <div className="card">
            <h3 className="text-sm font-bold text-ink flex items-center gap-2 mb-4">
              <span className="w-1.5 h-5 rounded-full bg-line-strong" />
              Customer Profile
            </h3>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-xl bg-surface-2 grid place-items-center text-muted font-bold text-lg shrink-0">
                {order.user?.name?.[0]?.toUpperCase() || '?'}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-ink truncate">{order.user?.name || '\u2014'}</p>
                <p className="text-xs text-muted">Customer</p>
              </div>
              {order.user && (
                <Link
                  to={`/customers/${order.userId}`}
                  className="w-8 h-8 rounded-lg bg-surface-2 hover:bg-surface-3 grid place-items-center text-muted hover:text-ink transition-colors"
                  title="View Customer"
                >
                  <ExternalLink size={14} />
                </Link>
              )}
            </div>
            <div className="space-y-3">
              {[
                { icon: Mail, value: order.user?.email },
                { icon: Phone, value: order.user?.mobile },
              ].filter(i => i.value).map(item => {
                const Ic = item.icon;
                return (
                  <div key={item.value} className="flex items-center gap-3 group/item">
                    <div className="w-8 h-8 rounded-lg bg-surface-2 grid place-items-center text-muted group-hover/item:bg-surface-3 group-hover/item:text-ink transition-colors">
                      <Ic size={14} />
                    </div>
                    <span className="text-sm text-ink truncate flex-1">{item.value}</span>
                    <button
                      onClick={() => copyToClipboard(item.value)}
                      className="opacity-0 group-hover/item:opacity-100 w-7 h-7 rounded-lg bg-surface-2 hover:bg-surface-3 grid place-items-center text-muted transition-all duration-200"
                    >
                      <Copy size={12} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Delivery Address */}
          {order.deliveryAddress && (
            <div className="card">
              <h3 className="text-sm font-bold text-ink flex items-center gap-2 mb-3">
                <span className="w-1.5 h-5 rounded-full bg-amber-600/50" />
                Delivery Address
              </h3>
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-surface-2 grid place-items-center text-muted shrink-0 mt-0.5">
                  <MapPin size={16} />
                </div>
                <div className="text-sm text-ink-2 leading-relaxed">
                  {order.deliveryAddress.name && <p className="font-semibold text-ink mb-0.5">{order.deliveryAddress.name}</p>}
                  <p>{order.deliveryAddress.addressLine1 || order.deliveryAddress.line1}</p>
                  {(order.deliveryAddress.addressLine2 || order.deliveryAddress.line2) && <p>{order.deliveryAddress.addressLine2 || order.deliveryAddress.line2}</p>}
                  <p className="text-muted">{order.deliveryAddress.city}, {order.deliveryAddress.state} {order.deliveryAddress.pincode}</p>
                  {order.deliveryAddress.mobile && (
                    <p className="flex items-center gap-1 mt-1.5 text-xs text-muted"><Phone size={11} /> {order.deliveryAddress.mobile}</p>
                  )}
                </div>
              </div>
              {order.deliveryAgent && (
                <div className="mt-4 pt-3 border-t border-line">
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-surface-2">
                    <div className="w-9 h-9 rounded-lg bg-surface-3 grid place-items-center text-muted shrink-0">
                      <Truck size={16} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] text-muted uppercase tracking-wider font-semibold">Delivery Agent</p>
                      <p className="text-sm font-medium text-ink truncate">{order.deliveryAgent}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Payment Summary */}
          <div className="card">
            <h3 className="text-sm font-bold text-ink flex items-center gap-2 mb-4">
              <span className="w-1.5 h-5 rounded-full bg-line-strong" />
              Payment Summary
            </h3>
            <div className="space-y-2.5">
              {[
                { label: 'Subtotal', value: inr(order.subtotal || order.total) },
                order.deliveryCharge > 0 && { label: 'Delivery', value: inr(order.deliveryCharge) },
                order.discount > 0 && { label: 'Discount', value: `-${inr(order.discount)}`, isGreen: true },
                order.couponDiscount > 0 && { label: `Coupon (${order.couponCode})`, value: `-${inr(order.couponDiscount)}`, isGreen: true },
                order.offerDiscount > 0 && { label: 'Offer Discount', value: `-${inr(order.offerDiscount)}`, isGreen: true },
                order.tax > 0 && { label: 'Tax', value: inr(order.tax) },
              ].filter(Boolean).map(row => (
                <div key={row.label} className="flex justify-between items-center text-sm">
                  <span className="text-muted">{row.label}</span>
                  <span className={`tnum font-medium ${row.isGreen ? 'text-ok' : 'text-ink'}`}>{row.value}</span>
                </div>
              ))}
              <div className="flex justify-between items-center pt-3 mt-1 border-t border-line">
                <span className="text-base font-bold text-ink">Total Amount</span>
                <span className="text-lg font-bold text-ink tnum">{inr(order.total)}</span>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-line space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted flex items-center gap-1.5"><Banknote size={14} /> Method</span>
                <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-surface-2 text-ink uppercase tracking-wider">{order.paymentMethod}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted flex items-center gap-1.5"><CheckCircle size={14} /> Status</span>
                <span className={`badge text-xs ${order.paymentStatus === 'paid' ? 'badge-success' : order.paymentStatus === 'refunded' ? 'badge-warning' : 'badge-gray'}`}>
                  {order.paymentStatus}
                </span>
              </div>
            </div>
          </div>

          {/* Delivery Slot */}
          {order.deliverySlot && (
            <div className="card !p-3">
              <div className="flex items-center gap-3 px-3 py-2.5">
                <span className="w-8 h-8 rounded-lg bg-surface-2 grid place-items-center text-muted">
                  <Clock size={15} />
                </span>
                <div className="flex-1">
                  <p className="text-[11px] text-muted uppercase tracking-wider font-semibold">Delivery Slot</p>
                  <p className="text-sm font-medium text-ink">{order.deliverySlot.label}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

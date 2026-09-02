import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Printer, ShoppingCart, Leaf, MapPin, ClipboardList, 
  PackageSearch, Info, ShieldCheck, Truck, Headphones, 
  Phone, Mail, MessageCircle, QrCode, FileText 
} from 'lucide-react';
import apiClient from '../../lib/apiClient';
import toast from 'react-hot-toast';
import { generateInvoicePdf } from '../../lib/generateInvoicePdf';

export default function PackingSlip() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        const res = await apiClient.get(`/orders/${id}`);
        setOrder(res.data);
      } catch (err) {
        toast.error('Failed to load order for packing slip');
        navigate('/orders');
      } finally {
        setLoading(false);
      }
    };
    fetchOrder();
  }, [id, navigate]);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadInvoice = () => {
    if (!order) return;
    try {
      generateInvoicePdf(order);
      toast.success('Tax invoice PDF downloaded!');
    } catch (err) {
      console.error(err);
      toast.error('Failed to generate invoice');
    }
  };

  if (loading) return <div className="py-20 grid place-items-center"><span className="spinner spinner-lg text-emerald-700" /></div>;
  if (!order) return null;

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const deliveryAddr = order.deliveryAddress || order.shippingAddress || {};
  const customerName = deliveryAddr.name || order.user?.name || 'Valued Customer';
  const fullAddress = [
    deliveryAddr.addressLine1 || deliveryAddr.line1,
    deliveryAddr.addressLine2 || deliveryAddr.line2,
    deliveryAddr.landmark ? `Near ${deliveryAddr.landmark}` : null
  ].filter(Boolean).join(', ');

  const cityStatePin = [
    deliveryAddr.city,
    deliveryAddr.state
  ].filter(Boolean).join(', ') + (deliveryAddr.pincode ? ` - ${deliveryAddr.pincode}` : '');

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans text-slate-800">
      {/* Non-printable Action Bar */}
      <div className="print:hidden bg-white shadow-sm border-b border-slate-200 px-6 py-4 flex justify-between items-center sticky top-0 z-10">
        <button onClick={() => navigate(-1)} className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg flex items-center gap-2 font-medium transition-colors">
          <ArrowLeft size={16} /> Back
        </button>
        <span className="font-semibold text-slate-800 hidden sm:block">Order Dispatch & Packing Slip</span>
        <div className="flex items-center gap-3">
          <button onClick={handleDownloadInvoice} className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg flex items-center gap-2 font-medium shadow-sm transition-colors text-sm">
            <FileText size={16} /> Download Tax Invoice PDF
          </button>
          <button onClick={handlePrint} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center gap-2 font-medium shadow-sm transition-colors text-sm">
            <Printer size={16} /> Print Packing Slip
          </button>
        </div>
      </div>

      {/* Printable Area - A4 Size Wrapper */}
      <div className="flex-1 flex justify-center p-4 print:p-0 print:block">
        <div className="bg-white w-full max-w-[820px] shadow-lg print:shadow-none print:w-full print:max-w-none p-10 print:p-8 rounded-xl print:rounded-none">
          
          {/* Header Section */}
          <div className="flex justify-between items-start mb-8 border-b border-slate-200 pb-6">
            <div>
              <img src="/logo.png" alt="GroceryHub" className="h-10 object-contain mb-2" />
              <p className="text-xs text-slate-500 font-medium">GroceryHub Retail Pvt Ltd · Instant Dispatch Hub</p>
            </div>

            <div className="text-right">
              <span className="inline-block px-3 py-1 bg-slate-900 text-white text-xs font-bold rounded-md tracking-wider uppercase mb-1">
                PACKING & DISPATCH SLIP
              </span>
              <p className="text-base font-mono font-bold text-slate-900">{order.orderId || `#${order.id}`}</p>
              <p className="text-xs text-slate-500">{formatDate(order.createdAt)}</p>
            </div>
          </div>

          {/* Details Section */}
          <div className="grid grid-cols-2 gap-6 mb-8">
            {/* Ship To */}
            <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
              <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">Delivery Address</h3>
              <p className="font-bold text-slate-900 text-sm">{customerName}</p>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                {fullAddress || 'Address on file'}<br />
                {cityStatePin}
              </p>
              <p className="text-xs text-slate-700 font-medium mt-2">
                Phone: +91 {deliveryAddr.mobile || order.user?.mobile || 'N/A'}
              </p>
            </div>

            {/* Order Info */}
            <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 space-y-1.5 text-xs">
              <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">Dispatch Meta</h3>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment:</span>
                <span className="font-semibold text-slate-800 capitalize">{order.paymentMethod || 'Online'} ({order.paymentStatus || 'Paid'})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Order Status:</span>
                <span className="font-semibold text-slate-800 capitalize">{order.status}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Total Items:</span>
                <span className="font-bold text-slate-900">{order.items?.length || 0} Products</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Delivery Slot:</span>
                <span className="font-semibold text-emerald-700">{order.slot_label || order.deliverySlot?.label || 'Instant Express (15-30m)'}</span>
              </div>
            </div>
          </div>

          {/* Items Table */}
          <div className="mb-8 overflow-hidden rounded-lg border border-slate-200">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-900 text-white">
                  <th className="py-2.5 px-3 text-left font-bold w-10">#</th>
                  <th className="py-2.5 px-3 text-left font-bold">Item Description & Variant</th>
                  <th className="py-2.5 px-3 text-center font-bold w-20">Qty</th>
                  <th className="py-2.5 px-3 text-right font-bold w-24">Unit Price</th>
                  <th className="py-2.5 px-3 text-right font-bold w-28">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {order.items?.map((item, idx) => (
                  <tr key={idx} className={idx % 2 === 1 ? 'bg-slate-50/50' : 'bg-white'}>
                    <td className="py-3 px-3 text-slate-400 font-mono">{idx + 1}</td>
                    <td className="py-3 px-3">
                      <p className="font-semibold text-slate-900">{item.name || item.product?.name || 'Product'}</p>
                      {item.variantName && <p className="text-[11px] text-slate-500 mt-0.5">{item.variantName}</p>}
                    </td>
                    <td className="py-3 px-3 text-center font-bold text-slate-900 text-sm">{item.quantity}</td>
                    <td className="py-3 px-3 text-right text-slate-600 font-mono">Rs. {Number(item.price || 0).toFixed(2)}</td>
                    <td className="py-3 px-3 text-right font-bold text-slate-900 font-mono">Rs. {(Number(item.price || 0) * (item.quantity || 1)).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals Summary */}
          <div className="flex justify-end mb-8">
            <div className="w-64 space-y-1.5 text-xs bg-slate-50 p-4 rounded-lg border border-slate-200">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal:</span>
                <span className="font-mono">Rs. {Number(order.subtotal || order.total).toFixed(2)}</span>
              </div>
              {Number(order.discount || 0) > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Discount:</span>
                  <span className="font-mono">-Rs. {Number(order.discount).toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Delivery:</span>
                <span>{order.deliveryCharge === 0 ? 'FREE' : `Rs. ${Number(order.deliveryCharge).toFixed(2)}`}</span>
              </div>
              <div className="border-t border-slate-300 pt-2 flex justify-between font-bold text-slate-900 text-sm">
                <span>Total Amount:</span>
                <span className="font-mono">Rs. {Number(order.total).toFixed(2)}</span>
              </div>
            </div>
          </div>
          
          <div className="border-t border-slate-200 pt-6 text-center text-xs text-slate-400">
            <p>Quality checked and packaged with care by GroceryHub Fulfillment Operations.</p>
            <p className="mt-1">For support, contact <span className="text-slate-600 font-medium">support@groceryhub.in</span> · 1800-123-4567</p>
          </div>

        </div>
      </div>
    </div>
  );
}

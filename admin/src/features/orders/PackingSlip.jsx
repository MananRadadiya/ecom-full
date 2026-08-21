import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Printer, ShoppingCart, Leaf, MapPin, ClipboardList, 
  PackageSearch, Info, ShieldCheck, Truck, Headphones, 
  Phone, Mail, MessageCircle, QrCode 
} from 'lucide-react';
import apiClient from '../../lib/apiClient';
import toast from 'react-hot-toast';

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

  if (loading) return <div className="py-20 grid place-items-center"><span className="spinner spinner-lg text-green-700" /></div>;
  if (!order) return null;

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });
  };

  const getShipDate = (dateStr) => {
    const d = new Date(dateStr);
    d.setDate(d.getDate() + 1); // Mock ship date is next day
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col font-sans text-gray-800">
      {/* Non-printable Action Bar */}
      <div className="print:hidden bg-white shadow-sm border-b border-gray-200 px-6 py-4 flex justify-between items-center sticky top-0 z-10">
        <button onClick={() => navigate(-1)} className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg flex items-center gap-2 font-medium transition-colors">
          <ArrowLeft size={16} /> Back
        </button>
        <span className="font-semibold text-gray-800 hidden sm:block">Packing Slip Preview</span>
        <button onClick={handlePrint} className="px-5 py-2 bg-green-800 hover:bg-green-900 text-white rounded-lg flex items-center gap-2 font-medium shadow-sm transition-colors">
          <Printer size={16} /> Print Packing Slip
        </button>
      </div>

      {/* Printable Area - A4 Size Wrapper */}
      <div className="flex-1 flex justify-center p-4 print:p-0 print:block">
        <div className="bg-white w-full max-w-[800px] shadow-lg print:shadow-none print:w-full print:max-w-none p-10 print:p-8">
          
          {/* Header Section */}
          <div className="flex justify-between items-center mb-10 border-b border-gray-200 pb-6">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="relative">
                <ShoppingCart size={32} className="text-gray-800" strokeWidth={1.5} />
                <Leaf size={16} className="text-green-600 absolute -top-1 -right-1 fill-green-600" />
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-gray-900 leading-none">GROCERY<span className="text-green-700">HUB</span></h1>
              </div>
            </div>

            <div className="text-right">
              <h2 className="text-2xl font-bold text-gray-800 tracking-tight">PACKING SLIP</h2>
              <p className="text-sm text-gray-500 mt-1 font-medium">{order.orderId}</p>
            </div>
          </div>

          {/* Details Section */}
          <div className="grid grid-cols-2 gap-8 mb-10">
            {/* Ship To */}
            <div>
              <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Ship To</h3>
              <p className="font-bold text-gray-900 text-base">{order.user?.name || 'Customer'}</p>
              <p className="text-sm text-gray-600 mt-1">
                {order.deliveryAddress?.line1 || 'Address Line 1'}<br />
                {order.deliveryAddress?.city || 'City'}, {order.deliveryAddress?.state || 'State'} - {order.deliveryAddress?.pincode || '000000'}
              </p>
              <p className="text-sm text-gray-600 mt-1">
                Phone: {order.user?.mobile || 'N/A'}
              </p>
            </div>

            {/* Order Info */}
            <div className="text-right">
              <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Order Details</h3>
              <p className="text-sm text-gray-800"><span className="text-gray-500">Date:</span> {formatDate(order.createdAt)}</p>
              <p className="text-sm text-gray-800 mt-1"><span className="text-gray-500">Payment:</span> {order.paymentMethod || 'Online'}</p>
              <p className="text-sm text-gray-800 mt-1"><span className="text-gray-500">Items:</span> {order.items?.length || 0}</p>
            </div>
          </div>

          {/* Items Table */}
          <div className="mb-10">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b-2 border-gray-200">
                  <th className="py-3 text-left font-bold text-gray-700 w-12">No.</th>
                  <th className="py-3 text-left font-bold text-gray-700">Item Description</th>
                  <th className="py-3 text-center font-bold text-gray-700 w-24">Qty</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {order.items?.map((item, idx) => (
                  <tr key={idx}>
                    <td className="py-4 text-gray-600">{idx + 1}</td>
                    <td className="py-4">
                      <p className="font-semibold text-gray-900">{item.product?.name || 'Product'}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{item.product?.sku || 'SKU-000'}</p>
                    </td>
                    <td className="py-4 text-center font-bold text-gray-900">{item.quantity}</td>
                  </tr>
                ))}
                {(!order.items || order.items.length === 0) && (
                  <tr>
                    <td colSpan="3" className="py-8 text-center text-gray-500">No items found</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          
          <div className="text-center mt-16 text-sm text-gray-500">
            <p>Thank you for shopping with GroceryHub!</p>
          </div>

        </div>
      </div>
    </div>
  );
}

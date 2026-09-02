import { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { RotateCcw, ArrowRight, X, Truck, FileText, Eye, Package, Clock, CheckCircle, XCircle, ShoppingBag, MoreVertical, Search } from 'lucide-react';
import apiClient from '../../lib/apiClient';
import toast from 'react-hot-toast';
import Pagination from '../../components/ui/Pagination';
import Highlight from '../../components/ui/Highlight';
import { useConfirm } from '../../context/ConfirmContext';
import { usePermissions } from '../../hooks/usePermissions';
const STATUS_OPTS = [
  { value: '', label: 'All', icon: null },
  { value: 'pending', label: 'Pending', color: 'text-warn' },
  { value: 'confirmed', label: 'Confirmed', color: 'text-blue-500' },
  { value: 'packed', label: 'Packed', color: 'text-blue-500' },
  { value: 'outForDelivery', label: 'Out for Delivery', color: 'text-purple-500' },
  { value: 'delivered', label: 'Delivered', color: 'text-ok' },
  { value: 'cancelled', label: 'Cancelled', color: 'text-bad' },
];

const STATUS_BADGE = {
  pending:        'badge-warning',
  confirmed:      'badge-info',
  packed:         'badge-info',
  outForDelivery: 'badge-info',
  delivered:      'badge-success',
  cancelled:      'badge-error',
  returned:       'badge-error',
};

const NEXT_STATUS = {
  pending: 'confirmed', confirmed: 'packed', packed: 'outForDelivery', outForDelivery: 'delivered',
};

const PREV_STATUS = {
  confirmed: 'pending', packed: 'confirmed', outForDelivery: 'packed', delivered: 'outForDelivery',
};

// Pipeline icon mapping
const PIPELINE_ICONS = {
  pending: Clock,
  confirmed: CheckCircle,
  packed: Package,
  outForDelivery: Truck,
  delivered: CheckCircle,
  cancelled: XCircle,
};

export default function Orders() {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const { can } = usePermissions();
  const canUpdateOrders = can('orders', 'update');
  const [orders, setOrders] = useState([]);
  const [meta, setMeta] = useState({});
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [deliveryPartners, setDeliveryPartners] = useState([]);
  const [pipeline, setPipeline] = useState({});
  const userId = searchParams.get('userId');

  useEffect(() => {
    const s = searchParams.get('search');
    if (s !== null && s !== search) {
      setSearch(s);
      setPage(1);
    }
  }, [searchParams]);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const params = { page, limit };
      if (statusFilter) params.status = statusFilter;
      if (search) params.search = search;
      if (userId) params.userId = userId;
      const res = await apiClient.get('/orders', params);
      setOrders(res.data || []);
      setMeta(res.meta || {});
    } catch (err) { toast.error(err.message); }
    finally { setLoading(false); }
  };

  const fetchPipeline = async () => {
    try {
      const res = await apiClient.get('/orders/pipeline');
      setPipeline(res.data || {});
    } catch (e) {}
  };

  const fetchDeliveryPartners = async () => {
    if (!canUpdateOrders && !can('logistics', 'read')) return;
    try {
      const res = await apiClient.get('/users/delivery-partners', { limit: 100 });
      setDeliveryPartners(res.data?.filter(p => p.status === 'active') || []);
    } catch (err) {}
  };

  useEffect(() => {
    fetchOrders();
    fetchPipeline();
    fetchDeliveryPartners();
  }, [page, limit, statusFilter, search, userId, canUpdateOrders]);

  const updateStatus = async (orderId, status) => {
    const order = orders.find(o => (o.id || o._id) === orderId);
    if (status === 'outForDelivery' && (!order || !order.deliveryAgent)) {
      return assignAgent(orderId, status);
    }
    const isConfirmed = await confirm({ title: 'Confirm Status Change', message: `Mark this order as "${status}"?`, confirmText: 'Yes, update', confirmStyle: 'btn-primary' });
    if (!isConfirmed) return;
    try {
      await apiClient.patch(`/orders/${orderId}/status`, { status });
      toast.success(`Order ${status}`);
      fetchOrders();
      fetchPipeline();
    } catch (err) { toast.error(err.message); }
  };

  const revertStatus = async (orderId, status) => {
    const isConfirmed = await confirm({ title: 'Revert Status', message: `Revert to "${status}"? Customer will receive a correction email.`, confirmText: 'Yes, revert', confirmStyle: 'btn-warning' });
    if (!isConfirmed) return;
    try {
      await apiClient.patch(`/orders/${orderId}/revert-status`, { status });
      toast.success(`Reverted to ${status}`);
      fetchOrders();
      fetchPipeline();
    } catch (err) { toast.error(err.message); }
  };

  const cancelOrder = async (orderId) => {
    const reason = await confirm({ title: 'Cancel Order', message: 'Reason for cancellation:', isPrompt: true, promptPlaceholder: 'Cancellation reason...', confirmText: 'Cancel Order', confirmStyle: 'btn-danger' });
    if (!reason) return;
    try {
      await apiClient.patch(`/orders/${orderId}/admin-cancel`, { reason });
      toast.success('Order cancelled');
      fetchOrders();
      fetchPipeline();
    } catch (err) { toast.error(err.message); }
  };

  const assignAgent = async (orderId, autoUpdateStatus = null) => {
    let options = deliveryPartners.map(p => ({ label: `${p.name} (${p.mobile || p.email})`, value: p.id || p._id }));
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
      await apiClient.patch(`/orders/${orderId}/delivery-agent`, { deliveryAgent: agentName });
      if (autoUpdateStatus) {
        await apiClient.patch(`/orders/${orderId}/status`, { status: autoUpdateStatus });
        toast.success(`Agent assigned & order marked as ${autoUpdateStatus}`);
      } else {
        toast.success('Agent assigned');
      }
      fetchOrders();
      fetchPipeline();
    } catch (err) { toast.error(err.message); }
  };

  const openDetail = async (order) => {
    navigate(`/orders/${order.id}`);
  };

  // Skeleton
  const SkeletonRow = () => (
    <tr>
      <td><div className="space-y-1"><div className="skeleton h-3.5 w-20" /><div className="skeleton h-2.5 w-16" /></div></td>
      <td><div className="space-y-1"><div className="skeleton h-3.5 w-24" /><div className="skeleton h-2.5 w-28" /></div></td>
      <td><div className="skeleton h-3.5 w-8" /></td>
      <td><div className="skeleton h-3.5 w-14" /></td>
      <td><div className="skeleton h-5 w-12 rounded-md" /></td>
      <td><div className="skeleton h-5 w-16 rounded-md" /></td>
      <td><div className="flex justify-end gap-1"><div className="skeleton w-8 h-8 rounded" /><div className="skeleton w-20 h-8 rounded" /></div></td>
    </tr>
  );

  return (
    <div className="animate-slide-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-4 sm:mb-6">
        <div>
          <h1 className="text-[clamp(1.5rem,2.4vw,2rem)]">Orders</h1>
          <p className="text-sm text-muted mt-1">Manage customer orders and fulfillment.</p>
        </div>
      </div>

      {/* Pipeline Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 mb-4 sm:mb-6">
        {[
          { key: 'pending', label: 'Pending', color: 'text-warn', bg: 'bg-amber-50' },
          { key: 'confirmed', label: 'Confirmed', color: 'text-blue-500', bg: 'bg-blue-50' },
          { key: 'packed', label: 'Packed', color: 'text-indigo-500', bg: 'bg-indigo-50' },
          { key: 'outForDelivery', label: 'In Transit', color: 'text-purple-500', bg: 'bg-purple-50' },
          { key: 'delivered', label: 'Delivered', color: 'text-ok', bg: 'bg-emerald-50' },
          { key: 'cancelled', label: 'Cancelled', color: 'text-bad', bg: 'bg-red-50' },
        ].map((step) => {
          const Icon = PIPELINE_ICONS[step.key];
          const count = pipeline[step.key] || 0;
          const isActive = statusFilter === step.key;
          return (
            <button
              key={step.key}
              onClick={() => { setStatusFilter(isActive ? '' : step.key); setPage(1); }}
              className={`card py-3 px-3 text-center transition-all hover:shadow-subtle cursor-pointer ${isActive ? 'ring-2 ring-accent/30 border-accent/40' : ''}`}
            >
              <div className={`w-8 h-8 rounded-lg ${step.bg} ${step.color} grid place-items-center mx-auto mb-1.5`}>
                <Icon size={16} />
              </div>
              <p className="text-lg font-bold text-ink tnum">{count}</p>
              <p className="text-[10px] text-muted uppercase tracking-wider font-semibold mt-0.5">{step.label}</p>
            </button>
          );
        })}
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col md:flex-row items-center gap-4 mb-6">
        {/* Modern Segmented Status Tabs */}
        <div className="flex bg-paper p-1 rounded-xl shadow-sm border border-line overflow-x-auto max-w-full hide-scrollbar">
          {STATUS_OPTS.map(o => {
            const isActive = statusFilter === o.value;
            return (
              <button
                key={o.value}
                onClick={() => { setStatusFilter(o.value); setPage(1); }}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 whitespace-nowrap border ${isActive ? 'bg-ink text-paper border-ink shadow-md' : 'border-transparent text-muted hover:text-ink hover:bg-surface-2/50'}`}
              >
                {o.label}
              </button>
            );
          })}
        </div>
        
        {/* Search Bar */}
          <form onSubmit={e => { e.preventDefault(); setPage(1); setSearchParams(prev => { if (search) prev.set('search', search); else prev.delete('search'); return prev; }); fetchOrders(); }} className="md:ml-auto w-full md:w-auto relative group">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted group-focus-within:text-accent transition-colors" />
          <input 
            type="search" 
            value={search} 
            onChange={e => setSearch(e.target.value)} 
            placeholder="Search Order ID..." 
            className="form-input w-full md:w-64 pl-10 pr-4 py-2 bg-paper border border-line shadow-sm rounded-xl text-sm transition-all focus:border-accent" 
          />
        </form>
      </div>

      {/* Table */}
      <div className="card !p-0 overflow-hidden">
       <div className="overflow-auto max-h-[calc(100vh-240px)] custom-scrollbar">
        {loading ? (
          <table className="data-table">
            <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th><th className="text-right">Actions</th></tr></thead>
            <tbody>{Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} />)}</tbody>
          </table>
        ) : orders.length === 0 ? (
          <div className="empty-state py-16">
            <div className="w-16 h-16 rounded-2xl bg-surface-3 grid place-items-center text-line-strong mb-4">
              <ShoppingBag size={28} />
            </div>
            <div className="empty-state-title">No orders found</div>
            <p className="empty-state-description">
              {statusFilter ? `No ${statusFilter} orders. Try clearing the filter.` : 'Orders will appear here once customers start placing them.'}
            </p>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: 50 }}>#</th>
                <th>Order</th><th>Customer</th><th className="hidden md:table-cell">Items</th><th>Total</th><th className="hidden lg:table-cell">Payment</th><th>Status</th><th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o, index) => (
                <tr key={o.id || o._id || index} className="group">
                  <td className="text-sm font-semibold text-muted tnum bg-surface-2/30 text-center">{(page - 1) * limit + index + 1}</td>
                  <td>
                    <button onClick={() => openDetail(o)} className="text-left hover:text-accent transition-colors">
                      <p className="text-sm font-mono font-semibold text-ink group-hover:text-accent"><Highlight text={o.orderId} highlight={search} /></p>
                      <p className="text-xs text-muted">{new Date(o.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</p>
                    </button>
                  </td>
                  <td>
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-accent/10 grid place-items-center text-accent text-xs font-bold shrink-0">
                        {o.user?.name?.[0]?.toUpperCase() || '?'}
                      </div>
                      <div>
                        <p className="text-sm text-ink"><Highlight text={o.user?.name || '—'} highlight={search} /></p>
                        <p className="text-xs text-muted"><Highlight text={o.user?.email || ''} highlight={search} /></p>
                      </div>
                    </div>
                  </td>
                  <td className="hidden md:table-cell"><span className="text-sm text-ink-2 tnum">{o.items?.length || 0}</span></td>
                  <td><span className="text-sm font-semibold text-ink tnum">₹{o.total}</span></td>
                  <td className="hidden lg:table-cell">
                    <span className={`badge ${o.paymentStatus === 'paid' ? 'badge-success' : o.paymentStatus === 'refunded' ? 'badge-warning' : 'badge-gray'}`}>
                      {o.paymentStatus}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${STATUS_BADGE[o.status] || 'badge-gray'}`}>
                      {o.status}
                    </span>
                    {o.deliveryAgent && <p className="text-[11px] text-muted mt-1">🚚 {o.deliveryAgent}</p>}
                  </td>
                  <td className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button onClick={() => openDetail(o)} className="btn btn-sm btn-secondary w-9 h-9 p-0 grid place-items-center" title="View details">
                        <Eye size={15} />
                      </button>
                      {canUpdateOrders && (
                        <OrderRowActions
                          o={o}
                          onRevert={revertStatus}
                          onUpdate={updateStatus}
                          onCancel={cancelOrder}
                          onAssignAgent={assignAgent}
                        />
                      )}
                      {o.status !== 'cancelled' && (
                        <Link to={`/orders/${o.id || o._id}/packing-slip`}
                          className="btn btn-sm btn-secondary w-9 h-9 p-0 grid place-items-center" title="Packing slip">
                          <FileText size={15} strokeWidth={2} />
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
       </div>
      </div>

      <Pagination 
        page={page} 
        setPage={setPage} 
        limit={limit} 
        setLimit={setLimit} 
        totalPages={meta.totalPages || 0} 
        totalItems={meta.totalItems || pipeline.total || undefined} 
      />
    </div>
  );
}

function OrderRowActions({ o, onRevert, onUpdate, onCancel, onAssignAgent }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  // Determine if there are actually any actions to show in the dropdown
  const hasAdvance = !!NEXT_STATUS[o.status];
  const hasRevert = !!PREV_STATUS[o.status];
  const hasAssign = ['packed', 'outForDelivery'].includes(o.status);
  const hasCancel = ['pending', 'confirmed', 'packed'].includes(o.status);
  
  if (!hasAdvance && !hasRevert && !hasAssign && !hasCancel) return null;

  return (
    <div className="relative" ref={menuRef}>
      <button onClick={() => setOpen(!open)} className={`btn btn-sm w-9 h-9 p-0 grid place-items-center ${open ? 'btn-primary' : 'btn-secondary'}`} title="More Actions">
        <MoreVertical size={16} />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1 w-44 bg-paper border border-line rounded-xl shadow-elevated z-50 py-1 overflow-hidden">
          {hasAdvance && (
            <button onClick={() => { setOpen(false); onUpdate(o.id || o._id, NEXT_STATUS[o.status]); }} className="w-full text-left px-3 py-2.5 text-sm text-ink hover:bg-surface-2 flex items-center gap-2 font-medium">
              <ArrowRight size={14} /> Mark {NEXT_STATUS[o.status]}
            </button>
          )}
          {hasAssign && (
            <button onClick={() => { setOpen(false); onAssignAgent(o.id || o._id); }} className="w-full text-left px-3 py-2.5 text-sm text-ink hover:bg-surface-2 flex items-center gap-2">
              <Truck size={14} /> Assign Agent
            </button>
          )}
          {hasRevert && (
            <button onClick={() => { setOpen(false); onRevert(o.id || o._id, PREV_STATUS[o.status]); }} className="w-full text-left px-3 py-2.5 text-sm text-warn hover:bg-surface-2 flex items-center gap-2">
              <RotateCcw size={14} /> Revert Status
            </button>
          )}
          {hasCancel && (
            <button onClick={() => { setOpen(false); onCancel(o.id || o._id); }} className="w-full text-left px-3 py-2.5 text-sm text-bad hover:bg-red-50 flex items-center gap-2">
              <X size={14} /> Cancel Order
            </button>
          )}
        </div>
      )}
    </div>
  );
}

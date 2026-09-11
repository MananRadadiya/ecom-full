import { useState, useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import inventoryService from '../../lib/inventoryService';
import toast from 'react-hot-toast';
import Select from '../../components/ui/Select';
import { DatePicker } from '../../components/ui/date-picker';
import { Package, ArrowDownUp, ClipboardList, Layers, ArrowLeft } from 'lucide-react';

const TYPE_COLORS = {
  'stock-in': { bg: 'bg-emerald-50', text: 'text-emerald-600', border: 'border-l-emerald-500' },
  purchase: { bg: 'bg-emerald-50', text: 'text-emerald-600', border: 'border-l-emerald-500' },
  'stock-out': { bg: 'bg-amber-50', text: 'text-amber-600', border: 'border-l-amber-500' },
  damage: { bg: 'bg-red-50', text: 'text-red-600', border: 'border-l-red-500' },
  adjustment: { bg: 'bg-blue-50', text: 'text-blue-600', border: 'border-l-blue-500' },
};

const MODE_TITLES = { 'stock-in': 'Stock In', purchase: 'Purchase Entry', 'stock-out': 'Stock Out', damage: 'Damage Entry', adjustment: 'Stock Adjustment' };
const MODE_DESCS = { 'stock-in': 'Add new stock to inventory', purchase: 'Record a new purchase order', 'stock-out': 'Deduct stock from inventory', damage: 'Log damaged or expired items', adjustment: 'Manually adjust stock levels' };

export default function MovementPage() {
  const { mode } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const isAdd = mode === 'stock-in' || mode === 'purchase';
  const isAdjust = mode === 'adjustment';
  const [products, setProducts] = useState([]);
  const [productId, setProductId] = useState(searchParams.get('productId') || '');
  const [variantId, setVariantId] = useState(searchParams.get('variantId') || '');
  
  const isValidMode = Object.keys(MODE_TITLES).includes(mode);
  const modeColor = TYPE_COLORS[mode] || TYPE_COLORS.adjustment;

  useEffect(() => {
    if (!isValidMode) {
      navigate('/inventory');
      return;
    }
    inventoryService.products({ limit: 1000 })
      .then(res => setProducts(res.data || []))
      .catch(() => {});
  }, [mode, navigate, isValidMode]);

  const submit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    if (!productId) return toast.error('Product ID is required');
    const finalVariantId = variantId || fd.get('variantId')?.trim() || undefined;
    try {
      if (isAdjust) {
        await inventoryService.adjustment({ productId, variantId: finalVariantId, delta: Number(fd.get('delta')), reason: fd.get('reason') });
      } else if (isAdd) {
        const fn = mode === 'purchase' ? inventoryService.purchase : inventoryService.stockIn;
        await fn({ productId, variantId: finalVariantId, quantity: Number(fd.get('quantity')), reason: fd.get('reason'), batchNumber: fd.get('batchNumber')?.trim() || undefined, expiryDate: fd.get('expiryDate') || undefined, reference: fd.get('reference')?.trim() || undefined });
      } else {
        const fn = mode === 'damage' ? inventoryService.damage : inventoryService.stockOut;
        await fn({ productId, variantId: finalVariantId, quantity: Number(fd.get('quantity')), reason: fd.get('reason'), reference: fd.get('reference')?.trim() || undefined });
      }
      toast.success('Inventory updated');
      navigate('/inventory');
    } catch (err) { toast.error(err.message || 'Operation failed'); }
  };

  if (!isValidMode) return null;

  return (
    <div className="max-w-3xl mx-auto pb-12 animate-fade-in">
      {/* Back Button */}
      <button 
        onClick={() => navigate('/inventory')} 
        className="flex items-center gap-2 text-sm font-semibold text-muted hover:text-ink mb-6 transition-colors"
      >
        <ArrowLeft size={16} /> Back to Inventory
      </button>

      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <div className={`w-14 h-14 rounded-2xl ${modeColor.bg} grid place-items-center ${modeColor.text} shadow-sm shrink-0 ring-1 ring-inset ${modeColor.border.replace('border-l', 'ring')}`}>
          <ArrowDownUp size={26} />
        </div>
        <div>
          <h1 className="text-2xl font-display font-bold text-ink">{MODE_TITLES[mode]}</h1>
          <p className="text-muted mt-1">{MODE_DESCS[mode]}</p>
        </div>
      </div>

      {/* Main Form Card */}
      <form onSubmit={submit} className="bg-paper rounded-[1.5rem] border border-line p-6 sm:p-8 space-y-8 shadow-sm">
        
        <div className="space-y-6">
          {/* Product Section */}
          <div className="bg-surface-2/30 rounded-xl p-5 border border-line">
            <h4 className="text-[0.8rem] font-semibold text-ink uppercase tracking-wider mb-5 flex items-center gap-2">
              <Package size={16} className="text-muted" /> Product Details
            </h4>
            <div className="space-y-5">
              <div>
                <label className="block text-[0.75rem] font-bold text-muted uppercase tracking-wider mb-2">Product *</label>
                <Select
                  value={productId}
                  onChange={(e) => {
                    setProductId(e.target.value);
                    setVariantId('');
                  }}
                  options={[
                    { label: 'Select a product...', value: '' },
                    ...products.map(p => ({ label: `${p.name} (${p.sku || p.id || p._id})`, value: String(p.id || p._id) }))
                  ]}
                />
              </div>

              {(() => {
                const selectedProd = products.find(p => String(p.id || p._id) === String(productId));
                if (!selectedProd) return null;

                if (selectedProd.variants && selectedProd.variants.length > 0) {
                  return (
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="block text-[0.75rem] font-bold text-muted uppercase tracking-wider">Select Variant *</label>
                        <span className="text-xs text-muted">Total Product Stock: <strong className="text-ink">{selectedProd.stock}</strong></span>
                      </div>
                      <Select
                        name="variantId"
                        value={variantId}
                        onChange={(e) => setVariantId(e.target.value)}
                        options={[
                          { label: 'Choose a variant...', value: '' },
                          ...selectedProd.variants.map(v => ({
                            label: `${v.name} (${v.sku || 'No SKU'}) — Stock: ${v.stock ?? 0} units`,
                            value: String(v.id)
                          }))
                        ]}
                      />
                    </div>
                  );
                }

                return (
                  <div className="flex items-center justify-between text-xs text-muted bg-surface-2 p-3 rounded-lg border border-line">
                    <span>This product does not have variants.</span>
                    <span>Current Stock: <strong className="text-ink">{selectedProd.stock ?? 0} units</strong></span>
                  </div>
                );
              })()}
            </div>
          </div>

          {/* Movement Section */}
          <div className="bg-surface-2/30 rounded-xl p-5 border border-line">
            <h4 className="text-[0.8rem] font-semibold text-ink uppercase tracking-wider mb-5 flex items-center gap-2">
              <Layers size={16} className="text-muted" /> Quantities & Tracking
            </h4>
            <div className="space-y-5">
              {isAdjust ? (
                <div>
                  <label className="block text-[0.75rem] font-bold text-muted uppercase tracking-wider mb-2">Adjustment (+/-) *</label>
                  <input name="delta" type="number" className="w-full h-11 px-3.5 rounded-xl bg-paper border border-line text-sm outline-none focus:border-accent transition-colors" placeholder="e.g. 5 or -3" required />
                </div>
              ) : (
                <div>
                  <label className="block text-[0.75rem] font-bold text-muted uppercase tracking-wider mb-2">Quantity *</label>
                  <input name="quantity" type="number" min="1" className="w-full h-11 px-3.5 rounded-xl bg-paper border border-line text-sm outline-none focus:border-accent transition-colors" placeholder="Enter amount" required />
                </div>
              )}

              {isAdd && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-[0.75rem] font-bold text-muted uppercase tracking-wider mb-2">Batch No.</label>
                    <input name="batchNumber" className="w-full h-11 px-3.5 rounded-xl bg-paper border border-line text-sm outline-none focus:border-accent transition-colors" placeholder="e.g. BATCH-001" />
                  </div>
                  <div>
                    <label className="block text-[0.75rem] font-bold text-muted uppercase tracking-wider mb-2">Expiry Date</label>
                    <DatePicker name="expiryDate" className="w-full h-11" />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Additional Info Section */}
          <div className="bg-surface-2/30 rounded-xl p-5 border border-line">
            <h4 className="text-[0.8rem] font-semibold text-ink uppercase tracking-wider mb-5 flex items-center gap-2">
              <ClipboardList size={16} className="text-muted" /> Additional Info
            </h4>
            <div className="space-y-5">
              <div>
                <label className="block text-[0.75rem] font-bold text-muted uppercase tracking-wider mb-2">Reason {isAdjust ? '*' : ''}</label>
                <input name="reason" className="w-full h-11 px-3.5 rounded-xl bg-paper border border-line text-sm outline-none focus:border-accent transition-colors" required={isAdjust} placeholder="Why is this change happening?" />
              </div>
              {!isAdjust && (
                <div>
                  <label className="block text-[0.75rem] font-bold text-muted uppercase tracking-wider mb-2">Reference (optional)</label>
                  <input name="reference" className="w-full h-11 px-3.5 rounded-xl bg-paper border border-line text-sm outline-none focus:border-accent transition-colors" placeholder="PO number, note, etc." />
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-line">
          <button type="button" onClick={() => navigate('/inventory')} className="px-6 py-2.5 rounded-xl text-sm font-semibold text-muted hover:text-ink transition-colors">Go Back</button>
          <div className="flex gap-3">
            <button type="button" onClick={() => navigate('/inventory')} className="px-6 py-2.5 rounded-xl text-sm font-semibold text-ink bg-surface-2 hover:bg-surface-3 transition-colors">Cancel</button>
            <button type="submit" className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-accent hover:bg-accent-hover transition-colors shadow-sm">Save Record</button>
          </div>
        </div>
      </form>
    </div>
  );
}

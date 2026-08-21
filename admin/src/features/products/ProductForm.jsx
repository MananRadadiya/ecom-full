// admin/src/features/products/ProductForm.jsx
import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, X, Plus, Trash2 } from 'lucide-react';
import apiClient from '../../lib/apiClient';
import toast from 'react-hot-toast';
import { DatePicker } from '../../components/ui/date-picker';
import ImageUploader from '../../components/ui/ImageUploader';
import ToggleSwitch from '../../components/ui/ToggleSwitch';
import SEOFields from '../../components/ui/SEOFields';
import Select from '../../components/ui/Select';
import { useUnsavedChanges } from '../../hooks/useUnsavedChanges';
import { useFormDiff } from '../../hooks/useFormDiff';
import ChangesSummaryModal from '../../components/ui/ChangesSummaryModal';

const EMPTY = {
  name: '', sku: '', barcode: '', price: '', mrp: '', stock: '', description: '', shortDescription: '',
  category: '', brand: '', tags: '', isActive: true, isFeatured: false, isBestSeller: false,
  isNewArrival: false, isOrganic: false, hasVariants: false, trackInventory: true, unit: 'pcs',
  ingredients: '', storageInstructions: '', countryOfOrigin: 'India',
  manufacturer: '', videoUrl: '',
  weight: '', weightUnit: 'g', shelfLife: '', shelfLifeUnit: 'days',
  gstRate: '0', batchNumber: '', expiryDate: '', warehouse: 'Mumbai Central',
  lowStockThreshold: '10',
  nutritionFacts: [],
  seo: { metaTitle: '', metaDescription: '', slug: '' },
};

const GST_RATES = [
  { value: '0', label: '0% — Exempt' },
  { value: '5', label: '5% — Essential' },
  { value: '12', label: '12% — Standard' },
  { value: '18', label: '18% — Premium' },
  { value: '28', label: '28% — Luxury' },
];

const WAREHOUSES = ['Mumbai Central', 'Pune Warehouse', 'Delhi Hub', 'Bangalore DC'];

const FLAGS = [
  ['isActive', 'Active', 'Visible on storefront'],
  ['isFeatured', 'Featured', 'Highlighted on homepage'],
  ['isBestSeller', 'Bestseller', 'Shown in bestseller section'],
  ['isNewArrival', 'New Arrival', 'Tagged as newly added'],
  ['isOrganic', 'Organic', 'Certified organic product'],
  ['trackInventory', 'Track inventory', 'Deduct stock on orders'],
];

export default function ProductForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = !!id;

  const [form, setForm] = useState(EMPTY);
  const [originalForm, setOriginalForm] = useState(null);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [imageFiles, setImageFiles] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(isEdit);
  const [isDirty, setIsDirty] = useState(false);
  const [saveModalOpen, setSaveModalOpen] = useState(false);

  const [originalImages, setOriginalImages] = useState([]);

  const PRODUCT_LABELS = {
    name: 'Product Name', sku: 'SKU', barcode: 'Barcode', price: 'Price',
    mrp: 'MRP', stock: 'Stock', description: 'Description', shortDescription: 'Short Description',
    category: 'Category', brand: 'Brand', tags: 'Tags', isActive: 'Active',
    isFeatured: 'Featured', isBestSeller: 'Best Seller', isNewArrival: 'New Arrival',
    isOrganic: 'Organic', hasVariants: 'Has Variants', trackInventory: 'Track Inventory',
    unit: 'Unit', ingredients: 'Ingredients', storageInstructions: 'Storage Instructions',
    countryOfOrigin: 'Country of Origin', manufacturer: 'Manufacturer', videoUrl: 'Video URL',
    weight: 'Weight', gstRate: 'GST Rate', batchNumber: 'Batch Number',
    expiryDate: 'Expiry Date', warehouse: 'Warehouse', lowStockThreshold: 'Low Stock Threshold',
  };

  const changes = useFormDiff(originalForm, form, PRODUCT_LABELS, ['nutritionFacts', 'seo']);
  
  if (originalForm) {
    const removedImages = originalImages.filter(img => !existingImages.includes(img));
    const addedImages = imageFiles.map(f => URL.createObjectURL(f));
    if (removedImages.length > 0 || addedImages.length > 0) {
      changes.push({
        key: 'images',
        label: 'Product Images',
        type: 'image-diff',
        addedImages,
        removedImages
      });
    }
  }

  const { UnsavedModal } = useUnsavedChanges(isDirty, changes);

  useEffect(() => {
    const load = async () => {
      try {
        const [catRes, brandRes] = await Promise.all([
          apiClient.get('/categories'),
          apiClient.get('/brands/active'),
        ]);
        setCategories(catRes.data || []);
        setBrands(brandRes.data || []);

        if (isEdit) {
          const res = await apiClient.get(`/products/${id}`);
          const p = res.data;
          const initialData = {
            name: p.name || '', sku: p.sku || '', barcode: p.barcode || '',
            price: p.price || '', mrp: p.mrp || '',
            stock: p.stock || '', description: p.description || '', shortDescription: p.shortDescription || '',
            category: p.category?.id || p.category || '', brand: p.brand?.id || p.brand || '',
            tags: p.tags?.join(', ') || '', 
            isActive: !!p.isActive, 
            isFeatured: !!p.isFeatured,
            isBestSeller: !!p.isBestSeller, 
            isNewArrival: !!p.isNewArrival,
            isOrganic: !!p.isOrganic, 
            hasVariants: !!p.hasVariants,
            trackInventory: !!p.trackInventory, 
            unit: p.unit || 'pcs',
            ingredients: p.ingredients || '', storageInstructions: p.storageInstructions || '',
            countryOfOrigin: p.countryOfOrigin || 'India',
            manufacturer: p.manufacturer || '', videoUrl: p.videoUrl || '',
            weight: p.weight || '', weightUnit: p.weightUnit || 'g',
            shelfLife: p.shelfLife || '', shelfLifeUnit: p.shelfLifeUnit || 'days',
            gstRate: String(p.gstRate || '0'), batchNumber: p.batchNumber || '',
            expiryDate: p.expiryDate?.split('T')[0] || '', warehouse: p.warehouse || 'Mumbai Central',
            lowStockThreshold: String(p.lowStockThreshold || 10),
            nutritionFacts: p.nutritionFacts || [],
            seo: p.seo || { metaTitle: '', metaDescription: '', slug: '' },
          };
          setForm(initialData);
          setExistingImages(p.images || []);
          setOriginalImages(p.images || []);
          // Snapshot original state for diff tracking
          setOriginalForm(initialData);
        }
      } catch (err) { toast.error(err.message); }
      finally { setFetching(false); }
    };
    load();
  }, [id]);

  const set = (k) => (e) => {
    const val = e.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e;
    setForm((f) => ({ ...f, [k]: val }));
    setIsDirty(true);
  };
  const setNested = (parent, k) => (e) => {
    const val = e.target ? e.target.value : e;
    setForm((f) => ({ ...f, [parent]: { ...f[parent], [k]: val } }));
    setIsDirty(true);
  };

  // Nutrition facts management
  const addNutrition = () => {
    setForm(f => ({ ...f, nutritionFacts: [...f.nutritionFacts, { label: '', value: '' }] }));
    setIsDirty(true);
  };
  const updateNutrition = (index, field, value) => {
    setForm(f => ({
      ...f,
      nutritionFacts: f.nutritionFacts.map((n, i) => i === index ? { ...n, [field]: value } : n),
    }));
    setIsDirty(true);
  };
  const removeNutrition = (index) => {
    setForm(f => ({ ...f, nutritionFacts: f.nutritionFacts.filter((_, i) => i !== index) }));
    setIsDirty(true);
  };

  const handleImageUpload = async () => {
    if (!imageFiles.length) return [];
    const fd = new FormData();
    imageFiles.forEach((f) => fd.append('images', f));
    const res = await apiClient.post('/upload/multiple/products', fd);
    return (res.data || []).map((img) => img.url);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.price) return toast.error('Name and price required');
    // Show the changes summary modal before saving
    setSaveModalOpen(true);
  };

  const doSave = async () => {
    setSaveModalOpen(false);
    setLoading(true);
    try {
      const uploadedUrls = await handleImageUpload();
      const allImages = [...existingImages, ...uploadedUrls];
      const body = {
        ...form,
        price: Number(form.price),
        mrp: Number(form.mrp) || Number(form.price),
        stock: Number(form.stock) || 0,
        gstRate: Number(form.gstRate) || 0,
        lowStockThreshold: Number(form.lowStockThreshold) || 10,
        tags: form.tags ? form.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
        images: allImages,
        thumbnail: allImages[0] || null,
        category: form.category || undefined,
        brand: form.brand || undefined,
        nutritionalInfo: form.nutritionFacts.filter(n => n.label && n.value),
        metaTitle: form.seo?.metaTitle || '',
        metaDescription: form.seo?.metaDescription || '',
        // Boolean coercions (handle MySQL 1/0 values)
        isActive: !!form.isActive,
        isFeatured: !!form.isFeatured,
        isBestSeller: !!form.isBestSeller,
        isNewArrival: !!form.isNewArrival,
        isOrganic: !!form.isOrganic,
        hasVariants: !!form.hasVariants,
        trackInventory: !!form.trackInventory,
      };
      if (isEdit) {
        await apiClient.put(`/products/${id}`, body);
        toast.success('Product updated');
      } else {
        await apiClient.post('/products', body);
        toast.success('Product created');
      }
      setIsDirty(false);
      setOriginalForm(form);
      setOriginalImages([...existingImages, ...imageFiles.map(f => URL.createObjectURL(f))]); // just a fallback, usually navigates away
      setTimeout(() => navigate('/products'), 0);
    } catch (err) { toast.error(err.message); }
    finally { setLoading(false); }
  };

  // Calculate discount
  const discountPct = form.mrp && form.price && Number(form.mrp) > Number(form.price)
    ? Math.round(((Number(form.mrp) - Number(form.price)) / Number(form.mrp)) * 100)
    : 0;

  const fillMockData = () => {
    setForm(f => ({
      ...f,
      name: 'Organic Honey 500g',
      sku: 'HON-ORG-500',
      barcode: '8901234567891',
      unit: 'pack',
      category: categories.length > 0 ? categories[0].id : '',
      brand: brands.length > 0 ? brands[0].id : '',
      manufacturer: 'Nature Valley Farms',
      countryOfOrigin: 'India',
      shortDescription: 'Pure, unadulterated organic honey sourced directly from the Himalayas.',
      description: 'Experience the rich, floral notes of our pure organic honey. Perfect for sweetening your morning tea, drizzling over pancakes, or using as a natural remedy. No added sugars, preservatives, or artificial flavors.',
      price: '450',
      mrp: '500',
      costPrice: '300',
      stock: '50',
      lowStockThreshold: '10',
      weight: '500',
      dimensions: '10x10x15',
      gstRate: '5',
      hsnCode: '04090000',
      isActive: true,
      isFeatured: true,
      isBestSeller: false,
      isNewArrival: true,
      isOrganic: true,
      nutritionFacts: [
        { label: 'Calories', value: '304 kcal' },
        { label: 'Sugar', value: '82g' }
      ]
    }));
    setIsDirty(true);
  };

  if (fetching) {
    return (
      <div className="py-20 grid place-items-center">
        <span className="spinner spinner-lg" />
      </div>
    );
  }

  return (
    <>
    <div className="animate-fade-in max-w-4xl mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-6 sm:mb-8">
        <div>
          <h1 className="text-[clamp(1.5rem,2.4vw,2rem)]">{isEdit ? 'Edit product' : 'Add product'}</h1>
          <p className="text-sm text-muted mt-1">{isEdit ? 'Update product details and pricing.' : 'Create a new product for your catalog.'}</p>
        </div>
        <div className="flex items-center gap-2">
          {!isEdit && <button type="button" onClick={fillMockData} className="btn btn-secondary text-accent">Mock Data</button>}
          <button type="button" onClick={() => navigate('/products')} className="btn btn-secondary"><ArrowLeft size={15} /> Back</button>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        {/* Basic info */}
        <section className="card">
          <h2 className="font-sans text-sm font-semibold uppercase tracking-wide text-muted mb-5">Basic information</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <L label="Product name *"><input value={form.name} onChange={set('name')} className="form-input" required /></L>
            <L label="SKU"><input value={form.sku} onChange={set('sku')} className="form-input font-mono" placeholder="MNG-ALP-1KG" /></L>
            <L label="Barcode"><input value={form.barcode} onChange={set('barcode')} className="form-input font-mono" placeholder="8901234567890" /></L>
            <L label="Unit">
              <Select value={form.unit} onChange={set('unit')} options={['pcs', 'kg', 'g', 'ltr', 'ml', 'pack', 'dozen', 'box']} />
            </L>
            <L label="Category">
              <Select 
                value={form.category} 
                onChange={set('category')} 
                options={[
                  { label: 'Select category', value: '' },
                  ...categories.map(c => ({ label: c.name, value: c.id }))
                ]} 
              />
            </L>
            <L label="Brand">
              <Select 
                value={form.brand} 
                onChange={set('brand')} 
                options={[
                  { label: 'Select brand', value: '' },
                  ...brands.map(b => ({ label: b.name, value: b.id }))
                ]} 
              />
            </L>
            <L label="Manufacturer"><input value={form.manufacturer} onChange={set('manufacturer')} className="form-input" /></L>
            <L label="Country of origin"><input value={form.countryOfOrigin} onChange={set('countryOfOrigin')} className="form-input" /></L>
            <L label="Short description" full><input value={form.shortDescription} onChange={set('shortDescription')} className="form-input" /></L>
            <L label="Full description" full><textarea value={form.description} onChange={set('description')} className="form-textarea" /></L>
          </div>
        </section>

        {/* Weight & Shelf Life */}
        <section className="card">
          <h2 className="font-sans text-sm font-semibold uppercase tracking-wide text-muted mb-5">Weight & shelf life</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="flex gap-2">
              <L label="Weight *" className="flex-1"><input type="number" value={form.weight === 0 ? '' : form.weight} onChange={set('weight')} className="form-input" placeholder="500" /></L>
              <L label="Unit" className="w-24">
                <Select value={form.weightUnit} onChange={set('weightUnit')} options={['g', 'kg', 'ml', 'ltr']} />
              </L>
            </div>
            <div className="flex gap-2">
              <L label="Shelf Life" className="flex-1"><input type="number" value={form.shelfLife === 0 ? '' : form.shelfLife} onChange={set('shelfLife')} className="form-input" placeholder="12" /></L>
              <L label="Unit" className="w-32">
                <Select value={form.shelfLifeUnit} onChange={set('shelfLifeUnit')} options={['days', 'months', 'years']} />
              </L>
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section className="card">
          <h2 className="font-sans text-sm font-semibold uppercase tracking-wide text-muted mb-5">Pricing & tax</h2>
          <div className="grid sm:grid-cols-3 gap-4">
            <L label="Selling Price (₹) *"><input type="number" value={form.price === 0 ? '' : form.price} onChange={set('price')} className="form-input" required /></L>
            <L label="MRP (₹)">
              <input type="number" value={form.mrp === 0 ? '' : form.mrp} onChange={set('mrp')} className="form-input" />
              {discountPct > 0 && (
                <span className="product-tag mt-1.5">You save {discountPct}% (₹{Number(form.mrp) - Number(form.price)})</span>
              )}
            </L>
            <L label="GST Rate">
              <Select value={form.gstRate} onChange={set('gstRate')} options={GST_RATES.map(r => ({ label: r.label, value: r.value }))} />
            </L>
          </div>
        </section>

        {/* Inventory */}
        <section className="card">
          <h2 className="font-sans text-sm font-semibold uppercase tracking-wide text-muted mb-5">Inventory</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <L label="Stock Quantity"><input type="number" value={form.stock === 0 ? '' : form.stock} onChange={set('stock')} className="form-input" /></L>
            <L label="Low Stock Alert">
              <input type="number" value={form.lowStockThreshold === 0 ? '' : form.lowStockThreshold} onChange={set('lowStockThreshold')} className="form-input" placeholder="10" />
              <p className="text-xs text-muted mt-1">Alert when stock falls below this number</p>
            </L>
            <L label="Warehouse">
              <Select value={form.warehouse} onChange={set('warehouse')} options={WAREHOUSES} />
            </L>
            <L label="Batch Number"><input value={form.batchNumber} onChange={set('batchNumber')} className="form-input font-mono" placeholder="BT-2026-0001" /></L>
            <L label="Expiry Date">
              <DatePicker name="expiryDate" value={form.expiryDate} onChange={set('expiryDate')} className="w-full" />
            </L>
          </div>
        </section>

        {/* Images */}
        <section className="card">
          <h2 className="font-sans text-sm font-semibold uppercase tracking-wide text-muted mb-5">Images</h2>
          <ImageUploader 
            images={existingImages}
            onChange={(imgs) => { setExistingImages(imgs); setIsDirty(true); }}
            newFiles={imageFiles}
            onFilesChange={(files) => { setImageFiles(files); setIsDirty(true); }}
            multiple={true}
            maxFiles={8}
            label="Drop product images here"
            hint="First image becomes the thumbnail. Up to 8 images."
          />
        </section>

        {/* Product Status Flags */}
        <section className="card">
          <h2 className="font-sans text-sm font-semibold uppercase tracking-wide text-muted mb-5">Product Status</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {FLAGS.map(([k, label, desc]) => (
              <div key={k} className="flex items-start gap-3 p-3 rounded-lg bg-surface-2/50 border border-line/50">
                <ToggleSwitch checked={form[k]} onChange={set(k)} size="sm" />
                <div>
                  <span className="text-sm font-medium text-ink">{label}</span>
                  <p className="text-xs text-muted mt-0.5">{desc}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4">
            <L label="Tags (comma-separated)"><input value={form.tags} onChange={set('tags')} className="form-input" placeholder="fresh, seasonal, local, premium" /></L>
          </div>
        </section>

        {/* Nutrition Facts */}
        <section className="card">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-sans text-sm font-semibold uppercase tracking-wide text-muted">Nutrition Facts</h2>
            <button type="button" onClick={addNutrition} className="btn btn-secondary btn-sm">
              <Plus size={14} /> Add nutrient
            </button>
          </div>
          {form.nutritionFacts.length === 0 ? (
            <p className="text-sm text-muted">No nutrition data added. Click "Add nutrient" to start.</p>
          ) : (
            <div className="space-y-2">
              {form.nutritionFacts.map((nf, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    value={nf.label}
                    onChange={(e) => updateNutrition(i, 'label', e.target.value)}
                    className="form-input flex-1"
                    placeholder="e.g. Calories"
                  />
                  <input
                    value={nf.value}
                    onChange={(e) => updateNutrition(i, 'value', e.target.value)}
                    className="form-input w-32"
                    placeholder="e.g. 120 kcal"
                  />
                  <button type="button" onClick={() => removeNutrition(i)} className="w-9 h-9 grid place-items-center rounded-lg text-muted hover:text-bad hover:bg-surface-2 transition-colors">
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Additional Details */}
        <section className="card">
          <h2 className="font-sans text-sm font-semibold uppercase tracking-wide text-muted mb-5">Additional details</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <L label="Ingredients" full><textarea value={form.ingredients} onChange={set('ingredients')} className="form-textarea" placeholder="List ingredients..." /></L>
            <L label="Storage instructions"><input value={form.storageInstructions} onChange={set('storageInstructions')} className="form-input" /></L>
            <L label="Video URL"><input value={form.videoUrl} onChange={set('videoUrl')} className="form-input" placeholder="YouTube or Vimeo link" /></L>
          </div>
        </section>

        {/* SEO */}
        <section>
          <SEOFields
            seo={form.seo}
            onChange={(seo) => setForm(f => ({ ...f, seo }))}
            nameValue={form.name}
          />
        </section>

        {/* Submit */}
        <div className="flex justify-end gap-2 pb-8">
          <button type="button" onClick={() => navigate('/products')} className="btn btn-secondary">Cancel</button>
          <button type="submit" disabled={loading} className="btn btn-primary">
            {loading ? 'Saving…' : isEdit ? 'Update product' : 'Create product'}
          </button>
        </div>
      </form>
    </div>

    {/* Changes summary before saving (edit mode only) */}
    <ChangesSummaryModal
      isOpen={saveModalOpen}
      title={isEdit ? 'Save Changes' : 'Create Product'}
      message={isEdit && changes.length > 0
        ? `You've made ${changes.length} change${changes.length > 1 ? 's' : ''}. Review and confirm to save.`
        : 'Are you sure you want to save this product?'
      }
      changes={isEdit ? changes : []}
      confirmText={isEdit ? 'Save Changes' : 'Create Product'}
      confirmStyle="btn-primary"
      onConfirm={doSave}
      onCancel={() => setSaveModalOpen(false)}
    />

    {/* Unsaved changes guard for navigating away */}
    {UnsavedModal}
  </>
  );
}

function L({ label, children, full, className = '' }) {
  return (
    <label className={`flex flex-col gap-1.5 ${full ? 'sm:col-span-2' : ''} ${className}`}>
      <span className="form-label">{label}</span>
      {children}
    </label>
  );
}
import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import apiClient from '../../lib/apiClient';
import toast from 'react-hot-toast';
import ImageUploader from '../../components/ui/ImageUploader';
import ToggleSwitch from '../../components/ui/ToggleSwitch';
import SEOFields from '../../components/ui/SEOFields';
import Select from '../../components/ui/Select';
import { AVATAR_PALETTES, getAvatarPalette } from '../../lib/avatarData';
import { useUnsavedChanges } from '../../hooks/useUnsavedChanges';
import { useFormDiff } from '../../hooks/useFormDiff';
import ChangesSummaryModal from '../../components/ui/ChangesSummaryModal';

const EMPTY = {
  name: '', description: '', image: '', banner: '', icon: '',
  displayOrder: '', isFeatured: false, isActive: true,
  seo: { metaTitle: '', metaDescription: '', slug: '' },
};

export default function CategoryFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = !!id;

  const [form, setForm] = useState(EMPTY);
  const [originalForm, setOriginalForm] = useState(null);
  const [imageFiles, setImageFiles] = useState([]);
  const [bannerFiles, setBannerFiles] = useState([]);
  const [saving, setSaving] = useState(false);
  const [fetching, setFetching] = useState(isEdit);
  const [isDirty, setIsDirty] = useState(false);
  const [saveModalOpen, setSaveModalOpen] = useState(false);

  const [categories, setCategories] = useState([]);

  const CATEGORY_LABELS = {
    name: 'Category Name', description: 'Description', icon: 'Icon',
    displayOrder: 'Display Order', isFeatured: 'Featured', isActive: 'Active',
  };

  const changes = useFormDiff(originalForm, form, CATEGORY_LABELS, ['seo', 'image', 'banner']);

  if (originalForm) {
    if (originalForm.image !== form.image || imageFiles.length > 0) {
      const removedImages = form.image !== originalForm.image && originalForm.image ? [originalForm.image] : [];
      const addedImages = imageFiles.length > 0 ? [URL.createObjectURL(imageFiles[0])] : (form.image && form.image !== originalForm.image ? [form.image] : []);
      if (removedImages.length > 0 || addedImages.length > 0) {
        changes.push({ key: 'image', label: 'Thumbnail Image', type: 'image-diff', addedImages, removedImages });
      }
    }
    if (originalForm.banner !== form.banner || bannerFiles.length > 0) {
      const removedImages = form.banner !== originalForm.banner && originalForm.banner ? [originalForm.banner] : [];
      const addedImages = bannerFiles.length > 0 ? [URL.createObjectURL(bannerFiles[0])] : (form.banner && form.banner !== originalForm.banner ? [form.banner] : []);
      if (removedImages.length > 0 || addedImages.length > 0) {
        changes.push({ key: 'banner', label: 'Cover Banner', type: 'image-diff', addedImages, removedImages });
      }
    }
  }

  const { UnsavedModal } = useUnsavedChanges(isDirty, changes);

  useEffect(() => {
    const fetchCats = async () => {
      try {
        const res = await apiClient.get('/categories');
        setCategories(res.data || []);
      } catch (err) {}
    };
    fetchCats();

    if (isEdit) {
      const load = async () => {
        try {
          const res = await apiClient.get(`/categories/${id}`);
          const c = res.data;
          const initialData = {
            name: c.name || '',
            description: c.description || '',
            image: c.image || '',
            banner: c.banner || '',
            icon: c.icon || '',
            displayOrder: c.displayOrder || '',
            isFeatured: !!c.isFeatured,
            isActive: c.isActive !== false,
            seo: c.seo || { metaTitle: '', metaDescription: '', slug: c.slug || '' },
          };
          setForm(initialData);
          setOriginalForm(initialData);
        } catch (err) {
          toast.error('Failed to load category');
          navigate('/categories');
        } finally {
          setFetching(false);
        }
      };
      load();
    }
  }, [id]);

  const set = (field) => (e) => {
    const val = e.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e;
    setForm(f => ({ ...f, [field]: val }));
    setIsDirty(true);
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!form.name.trim()) return toast.error('Category name is required');
    setSaveModalOpen(true);
  };

  const doSave = async () => {
    setSaveModalOpen(false);
    setSaving(true);

    try {
      let finalForm = { ...form };

      if (imageFiles.length > 0) {
        const f = new FormData();
        f.append('image', imageFiles[0]);
        const r = await apiClient.post('/upload/categories', f);
        finalForm.image = r.data[0].url;
      }
      if (bannerFiles.length > 0) {
        const f = new FormData();
        f.append('image', bannerFiles[0]);
        const r = await apiClient.post('/upload/categories', f);
        finalForm.banner = r.data[0].url;
      }

      if (isEdit) {
        await apiClient.put(`/categories/${id}`, finalForm);
        toast.success('Category updated successfully');
      } else {
        await apiClient.post('/categories', finalForm);
        toast.success('Category created successfully');
      }
      setIsDirty(false);
      setOriginalForm({ ...form });
      navigate('/categories');
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Something went wrong');
    } finally {
      setSaving(false);
    }
  };

  if (fetching) return (
    <div className="flex justify-center p-12">
      <div className="spinner border-ink border-t-transparent w-8 h-8 rounded-full animate-spin" />
    </div>
  );

  const fillMockData = () => {
    setForm(f => ({
      ...f,
      name: 'Dairy & Beverages',
      description: 'Fresh milk, cheese, and refreshing beverages delivered to your doorstep.',
      displayOrder: '1',
      isFeatured: true,
      isActive: true,
      icon: 'coffee',
      seo: { metaTitle: 'Buy Dairy & Beverages Online', metaDescription: 'Fresh milk, cheese, and refreshing beverages delivered to your doorstep.', slug: 'dairy-beverages' }
    }));
  };

  return (
    <>
    <div className="animate-fade-in max-w-4xl mx-auto space-y-6 pb-20">
      
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="btn btn-secondary w-10 h-10 p-0 grid place-items-center rounded-xl bg-surface-2 hover:bg-surface-3 border-0">
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="text-xl font-bold text-ink leading-tight">{isEdit ? 'Edit Category' : 'New Category'}</h1>
            <p className="text-sm text-muted mt-0.5">
              {isEdit ? 'Update category details and media' : 'Create a new category for products'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {!isEdit && <button type="button" onClick={fillMockData} className="btn btn-secondary text-accent text-sm">Mock Data</button>}
          <button onClick={() => navigate(-1)} className="btn btn-secondary text-sm">Cancel</button>
          <button onClick={handleSubmit} disabled={saving} className="btn btn-primary text-sm shadow-sm">
            {saving ? 'Saving...' : 'Save Category'}
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        
        {/* Basic Info */}
        <section className="card">
          <h2 className="font-sans text-sm font-semibold uppercase tracking-wide text-muted mb-5">Basic Information</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            
            <label className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="form-label">Category Name *</span>
              <input value={form.name} onChange={set('name')} className="form-input" placeholder="e.g. Fruits & Vegetables" required autoFocus />
            </label>

            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="form-label">Theme Icon Avatar</span>
              <div className="flex flex-wrap gap-3 mt-1">
                {AVATAR_PALETTES.map((palette) => {
                  const Icon = palette.Icon;
                  const isSelected = form.icon === palette.id;
                  return (
                    <button
                      key={palette.id}
                      type="button"
                      onClick={() => setForm(f => ({ ...f, icon: palette.id }))}
                      className={`flex flex-col items-center gap-1 p-2 rounded-xl border-2 transition-all ${isSelected ? 'border-[var(--ink)] bg-[var(--surface-2)] scale-105 shadow-sm ring-1 ring-[var(--ink)]' : 'border-transparent hover:scale-105 hover:bg-[var(--surface-2)]'}`}
                    >
                      <div className="w-12 h-12 rounded-full flex items-center justify-center border" style={{ backgroundColor: palette.bg, borderColor: palette.border }}>
                        <Icon size={20} style={{ color: palette.text }} />
                      </div>
                      <span className={`text-[10px] font-bold uppercase ${isSelected ? 'text-[var(--ink)]' : 'text-muted'}`}>{palette.label}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => { setForm(f => ({ ...f, icon: '' })); setIsDirty(true); }}
                  className={`flex flex-col items-center gap-1 p-2 rounded-xl border-2 transition-all ${!form.icon ? 'border-[var(--ink)] bg-[var(--surface-2)] scale-105 shadow-sm ring-1 ring-[var(--ink)]' : 'border-transparent hover:scale-105 hover:bg-[var(--surface-2)]'}`}
                >
                  <div className="w-12 h-12 rounded-full flex items-center justify-center border bg-surface-2 border-line text-muted">
                    <span className="font-bold text-xs">AUTO</span>
                  </div>
                  <span className={`text-[10px] font-bold uppercase ${!form.icon ? 'text-[var(--ink)]' : 'text-muted'}`}>Default</span>
                </button>
              </div>
            </div>

            <label className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="form-label">Description</span>
              <textarea value={form.description} onChange={set('description')} className="form-textarea" placeholder="Brief description of this category..." />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="form-label">Display Order</span>
              <input type="number" value={form.displayOrder === 0 ? '' : form.displayOrder} onChange={set('displayOrder')} className="form-input" placeholder="0" min="0" />
            </label>

          </div>
        </section>

        {/* Media */}
        <section className="card">
          <h2 className="font-sans text-sm font-semibold uppercase tracking-wide text-muted mb-5">Media</h2>
          
          {/* Banner — full width */}
          <div className="mb-6">
            <label className="form-label mb-2 block">Cover Banner (Optional)</label>
            <ImageUploader 
              images={form.banner ? [form.banner] : []}
              onChange={(urls) => { setForm(f => ({ ...f, banner: urls[0] || '' })); setIsDirty(true); }}
              newFiles={bannerFiles} 
              onFilesChange={(files) => { setBannerFiles(files); setIsDirty(true); }} 
              multiple={false}
              label="Drop banner image here"
              hint="Panoramic category banner — 1600×700px (16:7 ratio) recommended"
              aspectRatio="16:7"
              previewType="category"
              previewContext={{ title: form.name || 'Category Name', subtitle: 'Browse items in this category' }}
            />
          </div>

          {/* Thumbnail — compact left-aligned row */}
          <div>
            <label className="form-label mb-2 block">Thumbnail Image</label>
            <ImageUploader 
              images={form.image ? [form.image] : []}
              onChange={(urls) => { setForm(f => ({ ...f, image: urls[0] || '' })); setIsDirty(true); }}
              newFiles={imageFiles} 
              onFilesChange={(files) => { setImageFiles(files); setIsDirty(true); }}
              multiple={false}
              label="Drop thumbnail here"
              hint="Square PNG/JPG, 400×400px recommended"
            />
          </div>
        </section>

        {/* Visibility */}
        <section className="card">
          <h2 className="font-sans text-sm font-semibold uppercase tracking-wide text-muted mb-5">Visibility</h2>
          <div className="grid sm:grid-cols-2 gap-6">
            <div className="flex items-start gap-3 p-4 rounded-lg bg-surface-2/50 border border-line/50">
              <ToggleSwitch checked={form.isActive} onChange={set('isActive')} size="sm" />
              <div>
                <p className="text-sm font-semibold text-ink">Active Status</p>
                <p className="text-xs text-muted mt-0.5">Category is visible to customers</p>
              </div>
            </div>
            
            <div className="flex items-start gap-3 p-4 rounded-lg bg-surface-2/50 border border-line/50">
              <ToggleSwitch checked={form.isFeatured} onChange={set('isFeatured')} size="sm" />
              <div>
                <p className="text-sm font-semibold text-ink">Featured Category</p>
                <p className="text-xs text-muted mt-0.5">Show on homepage and prominent spots</p>
              </div>
            </div>
          </div>
        </section>

        {/* SEO */}
        <section className="card">
          <SEOFields value={form.seo} onChange={set('seo')} baseSlug={form.name} />
        </section>

      </form>
    </div>

    <ChangesSummaryModal
      isOpen={saveModalOpen}
      title={isEdit ? 'Save Changes' : 'Create Category'}
      message={isEdit && changes.length > 0
        ? `You've made ${changes.length} change${changes.length !== 1 ? 's' : ''}. Review and confirm to save.`
        : 'Are you sure you want to save this category?'
      }
      changes={isEdit ? changes : []}
      confirmText={isEdit ? 'Save Changes' : 'Create Category'}
      confirmStyle="btn-primary"
      onConfirm={doSave}
      onCancel={() => setSaveModalOpen(false)}
    />
    {UnsavedModal}
  </>
  );
}

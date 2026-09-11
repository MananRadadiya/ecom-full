import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import apiClient from '../../lib/apiClient';
import toast from 'react-hot-toast';
import ImageUploader from '../../components/ui/ImageUploader';
import ToggleSwitch from '../../components/ui/ToggleSwitch';
import SEOFields from '../../components/ui/SEOFields';
import { useUnsavedChanges } from '../../hooks/useUnsavedChanges';
import { useFormDiff } from '../../hooks/useFormDiff';
import ChangesSummaryModal from '../../components/ui/ChangesSummaryModal';

const EMPTY = {
  name: '', description: '', logo: '', banner: '',
  isActive: true,
  seo: { metaTitle: '', metaDescription: '', slug: '' },
};

export default function BrandFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = !!id;

  const [form, setForm] = useState(EMPTY);
  const [originalForm, setOriginalForm] = useState(null);
  const [logoFiles, setLogoFiles] = useState([]);
  const [bannerFiles, setBannerFiles] = useState([]);
  const [saving, setSaving] = useState(false);
  const [fetching, setFetching] = useState(isEdit);
  const [isDirty, setIsDirty] = useState(false);
  const [saveModalOpen, setSaveModalOpen] = useState(false);

  const BRAND_LABELS = {
    name: 'Brand Name', description: 'Description', isActive: 'Active',
  };

  const changes = useFormDiff(originalForm, form, BRAND_LABELS, ['seo', 'logo', 'banner']);

  if (originalForm) {
    if (originalForm.logo !== form.logo || logoFiles.length > 0) {
      const removedImages = form.logo !== originalForm.logo && originalForm.logo ? [originalForm.logo] : [];
      const addedImages = logoFiles.length > 0 ? [URL.createObjectURL(logoFiles[0])] : (form.logo && form.logo !== originalForm.logo ? [form.logo] : []);
      if (removedImages.length > 0 || addedImages.length > 0) {
        changes.push({ key: 'logo', label: 'Brand Logo', type: 'image-diff', addedImages, removedImages });
      }
    }
    if (originalForm.banner !== form.banner || bannerFiles.length > 0) {
      const removedImages = form.banner !== originalForm.banner && originalForm.banner ? [originalForm.banner] : [];
      const addedImages = bannerFiles.length > 0 ? [URL.createObjectURL(bannerFiles[0])] : (form.banner && form.banner !== originalForm.banner ? [form.banner] : []);
      if (removedImages.length > 0 || addedImages.length > 0) {
        changes.push({ key: 'banner', label: 'Brand Banner', type: 'image-diff', addedImages, removedImages });
      }
    }
  }

  const { UnsavedModal } = useUnsavedChanges(isDirty, changes);

  useEffect(() => {
    if (isEdit) {
      const load = async () => {
        try {
          const res = await apiClient.get(`/brands/${id}`);
          const b = res.data;
          const initialData = {
            name: b.name || '',
            description: b.description || '',
            logo: b.logo || '',
            banner: b.banner || '',
            isActive: b.isActive !== false,
            seo: b.seo || { metaTitle: '', metaDescription: '', slug: b.slug || '' },
          };
          setForm(initialData);
          setOriginalForm(initialData);
        } catch (err) {
          toast.error('Failed to load brand');
          navigate('/brands');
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
    if (!form.name.trim()) return toast.error('Brand name is required');
    setSaveModalOpen(true);
  };

  const doSave = async () => {
    setSaveModalOpen(false);
    setSaving(true);
    try {
      const body = {
        name: form.name,
        description: form.description,
        logo: form.logo,
        banner: form.banner,
        isActive: form.isActive,
        seo: form.seo,
      };

      if (logoFiles.length > 0) {
        const fd = new FormData();
        fd.append('images', logoFiles[0]);
        try {
          const res = await apiClient.post('/upload/multiple/brands', fd);
          if (res.data?.[0]?.url) body.logo = res.data[0].url;
        } catch {}
      }
      if (bannerFiles.length > 0) {
        const fd = new FormData();
        fd.append('images', bannerFiles[0]);
        try {
          const res = await apiClient.post('/upload/multiple/brands', fd);
          if (res.data?.[0]?.url) body.banner = res.data[0].url;
        } catch {}
      }

      if (isEdit) {
        await apiClient.put(`/brands/${id}`, body);
        toast.success('Brand updated');
      } else {
        await apiClient.post('/brands', body);
        toast.success('Brand created');
      }
      setIsDirty(false);
      setOriginalForm(form);
      navigate('/brands');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (fetching) {
    return <div className="py-20 grid place-items-center"><span className="spinner spinner-lg" /></div>;
  }

  const fillMockData = () => {
    setForm(f => ({
      ...f,
      name: 'Amul',
      description: 'The taste of India. Premium dairy products.',
      isActive: true,
      seo: { metaTitle: 'Amul - The Taste of India', metaDescription: 'Premium dairy products.', slug: 'amul' }
    }));
  };

  return (
    <>
    <div className="animate-fade-in max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-6 sm:mb-8">
        <div>
          <h1 className="text-[clamp(1.5rem,2.4vw,2rem)]">{isEdit ? 'Edit brand' : 'Add brand'}</h1>
          <p className="text-sm text-muted mt-1">{isEdit ? 'Update brand details and identity.' : 'Create a new product brand for your catalog.'}</p>
        </div>
        <div className="flex items-center gap-2">
          {!isEdit && <button type="button" onClick={fillMockData} className="btn btn-secondary text-accent">Mock Data</button>}
          <button type="button" onClick={() => navigate(isEdit ? `/brands/${id}` : '/brands')} className="btn btn-secondary">
            <ArrowLeft size={15} /> Back
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        <section className="card">
          <h2 className="font-sans text-sm font-semibold uppercase tracking-wide text-muted mb-5">Brand Identity</h2>

          {/* Banner */}
          <div className="mb-6">
            <label className="form-label mb-2 block">Banner Image</label>
            <ImageUploader 
              images={form.banner ? [form.banner] : []}
              onChange={(urls) => { setForm(f => ({ ...f, banner: urls[0] || '' })); setIsDirty(true); }}
              newFiles={bannerFiles} 
              onFilesChange={(files) => { setBannerFiles(files); setIsDirty(true); }} 
              multiple={false}
              label="Drop banner image here"
              hint="Brand cover banner — 1600×700px (16:7 ratio) recommended"
              aspectRatio="16:7"
              previewType="brand"
              previewContext={{ title: form.name || 'Brand Name', subtitle: form.slug ? `/${form.slug} · Brand Storefront` : '/slug · Brand Storefront' }}
            />
          </div>

          {/* Logo */}
          <div>
            <label className="form-label mb-2 block">Brand Logo</label>
            <ImageUploader 
              images={form.logo ? [form.logo] : []}
              onChange={(urls) => { setForm(f => ({ ...f, logo: urls[0] || '' })); setIsDirty(true); }}
              newFiles={logoFiles} 
              onFilesChange={(files) => { setLogoFiles(files); setIsDirty(true); }}
              multiple={false}
              circular
              label="Drop logo here"
              hint="Square PNG, 200×200px"
            />
          </div>
        </section>

        {/* Basic Info */}
        <section className="card">
          <h2 className="font-sans text-sm font-semibold uppercase tracking-wide text-muted mb-5">Basic Information</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="form-label">Brand Name *</span>
              <input value={form.name} onChange={set('name')} className="form-input" placeholder="e.g. Amul" required autoFocus />
            </label>
            <label className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="form-label">Description</span>
              <textarea value={form.description} onChange={set('description')} className="form-textarea" placeholder="Brief description of this brand..." />
            </label>
          </div>
        </section>

        {/* Status */}
        <section className="card">
          <h2 className="font-sans text-sm font-semibold uppercase tracking-wide text-muted mb-5">Visibility</h2>
          <div className="flex items-start gap-3 p-3 rounded-lg bg-surface-2/50 border border-line/50">
            <ToggleSwitch checked={form.isActive} onChange={set('isActive')} size="sm" />
            <div>
              <span className="text-sm font-medium text-ink">Active</span>
              <p className="text-xs text-muted mt-0.5">Products from this brand are visible on the storefront</p>
            </div>
          </div>
        </section>

        {/* SEO */}
        <section>
          <SEOFields seo={form.seo} onChange={(seo) => setForm(f => ({ ...f, seo }))} nameValue={form.name} />
        </section>

        {/* Submit */}
        <div className="flex justify-end gap-2 pb-8">
          <button type="button" onClick={() => navigate(isEdit ? `/brands/${id}` : '/brands')} className="btn btn-secondary">Cancel</button>
          <button type="submit" disabled={saving} className="btn btn-primary">
            {saving ? 'Saving…' : isEdit ? 'Update brand' : 'Create brand'}
          </button>
        </div>
      </form>
    </div>

    <ChangesSummaryModal
      isOpen={saveModalOpen}
      title={isEdit ? 'Save Changes' : 'Create Brand'}
      message={isEdit && changes.length > 0
        ? `You've made ${changes.length} change${changes.length !== 1 ? 's' : ''}. Review and confirm to save.`
        : 'Are you sure you want to save this brand?'
      }
      changes={isEdit ? changes : []}
      confirmText={isEdit ? 'Save Changes' : 'Create Brand'}
      confirmStyle="btn-primary"
      onConfirm={doSave}
      onCancel={() => setSaveModalOpen(false)}
    />
    {UnsavedModal}
  </>
  );
}

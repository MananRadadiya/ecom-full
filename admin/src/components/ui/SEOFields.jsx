import { useState, useEffect } from 'react';
import { ChevronDown, Globe, Search } from 'lucide-react';

/**
 * Collapsible SEO section with meta title, meta description,
 * slug (auto-generated from name), and a live Google preview snippet.
 *
 * @param {object}   seo          - { metaTitle, metaDescription, slug }
 * @param {function} onChange     - Called with updated seo object
 * @param {string}   nameValue    - Product/category/brand name for auto-slug
 * @param {boolean}  defaultOpen  - Whether to start expanded (default: false)
 */
export default function SEOFields({ seo = {}, onChange, nameValue = '', defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);

  // Auto-generate slug from name
  useEffect(() => {
    if (!seo.slug && nameValue) {
      const autoSlug = nameValue
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .trim();
      onChange({ ...seo, slug: autoSlug });
    }
  }, [nameValue]);

  const set = (field) => (e) => {
    onChange({ ...seo, [field]: e.target.value });
  };

  const metaTitle = seo.metaTitle || nameValue || 'Page Title';
  const metaDesc = seo.metaDescription || 'Add a meta description for better search engine visibility...';
  const displaySlug = seo.slug || 'page-url';

  return (
    <div className="border border-line rounded-xl overflow-hidden">
      {/* Collapse header */}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-surface-2 transition-colors"
      >
        <span className="flex items-center gap-2">
          <Search size={16} className="text-muted" />
          <span className="text-sm font-semibold text-ink">SEO & Meta</span>
          {(seo.metaTitle || seo.metaDescription) && (
            <span className="w-2 h-2 rounded-full bg-ok" title="SEO fields configured" />
          )}
        </span>
        <ChevronDown
          size={16}
          className={`text-muted transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {/* Fields */}
      {open && (
        <div className="px-4 pb-4 pt-1 space-y-4 border-t border-line bg-surface-2/50">
          {/* Slug */}
          <div>
            <label className="form-label">URL Slug</label>
            <div className="flex items-center gap-1 mt-1.5">
              <span className="text-xs text-muted whitespace-nowrap">/</span>
              <input
                value={seo.slug || ''}
                onChange={set('slug')}
                className="form-input font-mono text-sm"
                placeholder="auto-generated-slug"
              />
            </div>
          </div>

          {/* Meta Title */}
          <div>
            <div className="flex items-center justify-between">
              <label className="form-label">Meta Title</label>
              <span className={`text-xs ${(seo.metaTitle?.length || 0) > 60 ? 'text-bad' : 'text-muted'}`}>
                {seo.metaTitle?.length || 0}/60
              </span>
            </div>
            <input
              value={seo.metaTitle || ''}
              onChange={set('metaTitle')}
              className="form-input mt-1.5"
              placeholder={nameValue || 'Enter meta title'}
              maxLength={70}
            />
          </div>

          {/* Meta Description */}
          <div>
            <div className="flex items-center justify-between">
              <label className="form-label">Meta Description</label>
              <span className={`text-xs ${(seo.metaDescription?.length || 0) > 160 ? 'text-bad' : 'text-muted'}`}>
                {seo.metaDescription?.length || 0}/160
              </span>
            </div>
            <textarea
              value={seo.metaDescription || ''}
              onChange={set('metaDescription')}
              className="form-input mt-1.5 h-20 py-2 resize-y"
              placeholder="Describe this page for search engines..."
              maxLength={170}
            />
          </div>

          {/* Google Preview */}
          <div>
            <label className="form-label mb-2">Google Preview</label>
            <div className="rounded-lg border border-line bg-paper p-4">
              <div className="flex items-center gap-1.5 mb-1">
                <Globe size={14} className="text-muted shrink-0" />
                <span className="text-xs text-muted truncate">
                  yoursite.com/{displaySlug}
                </span>
              </div>
              <h4 className="text-[#1a0dab] text-base font-medium leading-snug truncate hover:underline cursor-pointer">
                {metaTitle}
              </h4>
              <p className="text-xs text-[#545454] leading-relaxed mt-0.5 line-clamp-2">
                {metaDesc}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

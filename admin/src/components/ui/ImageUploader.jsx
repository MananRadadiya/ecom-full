import { useState, useRef, useCallback } from 'react';
import { Upload, X, Pencil, ImageIcon } from 'lucide-react';
import ImageEditorModal from './ImageEditorModal';
import { useConfirm } from '../../context/ConfirmContext';

/**
 * Drag-and-drop image upload zone with smart previews.
 * - Banners (aspectRatio="16:5") → wide strip preview
 * - Logos  (circular)            → large circle preview
 * - Products (multiple)          → compact grid
 * - Edit button works on both new & existing (saved) images
 */
export default function ImageUploader({
  images = [],
  onChange,
  newFiles = [],
  onFilesChange,
  multiple   = true,
  label      = 'Upload images',
  hint       = 'PNG, JPG, WebP up to 5MB',
  circular   = false,
  maxFiles   = 10,
  aspectRatio,       // '16:5' | '1:1' | 'free' | etc
  previewType,
  previewContext,
}) {
  const [dragOver,      setDragOver]      = useState(false);
  const [editorOpen,    setEditorOpen]    = useState(false);
  const [pendingFiles,  setPendingFiles]  = useState([]);
  const [editingIndex,  setEditingIndex]  = useState(0);
  const [editedResults, setEditedResults] = useState([]);
  // When editing an existing saved image: index in `images` array, or null
  const [editingExistingIdx, setEditingExistingIdx] = useState(null);

  const inputRef = useRef(null);

  const isBanner = !circular && (
    aspectRatio === '16:5' ||
    ['16:9', '16:7', '16:10', '21:9', '4:3'].includes(aspectRatio) ||
    ['homepage', 'category', 'offer', 'popup', 'banner'].includes(previewType)
  );

  /* ── Drag / drop / select ──────────────────────────────────── */
  const handleDragOver = useCallback((e) => { e.preventDefault(); e.stopPropagation(); setDragOver(true); }, []);
  const handleDragLeave = useCallback((e) => { e.preventDefault(); e.stopPropagation(); setDragOver(false); }, []);

  const openEditorFor = useCallback((files) => {
    if (!files.length) return;
    setPendingFiles(files);
    setEditingIndex(0);
    setEditedResults([]);
    setEditingExistingIdx(null);
    setEditorOpen(true);
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault(); e.stopPropagation(); setDragOver(false);
    const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/'));
    if (!files.length || !onFilesChange) return;
    const slots = multiple ? maxFiles - images.length - newFiles.length : 1 - (images.length + newFiles.length);
    if (slots <= 0) return;
    openEditorFor(files.slice(0, Math.max(0, slots)));
  }, [multiple, maxFiles, images, newFiles, onFilesChange, openEditorFor]);

  const handleSelect = (e) => {
    const files = Array.from(e.target.files).filter(f => f.type.startsWith('image/'));
    if (!files.length || !onFilesChange) { e.target.value = ''; return; }
    const slots = multiple ? maxFiles - images.length - newFiles.length : 1 - (images.length + newFiles.length);
    if (slots <= 0) { e.target.value = ''; return; }
    openEditorFor(files.slice(0, Math.max(0, slots)));
    e.target.value = '';
  };

  /* ── Re-edit a pending (new) file ─────────────────────────── */
  const reEditNew = (index) => {
    setPendingFiles([newFiles[index]]);
    setEditingIndex(0);
    setEditedResults([]);
    setEditingExistingIdx(null);
    setEditorOpen(true);
    if (onFilesChange) onFilesChange(newFiles.filter((_, i) => i !== index));
  };

  /* ── Edit an existing (saved URL) image ─────────────────────
     Fetch the URL, convert to a File, open the editor.
     On confirm, replace that URL index with the new file.        */
  const editExisting = async (index) => {
    const url = images[index];
    try {
      const res  = await fetch(url);
      const blob = await res.blob();
      const name = url.split('/').pop().split('?')[0] || 'image.jpg';
      const file = new File([blob], name, { type: blob.type || 'image/jpeg' });
      setPendingFiles([file]);
      setEditingIndex(0);
      setEditedResults([]);
      setEditingExistingIdx(index);
      setEditorOpen(true);
    } catch {
      // Fallback: just remove and let user re-upload
      alert('Could not load the image for editing. Please remove it and re-upload.');
    }
  };

  /* ── Editor callbacks ────────────────────────────────────── */
  const handleEditorConfirm = (editedFile) => {
    // Was editing an existing saved image
    if (editingExistingIdx !== null) {
      // Remove the old URL so the edited file replaces it
      const updatedImages = images.filter((_, i) => i !== editingExistingIdx);
      if (onChange) onChange(updatedImages);
      if (onFilesChange) onFilesChange(multiple ? [...newFiles, editedFile] : [editedFile]);
      setEditorOpen(false);
      setPendingFiles([]);
      setEditingExistingIdx(null);
      return;
    }

    const accumulated = [...editedResults, editedFile];
    if (editingIndex + 1 < pendingFiles.length) {
      setEditedResults(accumulated);
      setEditingIndex(i => i + 1);
    } else {
      setEditorOpen(false);
      if (onFilesChange) onFilesChange(multiple ? [...newFiles, ...accumulated] : accumulated);
      setPendingFiles([]);
      setEditedResults([]);
      setEditingIndex(0);
    }
  };

  const confirm = useConfirm();

  const handleEditorClose = () => {
    setEditorOpen(false);
    if (editingExistingIdx === null && editedResults.length && onFilesChange) {
      onFilesChange(multiple ? [...newFiles, ...editedResults] : editedResults);
    }
    setPendingFiles([]);
    setEditedResults([]);
    setEditingIndex(0);
    setEditingExistingIdx(null);
  };

  const removeExisting = async (index) => {
    const confirmed = await confirm({
      title: 'Remove Image',
      message: 'Are you sure you want to remove this image? This will be permanently deleted upon saving.',
      confirmText: 'Remove Image',
      confirmStyle: 'btn-danger'
    });
    if (confirmed && onChange) {
      onChange(images.filter((_, i) => i !== index));
    }
  };

  const removeNew = (index) => { if (onFilesChange) onFilesChange(newFiles.filter((_, i) => i !== index)); };

  const totalCount = images.length + newFiles.length;
  const canAdd     = multiple ? totalCount < maxFiles : totalCount < 1;

  /* ── Render helpers ───────────────────────────────────────── */

  // Banner image card — full-width strip with dynamic aspect ratio
  const bannerAspectCss = (aspectRatio && aspectRatio !== 'free')
    ? aspectRatio.replace(':', '/')
    : '16/9';

  const BannerCard = ({ src, onEdit, onRemove, badge }) => (
    <div className="relative group rounded-lg overflow-hidden border border-line" style={{ aspectRatio: bannerAspectCss, background: 'var(--surface-3)' }}>
      <img src={src} alt="" className="w-full h-full object-cover" />
      {/* Hover overlay */}
      <div className="absolute inset-0 bg-ink/0 group-hover:bg-ink/40 transition-colors flex items-center justify-center gap-2">
        <button
          type="button" onClick={onEdit}
          className="opacity-0 group-hover:opacity-100 transition-opacity btn btn-secondary btn-sm gap-1.5 shadow-md"
        >
          <Pencil size={12} /> Edit
        </button>
        <button
          type="button" onClick={onRemove}
          className="opacity-0 group-hover:opacity-100 transition-opacity btn btn-sm gap-1.5 shadow-md"
          style={{ background: 'var(--bad)', color: 'var(--paper)' }}
        >
          <X size={12} /> Remove
        </button>
      </div>
      {badge && (
        <span className="absolute top-2 left-2 px-2 py-0.5 rounded text-[10px] font-bold shadow-sm" style={{ background: 'var(--accent)', color: 'var(--paper)' }}>
          {badge}
        </span>
      )}
    </div>
  );

  // Circular logo card
  const LogoCard = ({ src, onEdit, onRemove, badge }) => (
    <div className="relative group inline-flex flex-col items-center gap-2">
      <div className="relative">
        <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-line shadow-sm">
          <img src={src} alt="" className="w-full h-full object-cover" />
        </div>
        {/* Hover overlay */}
        <div className="absolute inset-0 rounded-full bg-ink/0 group-hover:bg-ink/40 transition-colors flex items-center justify-center">
          <button
            type="button" onClick={onEdit}
            className="opacity-0 group-hover:opacity-100 transition-opacity w-8 h-8 rounded-full flex items-center justify-center shadow-md"
            style={{ background: 'var(--paper)', color: 'var(--ink)' }}
            title="Edit"
          >
            <Pencil size={13} />
          </button>
        </div>
        <button
          type="button" onClick={onRemove}
          className="absolute -top-1 -right-1 w-6 h-6 rounded-full grid place-items-center shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
          style={{ background: 'var(--bad)', color: 'var(--paper)' }}
        >
          <X size={11} />
        </button>
      </div>
      {badge && (
        <span className="px-2 py-0.5 rounded-full text-[9px] font-bold" style={{ background: badge === 'New' ? 'var(--accent)' : 'var(--surface-3)', color: badge === 'New' ? 'var(--paper)' : 'var(--muted)', border: '1px solid var(--line)' }}>
          {badge}
        </span>
      )}
    </div>
  );

  // Square grid card (product images)
  const GridCard = ({ src, onEdit, onRemove, badge }) => (
    <div className="relative group aspect-square rounded-lg overflow-hidden border border-line">
      <img src={src} alt="" className="w-full h-full object-cover" />
      <div className="absolute inset-0 bg-ink/0 group-hover:bg-ink/50 transition-colors" />
      <div className="absolute inset-0 flex items-center justify-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
        <button type="button" onClick={onEdit} className="w-7 h-7 rounded-md flex items-center justify-center shadow" style={{ background: 'var(--paper)', color: 'var(--ink)' }} title="Edit">
          <Pencil size={12} />
        </button>
        <button type="button" onClick={onRemove} className="w-7 h-7 rounded-md flex items-center justify-center shadow" style={{ background: 'var(--bad)', color: 'var(--paper)' }} title="Remove">
          <X size={12} />
        </button>
      </div>
      {badge && (
        <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded text-[9px] font-bold" style={{ background: badge === 'New' ? 'var(--accent)' : 'rgba(36,27,22,0.7)', color: 'var(--paper)' }}>
          {badge}
        </span>
      )}
    </div>
  );

  return (
    <>
      <div className="space-y-3">
        {/* ── Drop zone ── */}
        {canAdd && (
          <div
            className={`upload-zone p-6 ${dragOver ? 'drag-over' : ''}`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => inputRef.current?.click()}
          >
            <input ref={inputRef} type="file" accept="image/*" multiple={multiple} onChange={handleSelect} className="hidden" />
            <Upload size={22} className="upload-zone-icon mb-2" />
            <p className="text-sm font-medium text-ink">{label}</p>
            <p className="text-xs text-muted mt-1">{hint}</p>
            {multiple && <p className="text-xs text-muted mt-0.5">{totalCount}/{maxFiles} images</p>}
          </div>
        )}

        {/* ── Preview area ── */}
        {totalCount > 0 && (
          <div>
            {/* BANNER layout */}
            {isBanner && (
              <div className="space-y-2">
                {(!multiple && newFiles.length > 0 ? [] : images).map((url, i) => (
                  <BannerCard
                    key={`existing-${i}`}
                    src={url}
                    onEdit={() => editExisting(i)}
                    onRemove={() => removeExisting(i)}
                  />
                ))}
                {newFiles.map((file, i) => (
                  <BannerCard
                    key={`new-${i}`}
                    src={URL.createObjectURL(file)}
                    onEdit={() => reEditNew(i)}
                    onRemove={() => removeNew(i)}
                    badge="New"
                  />
                ))}
              </div>
            )}

            {/* LOGO / CIRCULAR layout */}
            {circular && !isBanner && (
              <div className="flex flex-wrap gap-4">
                {(!multiple && newFiles.length > 0 ? [] : images).map((url, i) => (
                  <LogoCard
                    key={`existing-${i}`}
                    src={url}
                    onEdit={() => editExisting(i)}
                    onRemove={() => removeExisting(i)}
                  />
                ))}
                {newFiles.map((file, i) => (
                  <LogoCard
                    key={`new-${i}`}
                    src={URL.createObjectURL(file)}
                    onEdit={() => reEditNew(i)}
                    onRemove={() => removeNew(i)}
                    badge="New"
                  />
                ))}
              </div>
            )}

            {/* PRODUCT / MULTI-IMAGE grid */}
            {!isBanner && !circular && (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
                {(!multiple && newFiles.length > 0 ? [] : images).map((url, i) => (
                  <GridCard
                    key={`existing-${i}`}
                    src={url}
                    onEdit={() => editExisting(i)}
                    onRemove={() => removeExisting(i)}
                    badge={i === 0 ? 'Cover' : null}
                  />
                ))}
                {newFiles.map((file, i) => (
                  <GridCard
                    key={`new-${i}`}
                    src={URL.createObjectURL(file)}
                    onEdit={() => reEditNew(i)}
                    onRemove={() => removeNew(i)}
                    badge="New"
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Image Editor Modal */}
      <ImageEditorModal
        file={pendingFiles[editingIndex] || null}
        open={editorOpen && pendingFiles.length > 0}
        onClose={handleEditorClose}
        onConfirm={handleEditorConfirm}
        circular={circular}
        aspectRatio={circular ? '1:1' : (aspectRatio || '16:9')}
        previewType={previewType}
        previewContext={previewContext}
      />

      {/* Batch progress chip */}
      {editorOpen && pendingFiles.length > 1 && (
        <div className="fixed bottom-6 right-6 z-[100002] flex items-center gap-2 px-4 py-2.5 rounded-xl shadow-xl text-sm font-semibold"
          style={{ background: 'var(--ink)', color: 'var(--paper)' }}>
          <div className="w-4 h-4 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: 'var(--accent)' }} />
          Editing {editingIndex + 1} of {pendingFiles.length}
        </div>
      )}
    </>
  );
}

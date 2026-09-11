import { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  X, ZoomIn, ZoomOut, RotateCw, Sliders,
  Check, RefreshCw, Move, FlipHorizontal2, FlipVertical2,
} from 'lucide-react';

/**
 * Image Editor Modal
 *
 * The crop ratio is LOCKED to whatever `aspectRatio` prop is passed.
 * There is no crop selector. Admins pan/zoom to frame the shot.
 *
 * @param {'free'|'1:1'|'16:5'|'16:9'|'4:3'} aspectRatio - locked crop ratio
 * @param {boolean} circular - locks to circular 1:1 crop (for logos)
 */

export const BANNER_OPTION_ASPECTS = {
  homepage: '16:9',
  category: '16:7',
  offer: '16:7',
  popup: '16:9',
};

const ASPECT_PRESETS = [
  { id: '16:9', label: '16:9', hint: 'Hero / Popup' },
  { id: '16:7', label: '16:7', hint: 'Panoramic / Offer' },
  { id: '16:10', label: '16:10', hint: 'Editorial' },
  { id: '21:9', label: '21:9', hint: 'Ultrawide' },
  { id: '4:3', label: '4:3', hint: 'Classic' },
  { id: 'free', label: 'Free', hint: 'Custom' },
];

export default function ImageEditorModal({
  file,
  open,
  onClose,
  onConfirm,
  circular = false,
  aspectRatio: defaultAspect = '16:9',
  previewType = 'banner',
  previewContext = {},
}) {
  const canvasRef    = useRef(null);
  const previewRef   = useRef(null);   // small preview canvas in sidebar
  const containerRef = useRef(null);
  const imgRef       = useRef(null);
  const rafRef       = useRef(null);

  const [zoom,       setZoom]       = useState(1);
  const [rotation,   setRotation]   = useState(0);
  const [brightness, setBrightness] = useState(100);
  const [contrast,   setContrast]   = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [flipH,      setFlipH]      = useState(false);
  const [flipV,      setFlipV]      = useState(false);
  const [offset,     setOffset]     = useState({ x: 0, y: 0 });
  const [activeTab,  setActiveTab]  = useState('move');
  const [loaded,     setLoaded]     = useState(false);

  // Tab for banner preview placement switcher (homepage, category, offer, popup)
  const initialBannerTab = ['homepage', 'category', 'offer', 'popup'].includes(previewType)
    ? previewType
    : (previewContext?.type && ['homepage', 'category', 'offer', 'popup'].includes(previewContext.type)
        ? previewContext.type
        : 'homepage');
  const [bannerTab, setBannerTab] = useState(initialBannerTab);

  // Predefined Aspect Ratio state: defaults to option-specific perfect aspect ratio
  const getInitialAspect = () => {
    if (circular) return '1:1';
    if (defaultAspect && defaultAspect !== 'free' && defaultAspect !== '16:5') return defaultAspect;
    if (BANNER_OPTION_ASPECTS[initialBannerTab]) return BANNER_OPTION_ASPECTS[initialBannerTab];
    return '16:9';
  };
  const [currentAspect, setCurrentAspect] = useState(getInitialAspect);

  useEffect(() => {
    if (['homepage', 'category', 'offer', 'popup'].includes(previewType)) {
      setBannerTab(previewType);
    } else if (previewContext?.type && ['homepage', 'category', 'offer', 'popup'].includes(previewContext.type)) {
      setBannerTab(previewContext.type);
    }
  }, [previewType, previewContext?.type]);

  useEffect(() => {
    if (circular) {
      setCurrentAspect('1:1');
    } else if (defaultAspect && defaultAspect !== 'free' && defaultAspect !== '16:5') {
      setCurrentAspect(defaultAspect);
    } else if (BANNER_OPTION_ASPECTS[bannerTab]) {
      setCurrentAspect(BANNER_OPTION_ASPECTS[bannerTab]);
    }
  }, [defaultAspect, circular, bannerTab, open]);

  const drag = useRef({ on: false, sx: 0, sy: 0, ox: 0, oy: 0 });

  const isBrand  = previewType === 'brand';
  const isBanner = (['16:9', '16:7', '16:10', '21:9', '4:3', '16:5'].includes(currentAspect) || ['homepage', 'category', 'offer', 'popup', 'banner'].includes(previewType)) && !isBrand;

  // Handle placement tab click: syncs mockup and auto-adapts aspect ratio
  const handleBannerTabSelect = (tabId) => {
    setBannerTab(tabId);
    if (BANNER_OPTION_ASPECTS[tabId]) {
      setCurrentAspect(BANNER_OPTION_ASPECTS[tabId]);
      setOffset({ x: 0, y: 0 });
    }
  };

  // ── Load image ────────────────────────────────────────────────
  useEffect(() => {
    if (!file || !open) return;
    setLoaded(false);

    // Restore previous edit state if we are re-editing, otherwise reset to default
    setZoom(file.editState?.zoom ?? 1);
    setRotation(file.editState?.rotation ?? 0);
    setBrightness(file.editState?.brightness ?? 100);
    setContrast(file.editState?.contrast ?? 100);
    setSaturation(file.editState?.saturation ?? 100);
    setFlipH(file.editState?.flipH ?? false);
    setFlipV(file.editState?.flipV ?? false);
    setOffset(file.editState?.offset ?? { x: 0, y: 0 });

    // ALWAYS load the original uncropped file so we don't lose image data on re-edits
    const sourceFile = file.originalFile || file;
    const url = URL.createObjectURL(sourceFile);
    const img = new Image();
    img.onload = () => { imgRef.current = img; setLoaded(true); };
    img.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file, open]);

  // ── Crop box calc ─────────────────────────────────────────────
  const getCropBox = useCallback((cw, ch) => {
    const maxW = cw * 0.82, maxH = ch * 0.82;
    if (currentAspect === 'free') return [maxW, maxH];
    const [aw, ah] = currentAspect.split(':').map(Number);
    const r = aw / ah;
    let w = maxW, h = w / r;
    if (h > maxH) { h = maxH; w = h * r; }
    return [w, h];
  }, [currentAspect]);

  // ── Helper: draw image centered with current transforms ───────
  const drawImageTransformed = (ctx, img, cx, cy, scale, fitZoom, fitFlipH, fitFlipV, fitRot, fitOx, fitOy) => {
    const dw = img.naturalWidth  * scale;
    const dh = img.naturalHeight * scale;
    ctx.save();
    ctx.translate(cx + fitOx, cy + fitOy);
    ctx.rotate((fitRot * Math.PI) / 180);
    ctx.scale((fitFlipH ? -1 : 1) * fitZoom, (fitFlipV ? -1 : 1) * fitZoom);
    ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
    ctx.restore();
  };

  // ── Main canvas draw ──────────────────────────────────────────
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const img    = imgRef.current;
    const wrap   = containerRef.current;
    if (!canvas || !img || !wrap) return;

    const dpr  = window.devicePixelRatio || 1;
    const rect = wrap.getBoundingClientRect();
    canvas.width  = rect.width  * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width  = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, rect.width, rect.height);

    const cx = rect.width  / 2;
    const cy = rect.height / 2;

    // Checkerboard background
    const cs = 12;
    for (let y = 0; y < rect.height; y += cs) {
      for (let x = 0; x < rect.width; x += cs) {
        ctx.fillStyle = (Math.floor(x / cs) + Math.floor(y / cs)) % 2 === 0 ? '#e0dbd5' : '#d5d0ca';
        ctx.fillRect(x, y, cs, cs);
      }
    }

    const fitScale = Math.min(
      (rect.width  * 0.78) / img.naturalWidth,
      (rect.height * 0.78) / img.naturalHeight,
    );

    // Dimmed full image (outside crop)
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;
    ctx.globalAlpha = 0.2;
    drawImageTransformed(ctx, img, cx, cy, fitScale, zoom, flipH, flipV, rotation, offset.x, offset.y);
    ctx.globalAlpha = 1;

    // Overlay
    ctx.filter = 'none';
    const [cropW, cropH] = getCropBox(rect.width, rect.height);
    const cropX = (rect.width  - cropW) / 2;
    const cropY = (rect.height - cropH) / 2;
    ctx.fillStyle = 'rgba(36,27,22,0.52)';
    ctx.fillRect(0, 0, rect.width, rect.height);

    // Punch out crop window
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    if (circular) {
      ctx.beginPath();
      ctx.arc(cx, cy, Math.min(cropW, cropH) / 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.roundRect(cropX, cropY, cropW, cropH, 6);
      ctx.fill();
    }
    ctx.restore();

    // Image inside crop
    ctx.save();
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;
    if (circular) {
      ctx.beginPath();
      ctx.arc(cx, cy, Math.min(cropW, cropH) / 2, 0, Math.PI * 2);
    } else {
      ctx.beginPath();
      ctx.roundRect(cropX, cropY, cropW, cropH, 6);
    }
    ctx.clip();
    drawImageTransformed(ctx, img, cx, cy, fitScale, zoom, flipH, flipV, rotation, offset.x, offset.y);
    ctx.restore();

    // Crop border
    ctx.filter = 'none';
    ctx.save();
    if (circular) {
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.min(cropW, cropH) / 2, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(cropX, cropY, cropW, cropH, 6);
      ctx.stroke();
      // Thirds grid
      ctx.strokeStyle = 'rgba(255,255,255,0.13)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 3; i++) {
        ctx.beginPath(); ctx.moveTo(cropX + cropW / 3 * i, cropY); ctx.lineTo(cropX + cropW / 3 * i, cropY + cropH); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cropX, cropY + cropH / 3 * i); ctx.lineTo(cropX + cropW, cropY + cropH / 3 * i); ctx.stroke();
      }
      // L-corner handles
      const hl = 18, hw = 2.5;
      ctx.fillStyle = '#C46B2C';
      [[cropX, cropY, 1, 1], [cropX + cropW, cropY, -1, 1], [cropX, cropY + cropH, 1, -1], [cropX + cropW, cropY + cropH, -1, -1]].forEach(([x, y, sx, sy]) => {
        ctx.fillRect(x - (sx < 0 ? hw : 0), y - (sy < 0 ? hw : 0), hw, hl * sy);
        ctx.fillRect(x - (sx < 0 ? hl : 0), y - (sy < 0 ? hw : 0), hl * sx, hw);
      });
    }
    ctx.restore();

    // Update sidebar preview canvas
    updatePreview(img, fitScale, cropW, cropH);
  }, [zoom, rotation, brightness, contrast, saturation, flipH, flipV, offset, currentAspect, circular, getCropBox, bannerTab, isBanner]);

  // ── Sidebar preview canvas ────────────────────────────────────
  const updatePreview = (img, fitScale, cropW, cropH) => {
    const pv = previewRef.current;
    if (!pv || !img) return;
    const wrap = containerRef.current;
    if (!wrap) return;

    // Output size for preview canvas
    const outW = pv.clientWidth  || 200;
    const [aw, ah] = currentAspect === 'free' ? [16, 9] : currentAspect.split(':').map(Number);
    const aspectVal = (aw && ah) ? aw / ah : 16 / 9;
    const outH = pv.clientHeight || Math.round(outW / aspectVal);
    pv.width  = Math.round(outW * 2);
    pv.height = Math.round(outH * 2);
    const ctx = pv.getContext('2d');
    ctx.scale(2, 2);
    ctx.clearRect(0, 0, outW, outH);

    // Scale factors: map from main canvas crop box to preview output
    const sx = outW / cropW;
    const sy = outH / cropH;

    // The image center relative to crop area center
    const imgCX = outW / 2 + offset.x * sx;
    const imgCY = outH / 2 + offset.y * sy;

    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;

    if (circular) {
      ctx.beginPath();
      ctx.arc(outW / 2, outH / 2, Math.min(outW, outH) / 2, 0, Math.PI * 2);
      ctx.clip();
    } else {
      ctx.beginPath();
      ctx.roundRect(0, 0, outW, outH, 4);
      ctx.clip();
    }

    const dw = img.naturalWidth  * fitScale * sx * zoom;
    const dh = img.naturalHeight * fitScale * sy * zoom;
    ctx.save();
    ctx.translate(imgCX, imgCY);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
    ctx.restore();
  };

  useEffect(() => {
    if (!loaded) return;
    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(draw);
  }, [draw, loaded]);

  // ── Pointer / wheel ───────────────────────────────────────────
  const onPointerDown = (e) => {
    drag.current = { on: true, sx: e.clientX, sy: e.clientY, ox: offset.x, oy: offset.y };
    canvasRef.current?.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e) => {
    if (!drag.current.on) return;
    setOffset({ x: drag.current.ox + e.clientX - drag.current.sx, y: drag.current.oy + e.clientY - drag.current.sy });
  };
  const onPointerUp = () => { drag.current.on = false; };
  const onWheel     = (e) => { e.preventDefault(); setZoom(z => +Math.min(5, Math.max(0.1, z - e.deltaY * 0.001)).toFixed(3)); };

  // ── Export — render-then-extract (guaranteed to match preview) ──
  const handleConfirm = () => {
    const img  = imgRef.current;
    const wrap = containerRef.current;
    if (!img || !wrap) return;

    const rect     = wrap.getBoundingClientRect();
    const dpr      = window.devicePixelRatio || 1;
    const cx       = rect.width  / 2;
    const cy       = rect.height / 2;
    const fitScale = Math.min(
      (rect.width  * 0.78) / img.naturalWidth,
      (rect.height * 0.78) / img.naturalHeight,
    );
    const imgDispW = img.naturalWidth  * fitScale;
    const imgDispH = img.naturalHeight * fitScale;
    const [cropW, cropH] = getCropBox(rect.width, rect.height);
    const cropX = (rect.width  - cropW) / 2;
    const cropY = (rect.height - cropH) / 2;

    // Step 1 — draw image (with all transforms) into a temp canvas at preview size
    const tmp    = document.createElement('canvas');
    tmp.width    = Math.round(rect.width  * dpr);
    tmp.height   = Math.round(rect.height * dpr);
    const tmpCtx = tmp.getContext('2d');
    tmpCtx.scale(dpr, dpr);
    tmpCtx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;
    tmpCtx.save();
    tmpCtx.translate(cx + offset.x, cy + offset.y);
    tmpCtx.rotate((rotation * Math.PI) / 180);
    tmpCtx.scale((flipH ? -1 : 1) * zoom, (flipV ? -1 : 1) * zoom);
    tmpCtx.drawImage(img, -imgDispW / 2, -imgDispH / 2, imgDispW, imgDispH);
    tmpCtx.restore();

    // Step 2 — extract the crop window and scale up to export resolution
    const EXPORT = 1400;
    const [aw, ah] = currentAspect === 'free'
      ? [Math.round(cropW), Math.round(cropH)]
      : currentAspect.split(':').map(Number);
    const ratio = aw / ah;
    const outW  = ratio >= 1 ? EXPORT : Math.round(EXPORT * ratio);
    const outH  = ratio >= 1 ? Math.round(EXPORT / ratio) : EXPORT;

    const out    = document.createElement('canvas');
    out.width    = outW;
    out.height   = outH;
    const outCtx = out.getContext('2d');
    outCtx.imageSmoothingEnabled = true;
    outCtx.imageSmoothingQuality = 'high';
    outCtx.drawImage(
      tmp,
      Math.round(cropX * dpr), Math.round(cropY * dpr),   // source start (device px)
      Math.round(cropW * dpr), Math.round(cropH * dpr),   // source size  (device px)
      0, 0, outW, outH,                                    // fill the output canvas
    );

    out.toBlob(blob => {
      if (blob) {
        const exportedFile = new File([blob], file.name, { type: 'image/jpeg' });
        
        // Save the original file and exact settings so re-edits are lossless
        exportedFile.originalFile = file.originalFile || file;
        exportedFile.editState = { zoom, rotation, brightness, contrast, saturation, flipH, flipV, offset, aspect: currentAspect };
        
        onConfirm(exportedFile);
      }
    }, 'image/jpeg', 0.93);
  };

  const resetAll = () => {
    setZoom(1); setRotation(0); setBrightness(100);
    setContrast(100); setSaturation(100);
    setFlipH(false); setFlipV(false); setOffset({ x: 0, y: 0 });
  };

  if (!open || !file) return null;

  // Tabs
  const TABS = [
    { id: 'move',   icon: Move,     label: 'Move'   },
    { id: 'rotate', icon: RotateCw, label: 'Rotate' },
    { id: 'adjust', icon: Sliders,  label: 'Adjust' },
  ];

  const ratioLabel = circular
    ? 'Circle 1:1'
    : currentAspect === 'free'
      ? 'Free'
      : `${currentAspect.replace(':', '∶')}${isBanner ? ` · ${bannerTab.toUpperCase()}` : ''}`;

  const modal = (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 100001,
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
        backgroundColor: 'rgba(36,27,22,0.65)',
        backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)',
      }}
      onClick={onClose}
    >
      <div
        style={{
          position: 'relative', display: 'flex', flexDirection: 'column',
          width: '100%', maxWidth: 1020, height: 'min(88vh, 620px)',
          background: 'var(--paper)', borderRadius: 10,
          border: '1px solid var(--line)',
          boxShadow: '0 24px 64px rgba(0,0,0,0.28), 0 4px 16px rgba(0,0,0,0.12)',
          overflow: 'hidden',
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 20px', borderBottom: '1px solid var(--line)', flexShrink: 0, background: 'var(--surface-2)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 32, height: 32, borderRadius: 6, background: 'var(--surface-3)', border: '1px solid var(--line)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Move size={14} color="var(--muted)" />
            </div>
            <div>
              <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)', lineHeight: 1.3 }}>Edit Image</p>
              <p style={{ fontSize: 11, color: 'var(--muted)', marginTop: 1 }}>
                {file?.name}
                <span style={{ marginLeft: 8, padding: '1px 6px', borderRadius: 4, fontSize: 9, fontWeight: 700, background: 'var(--accent-wash)', color: 'var(--accent)', border: '1px solid rgba(196,107,44,0.2)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  {ratioLabel}
                </span>
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" onClick={resetAll} className="btn btn-secondary btn-sm" style={{ gap: 6, color: 'var(--muted)' }}>
              <RefreshCw size={12} /> Reset
            </button>
            <button type="button" onClick={onClose} className="btn btn-secondary btn-sm btn-icon">
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>

          {/* Canvas */}
          <div
            ref={containerRef}
            style={{ flex: 1, position: 'relative', overflow: 'hidden', cursor: 'grab', userSelect: 'none', background: '#e0dbd5' }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerLeave={onPointerUp}
            onWheel={onWheel}
          >
            {!loaded && (
              <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                  <div className="animate-spin" style={{ width: 28, height: 28, borderRadius: '50%', border: '2.5px solid var(--accent)', borderTopColor: 'transparent' }} />
                  <p style={{ fontSize: 12, color: 'var(--muted)' }}>Loading…</p>
                </div>
              </div>
            )}
            <canvas ref={canvasRef} style={{ display: loaded ? 'block' : 'none', width: '100%', height: '100%', touchAction: 'none' }} />

            {/* Live readout */}
            {loaded && (
              <div style={{ position: 'absolute', bottom: 12, left: 12, display: 'flex', alignItems: 'center', gap: 8, padding: '5px 10px', borderRadius: 6, background: 'rgba(36,27,22,0.7)', fontSize: 11, fontWeight: 600, color: 'rgba(255,255,255,0.85)', pointerEvents: 'none', backdropFilter: 'blur(4px)' }}>
                <span>{(zoom * 100).toFixed(0)}%</span>
                <span style={{ opacity: 0.35 }}>·</span>
                <span>{rotation}°</span>
                <span style={{ opacity: 0.35 }}>·</span>
                <span>☀ {brightness}%</span>
              </div>
            )}
            {loaded && (
              <div style={{ position: 'absolute', bottom: 12, right: 12, padding: '5px 10px', borderRadius: 6, background: 'rgba(36,27,22,0.7)', fontSize: 11, color: 'rgba(255,255,255,0.7)', pointerEvents: 'none', backdropFilter: 'blur(4px)' }}>
                Scroll to zoom · Drag to pan
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div style={{ width: 232, flexShrink: 0, display: 'flex', flexDirection: 'column', borderLeft: '1px solid var(--line)', background: 'var(--surface-2)' }}>

            {/* Tabs */}
            <div style={{ display: 'flex', borderBottom: '1px solid var(--line)', flexShrink: 0 }}>
              {TABS.map(({ id, icon: Icon, label }) => {
                const active = activeTab === id;
                return (
                  <button key={id} type="button" onClick={() => setActiveTab(id)} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, padding: '10px 4px', color: active ? 'var(--accent)' : 'var(--muted)', position: 'relative', background: 'none', border: 'none', cursor: 'pointer' }}>
                    <Icon size={14} strokeWidth={active ? 2.5 : 2} />
                    <span style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em' }}>{label}</span>
                    {active && <div style={{ position: 'absolute', bottom: 0, left: '20%', right: '20%', height: 2, background: 'var(--accent)', borderRadius: 2 }} />}
                  </button>
                );
              })}
            </div>

            {/* Panel */}
            <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 16, scrollbarWidth: 'none' }}>

              {activeTab === 'move' && <>
                {!circular && (
                  <Field label={`Aspect Ratio · ${currentAspect === 'free' ? 'Free' : currentAspect}`}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5 }}>
                      {ASPECT_PRESETS.map((p) => {
                        const isSelected = currentAspect === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              setCurrentAspect(p.id);
                              setOffset({ x: 0, y: 0 });
                            }}
                            style={{
                              padding: '5px 2px',
                              borderRadius: 6,
                              border: isSelected ? '1.5px solid var(--accent)' : '1px solid var(--line)',
                              background: isSelected ? 'var(--accent-wash, rgba(196,107,44,0.12))' : 'var(--surface-3)',
                              color: isSelected ? 'var(--accent)' : 'var(--ink)',
                              cursor: 'pointer',
                              textAlign: 'center',
                              transition: 'all 0.15s ease',
                            }}
                          >
                            <div style={{ fontSize: 10.5, fontWeight: 700 }}>{p.label}</div>
                            <div style={{ fontSize: 7.5, color: isSelected ? 'var(--accent)' : 'var(--muted)', marginTop: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.hint}</div>
                          </button>
                        );
                      })}
                    </div>
                  </Field>
                )}

                <Field label={`Zoom — ${(zoom * 100).toFixed(0)}%`}>
                  <Slider min={0.1} max={5} step={0.01} value={zoom} onChange={setZoom} />
                  <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                    <MiniBtn onClick={() => setZoom(z => +Math.max(0.1, z - 0.1).toFixed(2))}><ZoomOut size={13} /></MiniBtn>
                    <MiniBtn onClick={() => setZoom(1)}><RefreshCw size={13} /></MiniBtn>
                    <MiniBtn onClick={() => setZoom(z => +Math.min(5, z + 0.1).toFixed(2))}><ZoomIn size={13} /></MiniBtn>
                  </div>
                </Field>
                <Field label="Flip">
                  <div style={{ display: 'flex', gap: 6 }}>
                    <Toggle active={flipH} onClick={() => setFlipH(v => !v)}><FlipHorizontal2 size={13} /> H</Toggle>
                    <Toggle active={flipV} onClick={() => setFlipV(v => !v)}><FlipVertical2 size={13} /> V</Toggle>
                  </div>
                </Field>
                <button type="button" onClick={() => setOffset({ x: 0, y: 0 })} className="btn btn-secondary btn-sm w-full">Re-center</button>
              </>}

              {activeTab === 'rotate' && <>
                <Field label={`Angle — ${rotation}°`}>
                  <Slider min={-180} max={180} step={1} value={rotation} onChange={setRotation} />
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 6, marginTop: 6 }}>
                    {[-90, -45, 45, 90].map(d => (
                      <MiniBtn key={d} onClick={() => setRotation(r => Math.max(-180, Math.min(180, r + d)))}>
                        {d > 0 ? `+${d}°` : `${d}°`}
                      </MiniBtn>
                    ))}
                  </div>
                </Field>
                <button type="button" onClick={() => setRotation(0)} className="btn btn-secondary btn-sm w-full">Reset</button>
              </>}

              {activeTab === 'adjust' && <>
                <Field label={`Brightness — ${brightness}%`}><Slider min={0} max={200} step={1} value={brightness} onChange={setBrightness} /></Field>
                <Field label={`Contrast — ${contrast}%`}><Slider min={0} max={200} step={1} value={contrast} onChange={setContrast} /></Field>
                <Field label={`Saturation — ${saturation}%`}><Slider min={0} max={200} step={1} value={saturation} onChange={setSaturation} /></Field>
                <button type="button" onClick={() => { setBrightness(100); setContrast(100); setSaturation(100); }} className="btn btn-secondary btn-sm w-full">Reset</button>
              </>}
            </div>

            {/* Live site preview */}
            {loaded && (
              <div style={{ padding: '0 14px 14px', flexShrink: 0 }}>
                <p style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--muted)', marginBottom: 8 }}>
                  Preview on site
                </p>

                {/* Banner preview with placement tabs */}
                {isBanner && (
                  <div>
                    {/* Placement switcher tabs */}
                    <div style={{ display: 'flex', gap: 3, marginBottom: 8, background: 'var(--surface-2)', padding: 2, borderRadius: 6, border: '1px solid var(--line)' }}>
                      {[
                        { id: 'homepage', label: 'Homepage', aspect: '16:9' },
                        { id: 'category', label: 'Category', aspect: '16:7' },
                        { id: 'offer', label: 'Offer', aspect: '16:7' },
                        { id: 'popup', label: 'Popup', aspect: '16:9' },
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => handleBannerTabSelect(tab.id)}
                          style={{
                            flex: 1,
                            fontSize: 8.5,
                            fontWeight: 700,
                            padding: '3.5px 0',
                            borderRadius: 4,
                            border: 'none',
                            cursor: 'pointer',
                            background: bannerTab === tab.id ? 'var(--ink)' : 'transparent',
                            color: bannerTab === tab.id ? 'var(--paper)' : 'var(--muted)',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    {/* 1. Homepage Hero Mockup */}
                    {bannerTab === 'homepage' && (
                      <div style={{ borderRadius: 8, overflow: 'hidden', border: '1px solid var(--line)', background: '#FAF7F2', padding: 8, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                          <span style={{ fontSize: 7, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#8A5D3B', background: '#F3ECE2', padding: '1px 5px', borderRadius: 3 }}>
                            Groceries, done properly
                          </span>
                          <span style={{ fontSize: 7, color: 'var(--muted)', fontWeight: 600 }}>Homepage Hero</span>
                        </div>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <p style={{ fontSize: 10, fontWeight: 800, color: '#241B16', lineHeight: 1.2, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                              {previewContext?.title || 'Farm Fresh Produce Deals'}
                            </p>
                            <p style={{ fontSize: 7.5, color: '#736B63', marginTop: 2, display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                              {previewContext?.subtitle || 'Daily harvest delivered in 2 hours'}
                            </p>
                            <div style={{ marginTop: 5, display: 'inline-flex', alignItems: 'center', gap: 3, padding: '2.5px 6px', background: '#C46B2C', color: '#fff', borderRadius: 3, fontSize: 7, fontWeight: 700 }}>
                              Start shopping →
                            </div>
                          </div>
                          <div style={{ width: 88, height: 50, borderRadius: 4, overflow: 'hidden', border: '1px solid rgba(0,0,0,0.08)', flexShrink: 0, background: 'var(--surface-3)', aspectRatio: '16/9' }}>
                            <canvas ref={previewRef} style={{ width: '100%', height: '100%', display: 'block' }} />
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 6, paddingTop: 4, borderTop: '1px solid rgba(0,0,0,0.06)' }}>
                          <span style={{ fontSize: 7, fontWeight: 800, color: '#C46B2C' }}>01</span>
                          <div style={{ width: 14, height: 2, borderRadius: 1, background: '#C46B2C' }} />
                          <span style={{ fontSize: 7, color: 'var(--muted)' }}>02</span>
                          <span style={{ fontSize: 7, color: 'var(--muted)' }}>03</span>
                        </div>
                      </div>
                    )}

                    {/* 2. Category Header Mockup */}
                    {bannerTab === 'category' && (
                      <div style={{ borderRadius: 8, overflow: 'hidden', border: '1px solid var(--line)', background: '#181818', position: 'relative', width: '100%', aspectRatio: '16/7', minHeight: 78, boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
                        <canvas ref={previewRef} style={{ width: '100%', height: '100%', display: 'block', opacity: 0.85 }} />
                        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.2) 60%, rgba(0,0,0,0.5) 100%)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '6px 8px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <span style={{ fontSize: 7, color: 'rgba(255,255,255,0.7)', fontWeight: 500 }}>Home › Categories › Fresh</span>
                            <span style={{ fontSize: 6.5, background: 'rgba(255,255,255,0.25)', color: '#fff', padding: '1px 4px', borderRadius: 2, fontWeight: 600 }}>Category Header</span>
                          </div>
                          <div>
                            <p style={{ fontSize: 10.5, fontWeight: 800, color: '#fff', lineHeight: 1.1, textShadow: '0 1px 2px rgba(0,0,0,0.6)' }}>
                              {previewContext?.title || 'Fresh Fruits & Vegetables'}
                            </p>
                            <p style={{ fontSize: 7.5, color: 'rgba(255,255,255,0.8)', marginTop: 1 }}>
                              {previewContext?.subtitle || 'Handpicked daily · 48 items'}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* 3. Offer Card Mockup */}
                    {bannerTab === 'offer' && (
                      <div style={{ borderRadius: 8, overflow: 'hidden', border: '1px solid var(--line)', background: 'var(--paper)', boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}>
                        <div style={{ position: 'relative', width: '100%', aspectRatio: '16/7', background: 'var(--surface-3)' }}>
                          <canvas ref={previewRef} style={{ width: '100%', height: '100%', display: 'block' }} />
                          <span style={{ position: 'absolute', top: 4, left: 4, background: '#E79A2B', color: '#fff', fontSize: 6.5, fontWeight: 800, padding: '1px 5px', borderRadius: 2, letterSpacing: '0.04em' }}>
                            ⚡ SPECIAL OFFER
                          </span>
                        </div>
                        <div style={{ padding: '6px 8px' }}>
                          <p style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--ink)', lineHeight: 1.2 }}>
                            {previewContext?.title || 'Seasonal Flash Deals'}
                          </p>
                          <p style={{ fontSize: 7.5, color: 'var(--muted)', marginTop: 1 }}>
                            {previewContext?.subtitle || 'Flat 30% OFF on pantry favorites'}
                          </p>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 4, paddingTop: 4, borderTop: '1px dashed var(--line)' }}>
                            <span style={{ fontSize: 7, fontFamily: 'monospace', fontWeight: 700, color: '#E79A2B', background: '#FFF8EB', padding: '1px 4px', borderRadius: 2, border: '1px solid #FFE3B3' }}>
                              SAVE30
                            </span>
                            <span style={{ fontSize: 7, fontWeight: 700, color: 'var(--accent)' }}>Explore Offers →</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* 4. Storefront Popup Mockup */}
                    {bannerTab === 'popup' && (
                      <div style={{ borderRadius: 8, overflow: 'hidden', border: '1px solid var(--line)', background: 'rgba(0,0,0,0.45)', padding: 6, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <div style={{ background: '#fff', borderRadius: 6, overflow: 'hidden', width: '100%', boxShadow: '0 4px 12px rgba(0,0,0,0.25)' }}>
                          <div style={{ position: 'relative', width: '100%', aspectRatio: '16/9', background: 'var(--surface-3)' }}>
                            <canvas ref={previewRef} style={{ width: '100%', height: '100%', display: 'block' }} />
                            <span style={{ position: 'absolute', top: 3, right: 4, width: 12, height: 12, borderRadius: '50%', background: 'rgba(0,0,0,0.5)', color: '#fff', fontSize: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', lineHeight: 1 }}>
                              ×
                            </span>
                          </div>
                          <div style={{ padding: '6px 8px', textAlign: 'center' }}>
                            <p style={{ fontSize: 9.5, fontWeight: 800, color: '#1a1a1a', lineHeight: 1.1 }}>
                              {previewContext?.title || 'Special Welcome Gift!'}
                            </p>
                            <p style={{ fontSize: 7.5, color: '#666', marginTop: 1 }}>
                              {previewContext?.subtitle || 'Get ₹150 off your first 3 orders'}
                            </p>
                            <div style={{ marginTop: 5, padding: '2.5px 0', background: '#D94C3D', color: '#fff', borderRadius: 3, fontSize: 7.5, fontWeight: 700 }}>
                              Claim Offer Now
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Brand Banner preview (when explicitly brand) */}
                {isBrand && (
                  <div style={{ borderRadius: 8, overflow: 'hidden', border: '1px solid var(--line)', background: 'var(--paper)', boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}>
                    <div style={{ position: 'relative', height: 60 }}>
                      <canvas ref={previewRef} style={{ width: '100%', height: 60, display: 'block' }} />
                      <div style={{
                        position: 'absolute', bottom: -14, left: 12,
                        width: 28, height: 28, borderRadius: '50%',
                        background: 'var(--paper)', border: '2px solid var(--paper)',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 7, fontWeight: 700, color: 'var(--muted)',
                      }}>LOGO</div>
                    </div>
                    <div style={{ padding: '18px 12px 10px' }}>
                      <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink)' }}>{previewContext?.title || 'Brand Name'}</p>
                      <p style={{ fontSize: 9, color: 'var(--muted)', marginTop: 1 }}>{previewContext?.subtitle || '/slug · 44 products'}</p>
                    </div>
                  </div>
                )}

                {/* Logo circular preview */}
                {circular && (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                    <canvas
                      ref={previewRef}
                      style={{ width: 80, height: 80, borderRadius: '50%', border: '1px solid var(--line)', display: 'block', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}
                    />
                    <p style={{ fontSize: 9, color: 'var(--muted)' }}>As it appears on site</p>
                  </div>
                )}

                {/* Generic (product images) */}
                {!isBanner && !isBrand && !circular && (
                  <div style={{ borderRadius: 8, overflow: 'hidden', border: '1px solid var(--line)' }}>
                    <canvas ref={previewRef} style={{ width: '100%', height: 120, display: 'block' }} />
                  </div>
                )}
              </div>
            )}

            {/* Action buttons */}
            <div style={{ padding: 14, borderTop: '1px solid var(--line)', display: 'flex', gap: 8, flexShrink: 0 }}>
              <button type="button" onClick={onClose} className="btn btn-secondary" style={{ flex: 1 }}>Cancel</button>
              <button type="button" onClick={handleConfirm} className="btn btn-primary" style={{ flex: 1 }}>
                <Check size={14} /> Apply
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}

/* ── Helpers ──────────────────────────────────────────────────── */
function Field({ label, children }) {
  return (
    <div>
      <p className="form-label" style={{ marginBottom: 8 }}>{label}</p>
      {children}
    </div>
  );
}
function Slider({ min, max, step, value, onChange }) {
  const pct = ((value - min) / (max - min)) * 100;
  return <input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(+e.target.value)} className="img-slider w-full" style={{ '--p': `${pct}%` }} />;
}
function MiniBtn({ onClick, children }) {
  return <button type="button" onClick={onClick} className="btn btn-secondary btn-sm" style={{ flex: 1, padding: '0 6px', justifyContent: 'center' }}>{children}</button>;
}
function Toggle({ active, onClick, children }) {
  return <button type="button" onClick={onClick} className={`btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}`} style={{ flex: 1, justifyContent: 'center', gap: 5 }}>{children}</button>;
}

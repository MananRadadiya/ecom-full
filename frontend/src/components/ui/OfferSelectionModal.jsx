'use client';

import { X, Tag, Check, Sparkles, CloudRain } from 'lucide-react';
import { formatPrice } from '@/lib/formatters';
import { useEffect, useState, useRef } from 'react';

/* ─── Mini confetti burst inside the modal card ─── */
function ModalConfetti({ trigger }) {
  const canvasRef = useRef(null);
  const animRef = useRef(null);

  useEffect(() => {
    if (!trigger || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;

    const colors = [
      '#e8734a', '#d4603b', '#f0a868', '#ffd166',
      '#06d6a0', '#118ab2', '#ef476f', '#8338ec',
      '#ff6b6b', '#4ecdc4', '#ffe66d'
    ];

    const particles = [];
    const count = 80;

    // Burst from center
    const cx = canvas.width / 2;
    const cy = canvas.height * 0.35;

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const speed = Math.random() * 6 + 3;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2,
        w: Math.random() * 7 + 3,
        h: Math.random() * 4 + 2,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: Math.random() * 360,
        rotSpeed: (Math.random() - 0.5) * 15,
        opacity: 1,
        shape: Math.random() > 0.4 ? 'rect' : 'circle',
      });
    }

    let frame = 0;
    const maxFrames = 100;

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      frame++;
      const fadeOut = frame > maxFrames - 30 ? (maxFrames - frame) / 30 : 1;

      particles.forEach(p => {
        p.y += p.vy;
        p.x += p.vx;
        p.vy += 0.12;
        p.vx *= 0.99;
        p.rotation += p.rotSpeed;

        ctx.save();
        ctx.globalAlpha = p.opacity * fadeOut;
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.fillStyle = p.color;
        if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
        ctx.restore();
      });

      if (frame < maxFrames) {
        animRef.current = requestAnimationFrame(draw);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }

    animRef.current = requestAnimationFrame(draw);
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [trigger]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 50,
        pointerEvents: 'none',
        borderRadius: 'inherit',
      }}
    />
  );
}

/* ─── Sad rain effect when offer removed ─── */
function SadRain({ trigger }) {
  const canvasRef = useRef(null);
  const animRef = useRef(null);

  useEffect(() => {
    if (!trigger || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;

    const colors = [
      '#6b7b8d', '#5e7285', '#7a8fa3', '#8b95a5',
      '#4a5e73', '#536878', '#6e8898', '#3d5467',
    ];

    const particles = [];
    const count = 120;

    // Spawn drops across the full width, starting above the canvas
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: -(Math.random() * canvas.height * 0.6 + 20),
        vy: Math.random() * 3 + 2.5,
        vx: (Math.random() - 0.5) * 0.6,
        radius: Math.random() * 5 + 4,
        tailLen: Math.random() * 25 + 25,
        color: colors[Math.floor(Math.random() * colors.length)],
        opacity: Math.random() * 0.4 + 0.5,
        wobble: Math.random() * Math.PI * 2,
        wobbleSpeed: Math.random() * 0.04 + 0.015,
        delay: Math.random() * 30, // stagger the start
      });
    }

    let frame = 0;
    const maxFrames = 180;

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      frame++;

      // Subtle dark wash overlay that fades in and out
      const washIn = Math.min(1, frame / 25);
      const washOut = frame > maxFrames - 40 ? (maxFrames - frame) / 40 : 1;
      const washAlpha = 0.08 * washIn * washOut;
      ctx.fillStyle = `rgba(30, 40, 55, ${washAlpha})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const fadeOut = frame > maxFrames - 45 ? (maxFrames - frame) / 45 : 1;

      particles.forEach(p => {
        // Skip if still in delay period
        if (frame < p.delay) return;

        p.y += p.vy;
        p.wobble += p.wobbleSpeed;
        p.x += p.vx + Math.sin(p.wobble) * 0.5;

        // Respawn at top if fallen below canvas (continuous rain)
        if (p.y > canvas.height + 20 && frame < maxFrames - 50) {
          p.y = -(Math.random() * 40 + 10);
          p.x = Math.random() * canvas.width;
        }

        ctx.save();
        ctx.globalAlpha = p.opacity * fadeOut;

        // Rain streak gradient
        const grad = ctx.createLinearGradient(p.x, p.y - p.tailLen, p.x, p.y + p.radius);
        grad.addColorStop(0, 'transparent');
        grad.addColorStop(0.3, p.color + '40');
        grad.addColorStop(0.7, p.color + 'AA');
        grad.addColorStop(1, p.color);

        // Thick rain streak
        ctx.strokeStyle = grad;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - p.tailLen);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();

        // Large teardrop at the bottom
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();

        // Inner highlight on drop for depth
        ctx.fillStyle = 'rgba(255,255,255,0.15)';
        ctx.beginPath();
        ctx.arc(p.x - p.radius * 0.25, p.y - p.radius * 0.25, p.radius * 0.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      });

      if (frame < maxFrames) {
        animRef.current = requestAnimationFrame(draw);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }

    animRef.current = requestAnimationFrame(draw);
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [trigger]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 50,
        pointerEvents: 'none',
        borderRadius: 'inherit',
      }}
    />
  );
}

export default function OfferSelectionModal({ isOpen, onClose, availableOffers, applyOffer, removeOffer, appliedOfferId, manualOfferId }) {
  const [justApplied, setJustApplied] = useState(null); // track which offer just got applied
  const [justRemoved, setJustRemoved] = useState(false); // track removal animation
  const [confettiKey, setConfettiKey] = useState(0);
  const [sadRainKey, setSadRainKey] = useState(0);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
      document.documentElement.style.overflow = 'unset';
      setJustApplied(null);
      setJustRemoved(false);
    }
    return () => {
      document.body.style.overflow = 'unset';
      document.documentElement.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleApply = async (offerId) => {
    // Clear removal state
    setJustRemoved(false);
    // Clear first so re-applying the same offer still triggers the celebrate animation
    setJustApplied(null);
    await applyOffer(offerId);
    // Use a microtask to ensure React has committed the null state before setting the new value
    await new Promise(r => setTimeout(r, 0));
    setJustApplied(offerId);
    setConfettiKey(k => k + 1);
  };

  const handleRemove = async () => {
    setJustApplied(null);
    setJustRemoved(true);
    setSadRainKey(k => k + 1);
    await removeOffer();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-6 bg-black/60 backdrop-blur-md transition-opacity">
      {/* Click away overlay */}
      <div className="absolute inset-0" onClick={onClose} />

      {/* Modal Content */}
      <div
        className="offer-modal relative w-full sm:max-w-4xl bg-paper rounded-t-3xl sm:rounded-3xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.3)] border border-line-strong/10 flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
        style={{ animation: 'offerModalIn 0.35s cubic-bezier(0.22,1,0.36,1) both' }}
      >
        {/* Confetti inside modal */}
        <ModalConfetti trigger={confettiKey} />
        <SadRain trigger={sadRainKey} />

        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-line shrink-0">
          <h2 className="font-sans text-lg font-bold flex items-center gap-2">
            <Tag size={20} className="text-accent" />
            Available Offers
          </h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-surface-2 hover:bg-surface-3 transition-colors text-muted hover:text-ink"
            aria-label="Close offers"
          >
            <X size={18} />
          </button>
        </div>

        {/* Success banner when offer applied */}
        {justApplied && !justRemoved && (
          <div className="offer-success-banner">
            <Sparkles size={16} />
            <span>Offer applied successfully!</span>
          </div>
        )}

        {/* Sad banner when offer removed */}
        {justRemoved && (
          <div className="offer-removed-banner">
            <CloudRain size={16} />
            <span>Offer removed… maybe next time!</span>
          </div>
        )}

        {/* Scrollable Body */}
        <div className="p-4 sm:p-6 overflow-y-auto bg-surface-1 sm:bg-transparent rounded-b-3xl">
          {availableOffers?.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {availableOffers.map(offer => {
                const wasJustApplied = justApplied === offer.id;
                const isApplied = offer.isApplied || String(appliedOfferId) === String(offer.id) || String(manualOfferId) === String(offer.id) || wasJustApplied;
                const isManual = String(manualOfferId) === String(offer.id) || wasJustApplied;
                const isAutoApplied = isApplied && !isManual;
                const isEligible = offer.eligible;

                return (
                  <div
                    key={offer.id}
                    className={`offer-card ${isApplied ? 'offer-card--applied' : isEligible ? 'offer-card--eligible' : 'offer-card--locked'} ${wasJustApplied ? 'offer-card--celebrate' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <div className="offer-card-title">
                          {isApplied && <span className="offer-card-check"><Check size={14} /></span>}
                          {offer.title}
                        </div>
                        <div className="offer-card-type">
                          {offer.type === 'bogo' ? (
                            `Buy ${offer.buyQuantity || 1} Get ${offer.getQuantity || 1} Free`
                          ) : offer.type === 'combo' || offer.type === 'bundle' ? (
                            `Combo Deal`
                          ) : offer.discountType === 'percentage' ? (
                            `${offer.discountValue}% OFF`
                          ) : offer.discountType === 'freeDelivery' ? (
                            `Free Delivery`
                          ) : (
                            `Flat ₹${offer.discountValue} OFF`
                          )}
                        </div>
                      </div>

                      {isApplied ? (
                        isManual ? (
                          <button onClick={handleRemove} className="offer-card-btn offer-card-btn--remove">Remove</button>
                        ) : (
                          <span className="offer-card-auto-badge">Auto-Applied</span>
                        )
                      ) : isEligible ? (
                        <button onClick={() => handleApply(offer.id)} className="offer-card-btn offer-card-btn--apply">Apply</button>
                      ) : (
                        <button disabled className="offer-card-btn offer-card-btn--locked opacity-50 cursor-not-allowed bg-gray-200 text-gray-500">Locked</button>
                      )}
                    </div>

                    <div className="mt-auto pt-3">
                      {isEligible ? (
                        <p className={`offer-card-msg ${isApplied ? 'offer-card-msg--applied' : ''}`}>
                          {isApplied ? (isAutoApplied ? '✓ Best offer applied • ' : '✓ Applied • ') : ''}{offer.message}
                        </p>
                      ) : (
                        <div>
                          <p className="offer-card-msg offer-card-msg--locked">{offer.message}</p>
                          {offer.remainingAmount > 0 && (
                            <div className="offer-card-progress">
                              <div
                                className="offer-card-progress-fill"
                                style={{ width: `${Math.min(100, Math.max(0, 100 - (offer.remainingAmount / offer.minPurchase) * 100))}%` }}
                              />
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-10 text-muted">
              <Tag size={40} className="mx-auto mb-3 opacity-20" />
              <p>No offers available at the moment.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

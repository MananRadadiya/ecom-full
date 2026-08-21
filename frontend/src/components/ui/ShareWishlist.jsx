'use client';

import { useState } from 'react';
import { Share2, Link as LinkIcon, Check, X } from 'lucide-react';

export default function ShareWishlist({ url }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const shareUrl = url || (typeof window !== 'undefined' ? window.location.href : '');
  const text = 'Check out my GroceryHub wishlist';

  const nativeShare = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: 'My GroceryHub wishlist', text, url: shareUrl }); return; }
      catch { /* user cancelled — fall through to menu */ }
    }
    setOpen(true);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch { /* ignore */ }
  };

  const socials = [
    { label: 'WhatsApp', href: `https://wa.me/?text=${encodeURIComponent(`${text} ${shareUrl}`)}` },
    { label: 'Telegram', href: `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(text)}` },
    { label: 'X', href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(shareUrl)}` },
    { label: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}` },
  ];

  return (
    <div className="relative">
      <button onClick={nativeShare} className="btn btn-ghost btn-sm">
        <Share2 size={15} /> Share
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 mt-2 w-64 bg-paper border border-line rounded-md shadow-subtle z-50 p-3 animate-fade-in">
            <div className="flex items-center justify-between mb-2">
              <span className="text-eyebrow uppercase font-semibold text-muted">Share wishlist</span>
              <button onClick={() => setOpen(false)} className="text-muted hover:text-ink"><X size={15} /></button>
            </div>
            <button onClick={copy} className="w-full flex items-center gap-2 px-3 py-2.5 rounded-sm text-sm hover:bg-surface-2 transition-colors">
              {copied ? <Check size={16} className="text-accent" /> : <LinkIcon size={16} />}
              {copied ? 'Link copied' : 'Copy link'}
            </button>
            {socials.map((s) => (
              <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer"
                className="block px-3 py-2.5 rounded-sm text-sm hover:bg-surface-2 transition-colors">
                {s.label}
              </a>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
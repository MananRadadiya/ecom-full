'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { X, ScanBarcode } from 'lucide-react';

export default function BarcodeScanner({ onScan, onClose }) {
  const [manualBarcode, setManualBarcode] = useState('');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Background scroll disable & Escape key listener
  useEffect(() => {
    const originalBodyOverflow = document.body.style.overflow;
    const originalHtmlOverflow = document.documentElement.style.overflow;

    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalBodyOverflow;
      document.documentElement.style.overflow = originalHtmlOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  // html5-qrcode scanner initialization
  useEffect(() => {
    if (!mounted) return;

    let scanner = null;
    try {
      const element = document.getElementById('reader');
      if (!element) return;

      scanner = new Html5QrcodeScanner('reader', {
        qrbox: { width: 250, height: 150 },
        fps: 10,
        aspectRatio: 1.333,
      });

      scanner.render(
        (text) => {
          if (scanner) {
            scanner.clear().catch(() => {});
          }
          onScan(text);
        },
        () => {
          // continuous scan errors ignored
        }
      );
    } catch (err) {
      console.error('Html5QrcodeScanner init error:', err);
    }

    return () => {
      if (scanner) {
        scanner.clear().catch(() => {});
      }
    };
  }, [mounted, onScan]);

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (manualBarcode.trim()) {
      onScan(manualBarcode.trim());
    }
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-[rgba(28,25,23,0.65)] backdrop-blur-md animate-barcode-scanner-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="barcode-modal-title"
    >
      <div
        className="relative w-full max-w-[420px] bg-paper rounded-[20px] p-6 border border-[#2c221a]/10 shadow-[0_24px_48px_-12px_rgba(28,25,23,0.25),0_4px_16px_rgba(28,25,23,0.08)] max-h-[90vh] overflow-y-auto animate-barcode-scanner-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute right-4 top-4 w-8 h-8 rounded-full bg-surface-2 hover:bg-surface-3 flex items-center justify-center text-muted hover:text-ink transition-colors z-10"
          aria-label="Close barcode scanner"
        >
          <X size={18} />
        </button>

        <div className="flex items-center gap-3 mb-4 pr-8">
          <div className="w-9 h-9 rounded-xl bg-accent/10 text-accent flex items-center justify-center shrink-0">
            <ScanBarcode size={20} />
          </div>
          <div>
            <h3 id="barcode-modal-title" className="font-semibold text-base text-ink leading-tight">
              Scan Product Barcode
            </h3>
            <p className="text-xs text-muted mt-0.5">Point camera at barcode or upload an image</p>
          </div>
        </div>

        <div id="reader" className="w-full min-h-[220px] bg-surface-2 rounded-xl overflow-hidden border border-line"></div>

        <div className="mt-4 pt-4 border-t border-line">
          <p className="text-xs font-medium text-muted mb-2.5 text-center">Or enter barcode manually</p>
          <form onSubmit={handleManualSubmit} className="flex gap-2">
            <input
              type="text"
              value={manualBarcode}
              onChange={(e) => setManualBarcode(e.target.value)}
              placeholder="e.g. 8901030382001"
              className="flex-1 px-3.5 py-2.5 bg-surface-2 border border-line rounded-xl text-sm outline-none text-ink placeholder:text-muted/70 focus:border-ink focus:bg-paper transition-all"
            />
            <button
              type="submit"
              disabled={!manualBarcode.trim()}
              className="px-4 py-2.5 bg-ink text-paper rounded-xl text-sm font-semibold hover:bg-ink/90 active:scale-95 transition-all disabled:opacity-40 disabled:pointer-events-none shrink-0"
            >
              Submit
            </button>
          </form>
        </div>
      </div>
    </div>
  );

  if (!mounted || typeof document === 'undefined') return null;

  return createPortal(modalContent, document.body);
}

import { useEffect, useState } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { X } from 'lucide-react';

export default function BarcodeScanner({ onScan, onClose }) {
  const [manualBarcode, setManualBarcode] = useState('');

  useEffect(() => {
    const scanner = new Html5QrcodeScanner('reader', {
      qrbox: { width: 250, height: 150 },
      fps: 5,
    });

    scanner.render(
      (text) => {
        scanner.clear();
        onScan(text);
      },
      () => {
        // continuous errors ignored
      }
    );

    return () => {
      scanner.clear().catch(console.error);
    };
  }, [onScan]);

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (manualBarcode.trim()) {
      onScan(manualBarcode.trim());
    }
  };

  return (
    <div className="fixed inset-0 z-[80] bg-ink/80 flex items-center justify-center p-4 animate-fade-in" onClick={onClose}>
      <div className="bg-paper p-6 rounded-md w-full max-w-sm relative" onClick={e => e.stopPropagation()}>
        <button onClick={onClose} className="absolute right-4 top-4 text-muted hover:text-ink z-10">
          <X size={20} />
        </button>
        <h3 className="font-semibold mb-4 text-center">Scan Product Barcode</h3>
        
        <div id="reader" className="w-full min-h-[250px] bg-surface-2 rounded-sm overflow-hidden"></div>
        
        <div className="mt-4 pt-4 border-t border-line text-center">
          <p className="text-sm text-muted mb-2">Or enter barcode manually</p>
          <form onSubmit={handleManualSubmit} className="flex gap-2">
            <input 
              type="text" 
              value={manualBarcode} 
              onChange={e => setManualBarcode(e.target.value)} 
              placeholder="Enter barcode number" 
              className="flex-1 px-3 py-2 border border-line rounded-sm text-sm outline-none focus:border-ink"
            />
            <button type="submit" className="btn btn-primary btn-sm shrink-0">Submit</button>
          </form>
        </div>
      </div>
    </div>
  );
}

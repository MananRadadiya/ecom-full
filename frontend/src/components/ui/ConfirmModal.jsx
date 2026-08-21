import { X } from 'lucide-react';
import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Select from './Select';

export default function ConfirmModal({ isOpen, title, message, onConfirm, onCancel, confirmText = 'Confirm', confirmStyle = 'btn-danger', isPrompt, promptPlaceholder, promptType = 'text', promptOptions = [] }) {
  const [inputValue, setInputValue] = useState('');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setInputValue('');
      // Disable background scrolling when modal is open
      const originalBodyOverflow = document.body.style.overflow;
      const originalHtmlOverflow = document.documentElement.style.overflow;
      
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
      
      return () => {
        document.body.style.overflow = originalBodyOverflow;
        document.documentElement.style.overflow = originalHtmlOverflow;
      };
    }
  }, [isOpen]);

  const handleConfirm = () => {
    onConfirm(isPrompt ? inputValue : true);
  };

  if (!isOpen || !mounted) return null;

  return createPortal( 
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-md animate-fade-in" onClick={onCancel} />
      <div onClick={(e) => e.stopPropagation()} className="bg-paper rounded-md w-full max-w-sm relative p-6 shadow-xl border border-line animate-scale-in z-10">
        <button onClick={onCancel} className="absolute right-4 top-4 text-muted hover:text-ink transition-colors">
            <X size={20} />
          </button>
          <h3 className="text-lg font-bold text-ink mb-2">{title}</h3>
          <p className="text-sm text-muted mb-4">{message}</p>
          
          {isPrompt && promptType === 'text' && (
            <input 
              type="text" 
              className="form-input w-full mb-4" 
              placeholder={promptPlaceholder} 
              value={inputValue} 
              onChange={e => setInputValue(e.target.value)} 
              autoFocus
              onKeyDown={e => e.key === 'Enter' && handleConfirm()}
            />
          )}

          {isPrompt && promptType === 'select' && (
            <div className="mb-4">
              <Select
                options={promptOptions}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
              />
            </div>
          )}
          
          <div className="flex justify-end gap-2 mt-4">
            <button onClick={onCancel} className="btn btn-secondary">Cancel</button>
            <button onClick={handleConfirm} className={`btn ${confirmStyle}`}>{confirmText}</button>
          </div>
        </div>
    </div>,
    document.body
  );
}

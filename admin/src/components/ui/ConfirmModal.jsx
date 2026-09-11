import { X } from 'lucide-react';
import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Select from './Select';

export default function ConfirmModal({
  isOpen,
  title,
  message,
  onConfirm,
  onCancel,
  confirmText = 'Confirm',
  confirmStyle = 'btn-danger',
  isPrompt,
  promptPlaceholder,
  promptType = 'text',
  promptOptions = []
}) {
  const [inputValue, setInputValue] = useState('');

  useEffect(() => {
    if (isOpen) {
      setInputValue('');
    }
  }, [isOpen, promptType, promptOptions]);

  // Keyboard shortcut: Escape to cancel
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel]);

  const handleConfirm = () => {
    onConfirm(isPrompt ? inputValue : true);
  };

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 overflow-y-auto"
      onClick={onCancel}
      style={{ zIndex: 200000 }}
    >
      <div
        className="fixed inset-0 animate-fade-in pointer-events-none"
        style={{ background: 'rgba(20, 15, 12, 0.65)', backdropFilter: 'blur(6px)', zIndex: 200000 }}
      />
      <div className="flex min-h-full items-center justify-center p-4 relative" style={{ zIndex: 200001 }}>
        <div
          onClick={(e) => e.stopPropagation()}
          className="bg-surface-3 rounded-2xl w-full max-w-sm relative p-6 shadow-2xl border border-line animate-scale-in"
        >
          <button
            onClick={onCancel}
            className="absolute right-4 top-4 text-muted hover:text-ink w-7 h-7 rounded-lg grid place-items-center transition-colors hover:bg-surface-2"
          >
            <X size={18} />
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
      </div>
    </div>,
    document.body
  );
}

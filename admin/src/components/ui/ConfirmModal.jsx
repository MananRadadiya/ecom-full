import { X } from 'lucide-react';
import { useState, useEffect } from 'react';
import Select from './Select';

export default function ConfirmModal({ isOpen, title, message, onConfirm, onCancel, confirmText = 'Confirm', confirmStyle = 'btn-danger', isPrompt, promptPlaceholder, promptType = 'text', promptOptions = [] }) {
  const [inputValue, setInputValue] = useState('');

  useEffect(() => {
    if (isOpen) {
      setInputValue('');
    }
  }, [isOpen, promptType, promptOptions]);

  const handleConfirm = () => {
    onConfirm(isPrompt ? inputValue : true);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" onClick={onCancel}>
      <div className="fixed inset-0 bg-surface-2/80 backdrop-blur-sm animate-fade-in pointer-events-none" />
      <div className="flex min-h-full items-center justify-center p-4">
        <div onClick={(e) => e.stopPropagation()} className="bg-surface-3 rounded-md w-full max-w-sm relative p-6 shadow-xl border border-line animate-scale-in">
          <button onClick={onCancel} className="absolute right-4 top-4 text-muted hover:text-ink">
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
      </div>
    </div>
  );
}

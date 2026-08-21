import { createContext, useContext, useState, useCallback } from 'react';
import ConfirmModal from '../components/ui/ConfirmModal';

const ConfirmContext = createContext(null);

export function ConfirmProvider({ children }) {
  const [state, setState] = useState({ isOpen: false, title: '', message: '', confirmText: 'Confirm', confirmStyle: 'btn-danger' });
  const [resolver, setResolver] = useState(null);

  const confirm = useCallback((options) => {
    return new Promise((resolve) => {
      setState({
        title: 'Confirm',
        message: 'Are you sure?',
        confirmText: 'Confirm',
        confirmStyle: 'btn-danger',
        isPrompt: false,
        promptPlaceholder: '',
        promptType: 'text',
        promptOptions: [],
        ...options,
        isOpen: true,
      });
      setResolver(() => resolve);
    });
  }, []);

  const onConfirm = useCallback((value = true) => {
    setState(s => ({ ...s, isOpen: false }));
    if (resolver) resolver(value);
  }, [resolver]);

  const onCancel = useCallback(() => {
    setState(s => ({ ...s, isOpen: false }));
    if (resolver) resolver(false);
  }, [resolver]);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <ConfirmModal {...state} onConfirm={onConfirm} onCancel={onCancel} />
    </ConfirmContext.Provider>
  );
}

export const useConfirm = () => {
  const context = useContext(ConfirmContext);
  if (!context) throw new Error('useConfirm must be used within ConfirmProvider');
  return context;
};

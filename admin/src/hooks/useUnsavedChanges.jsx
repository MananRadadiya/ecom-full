import { useEffect, useState } from 'react';
import { useBlocker } from 'react-router-dom';
import ChangesSummaryModal from '../components/ui/ChangesSummaryModal';

/**
 * Blocks navigation when `isDirty` is true.
 * Shows a `ChangesSummaryModal` with the provided `changes` diff.
 */
export function useUnsavedChanges(isDirty, changes = []) {
  const [modalOpen, setModalOpen] = useState(false);
  const [pendingBlocker, setPendingBlocker] = useState(null);

  // Block internal React Router navigation
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isDirty && currentLocation.pathname !== nextLocation.pathname
  );

  useEffect(() => {
    if (blocker.state === 'blocked') {
      // Stash the blocker and open our custom modal
      setPendingBlocker(blocker);
      setModalOpen(true);
    }
  }, [blocker.state]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleConfirm = () => {
    setModalOpen(false);
    pendingBlocker?.proceed();
    setPendingBlocker(null);
  };

  const handleCancel = () => {
    setModalOpen(false);
    pendingBlocker?.reset();
    setPendingBlocker(null);
  };

  // Block external browser navigation (reloads, closing tab)
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = '';
        return '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  // Render the modal inline (returned for the form to place in the tree)
  const UnsavedModal = (
    <ChangesSummaryModal
      isOpen={modalOpen}
      title="Unsaved Changes"
      message="You're about to leave with unsaved changes. Here's what you'll lose:"
      changes={changes}
      confirmText="Leave Anyway"
      confirmStyle="btn-danger"
      onConfirm={handleConfirm}
      onCancel={handleCancel}
    />
  );

  return { UnsavedModal };
}

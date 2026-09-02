import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import ConfirmModal from '@/components/ui/ConfirmModal';

// ConfirmModal uses createPortal — provide a real DOM body target.
// next/jest with jsdom sets up document.body so portals work by default.

describe('ConfirmModal', () => {
  it('renders nothing when isOpen is false', () => {
    const { container } = render(
      <ConfirmModal isOpen={false} title="Test Modal" message="Test message" onCancel={() => {}} onConfirm={() => {}} />
    );
    // Component renders null → portal never mounts
    expect(screen.queryByText('Test Modal')).not.toBeInTheDocument();
  });

  it('renders title and message when isOpen is true', () => {
    render(
      <ConfirmModal
        isOpen={true}
        title="Delete Item"
        message="Are you sure you want to delete this item?"
        onCancel={jest.fn()}
        onConfirm={jest.fn()}
        confirmText="Yes, delete it"
      />
    );
    expect(screen.getByText('Delete Item')).toBeInTheDocument();
    expect(screen.getByText('Are you sure you want to delete this item?')).toBeInTheDocument();
  });

  it('calls onConfirm when Confirm button is clicked', () => {
    const handleConfirm = jest.fn();
    render(
      <ConfirmModal
        isOpen={true}
        title="Delete Item"
        message="Are you sure?"
        onCancel={jest.fn()}
        onConfirm={handleConfirm}
        confirmText="Yes, delete it"
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete it' }));
    expect(handleConfirm).toHaveBeenCalledTimes(1);
  });

  it('calls onCancel when Cancel button is clicked', () => {
    const handleCancel = jest.fn();
    render(
      <ConfirmModal
        isOpen={true}
        title="Delete Item"
        message="Are you sure?"
        onCancel={handleCancel}
        onConfirm={jest.fn()}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(handleCancel).toHaveBeenCalledTimes(1);
  });

  it('does not call onConfirm when Cancel is clicked', () => {
    const handleConfirm = jest.fn();
    render(
      <ConfirmModal
        isOpen={true}
        title="Confirm"
        message="Really?"
        onCancel={jest.fn()}
        onConfirm={handleConfirm}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(handleConfirm).not.toHaveBeenCalled();
  });
});

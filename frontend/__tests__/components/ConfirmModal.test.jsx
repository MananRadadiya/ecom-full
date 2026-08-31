import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import ConfirmModal from '../../../src/components/ui/ConfirmModal';

describe('ConfirmModal', () => {
  it('renders nothing when isOpen is false', () => {
    const { container } = render(
      <ConfirmModal isOpen={false} title="Test Modal" message="Test message" onClose={() => {}} onConfirm={() => {}} />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders correctly and calls onConfirm when Confirm is clicked', () => {
    const handleConfirm = jest.fn();
    const handleClose = jest.fn();
    
    render(
      <ConfirmModal 
        isOpen={true} 
        title="Delete Item" 
        message="Are you sure you want to delete this item?" 
        onClose={handleClose} 
        onConfirm={handleConfirm} 
        confirmText="Yes, delete it"
      />
    );

    expect(screen.getByText('Delete Item')).toBeInTheDocument();
    expect(screen.getByText('Are you sure you want to delete this item?')).toBeInTheDocument();

    const confirmButton = screen.getByRole('button', { name: 'Yes, delete it' });
    fireEvent.click(confirmButton);

    expect(handleConfirm).toHaveBeenCalledTimes(1);
    expect(handleClose).not.toHaveBeenCalled();
  });

  it('calls onClose when Cancel is clicked', () => {
    const handleConfirm = jest.fn();
    const handleClose = jest.fn();
    
    render(
      <ConfirmModal 
        isOpen={true} 
        title="Delete Item" 
        message="Are you sure?" 
        onClose={handleClose} 
        onConfirm={handleConfirm} 
      />
    );

    const cancelButton = screen.getByRole('button', { name: 'Cancel' });
    fireEvent.click(cancelButton);

    expect(handleClose).toHaveBeenCalledTimes(1);
    expect(handleConfirm).not.toHaveBeenCalled();
  });
});

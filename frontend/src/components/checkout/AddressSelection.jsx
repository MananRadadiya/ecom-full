'use client';

import { useState, useEffect, useCallback } from 'react';
import { MapPin, Plus, Check, Loader2 } from 'lucide-react';
import apiClient from '@/lib/apiClient';
import toast from 'react-hot-toast';
import AddressModal from '@/components/ui/AddressModal';

export default function AddressSelection({ selectedAddressId, onSelect, onNext }) {
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchAddresses = useCallback(async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/users/addresses');
      const data = res.data || [];
      setAddresses(data);
      
      // Auto-select default address if none is selected
      if (!selectedAddressId && data.length > 0) {
        const defaultAddr = data.find(a => a.isDefault === 1 || a.isDefault === true);
        if (defaultAddr) {
          onSelect(defaultAddr.id);
        } else {
          onSelect(data[0].id);
        }
      }
    } catch (error) {
      toast.error('Failed to load addresses');
    } finally {
      setLoading(false);
    }
  }, [selectedAddressId, onSelect]);

  useEffect(() => {
    fetchAddresses();
  }, [fetchAddresses]);

  const handleAdd = () => {
    if (addresses.length >= 5) {
      return toast.error('Maximum of 5 addresses allowed');
    }
    setIsModalOpen(true);
  };

  const handleSaveAddress = async (formData) => {
    try {
      setSaving(true);
      const res = await apiClient.post('/users/addresses', formData);
      toast.success('Address added successfully');
      setIsModalOpen(false);
      
      // The backend returns the full array of addresses, but let's re-fetch to be safe
      const newRes = await apiClient.get('/users/addresses');
      const updatedAddresses = newRes.data || [];
      setAddresses(updatedAddresses);
      
      // Auto-select the newly added address (it should be the last one if we sort by ID, or just select by matching details)
      // Actually `addAddress` in backend returns the updated list, we could just find the newly added one.
      // Easiest is to select the default one, or the last one in the array.
      if (updatedAddresses.length > 0) {
        onSelect(updatedAddresses[updatedAddresses.length - 1].id);
      }
      
    } catch (error) {
      if (error.errors && error.errors.length > 0) {
        toast.error(`Validation failed: ${error.errors[0].field} - ${error.errors[0].message}`);
      } else {
        toast.error(error.message || 'Failed to save address');
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-muted">
        <Loader2 className="animate-spin mr-2" size={24} /> Loading addresses...
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <h2 className="text-xl font-semibold mb-6">Select Delivery Address</h2>
      
      <div className="grid sm:grid-cols-2 gap-4 mb-8">
        {addresses.map(addr => {
          const isSelected = selectedAddressId === addr.id;
          return (
            <div 
              key={addr.id}
              onClick={() => onSelect(addr.id)}
              className={`relative p-5 rounded-md border-2 cursor-pointer transition-all ${isSelected ? 'border-ink bg-surface-2' : 'border-line hover:border-line-strong bg-paper'}`}
            >
              {isSelected && (
                <div className="absolute top-4 right-4 text-ink">
                  <Check size={20} />
                </div>
              )}
              {(addr.isDefault === 1 || addr.isDefault === true) && (
                <div className="absolute bottom-4 right-4 text-[10px] font-bold uppercase tracking-wider bg-primary-100 text-primary-700 px-2 py-0.5 rounded">
                  Default
                </div>
              )}
              <div className="flex items-center gap-2 mb-2">
                <MapPin size={16} className="text-muted" />
                <span className="text-xs font-bold uppercase tracking-wider text-muted">{addr.type}</span>
              </div>
              <p className="font-semibold text-sm mb-1">{addr.name}</p>
              <p className="text-sm text-ink-2 mb-1">{addr.addressLine1}</p>
              {addr.addressLine2 && <p className="text-sm text-ink-2 mb-1">{addr.addressLine2}</p>}
              <p className="text-sm text-ink-2 mb-3">{addr.city}, {addr.state} {addr.pincode}</p>
              <p className="text-sm text-ink-2 font-medium">Phone: {addr.mobile}</p>
            </div>
          );
        })}
        
        <div onClick={handleAdd} className="p-5 rounded-md border-2 border-dashed border-line flex flex-col items-center justify-center text-muted cursor-pointer hover:border-ink hover:text-ink transition-all">
          <Plus size={24} className="mb-2" />
          <span className="font-medium text-sm">Add New Address</span>
        </div>
      </div>
      
      <div className="flex justify-end border-t border-line pt-6">
        <button 
          onClick={onNext} 
          disabled={!selectedAddressId}
          className="btn btn-primary"
        >
          Deliver Here
        </button>
      </div>

      {isModalOpen && (
        <AddressModal 
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSave={handleSaveAddress}
          loading={saving}
        />
      )}
    </div>
  );
}

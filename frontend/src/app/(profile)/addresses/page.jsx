'use client';

import { useState, useEffect, useCallback } from 'react';
import { MapPin, Plus, Trash2, Edit2, Loader2, Star } from 'lucide-react';
import toast from 'react-hot-toast';
import apiClient from '@/lib/apiClient';
import AddressModal from '@/components/ui/AddressModal';

export default function AddressBookPage() {
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState(null);
  const [saving, setSaving] = useState(false);

  const fetchAddresses = useCallback(async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/users/addresses');
      setAddresses(res.data || []);
    } catch (error) {
      toast.error('Failed to load addresses');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAddresses();
  }, [fetchAddresses]);

  const handleDelete = async (id) => {
    try {
      await apiClient.delete(`/users/addresses/${id}`);
      setAddresses(addresses.filter(a => a.id !== id));
      toast.success('Address removed');
    } catch (error) {
      toast.error(error.message || 'Failed to remove address');
    }
  };

  const handleEdit = (addr) => {
    setEditingAddress(addr);
    setIsModalOpen(true);
  };

  const handleSetDefault = async (addr) => {
    try {
      await apiClient.put(`/users/addresses/${addr.id}`, {
        type: addr.type,
        name: addr.name,
        mobile: addr.mobile,
        addressLine1: addr.addressLine1,
        addressLine2: addr.addressLine2 || '',
        city: addr.city,
        state: addr.state,
        pincode: addr.pincode,
        landmark: addr.landmark || '',
        isDefault: true
      });
      toast.success('Default address updated');
      fetchAddresses();
    } catch (error) {
      toast.error(error.message || 'Failed to update default address');
    }
  };

  const handleAdd = () => {
    if (addresses.length >= 5) {
      return toast.error('Maximum of 5 addresses allowed');
    }
    setEditingAddress(null);
    setIsModalOpen(true);
  };

  const handleSaveAddress = async (formData) => {
    try {
      setSaving(true);
      if (editingAddress) {
        await apiClient.put(`/users/addresses/${editingAddress.id}`, formData);
        toast.success('Address updated successfully');
      } else {
        await apiClient.post('/users/addresses', formData);
        toast.success('Address added successfully');
      }
      setIsModalOpen(false);
      fetchAddresses();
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
      <div className="flex items-center justify-between mb-8">
        <h2 className="text-xl font-semibold">Address Book</h2>
        <button onClick={handleAdd} className="btn btn-primary btn-sm flex items-center gap-1.5">
          <Plus size={16} /> Add New
        </button>
      </div>

      {addresses.length === 0 ? (
        <div className="text-center py-16 bg-surface-2 rounded-xl border border-line">
          <MapPin size={48} className="mx-auto text-muted mb-4 opacity-50" />
          <h3 className="text-lg font-semibold mb-2">No addresses saved</h3>
          <p className="text-sm text-ink-2 mb-6">Add a delivery address to make checkout faster.</p>
          <button onClick={handleAdd} className="btn btn-primary btn-sm mx-auto">
            Add New Address
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {addresses.map(addr => (
            <div key={addr.id} className="p-5 rounded-md border border-line bg-paper relative group">
              {addr.isDefault === 1 && (
                <div className="absolute top-4 right-4 text-[10px] font-bold uppercase tracking-wider bg-primary-100 text-primary-700 px-2 py-0.5 rounded">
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
              
              <div className="flex gap-2 mt-4 pt-4 border-t border-line">
                {addr.isDefault !== 1 && addr.isDefault !== true && (
                  <button 
                    onClick={() => handleSetDefault(addr)}
                    className="flex-1 py-1.5 flex items-center justify-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary-600 hover:bg-primary-50 rounded transition-colors"
                  >
                    <Star size={14} /> Set Default
                  </button>
                )}
                <button 
                  onClick={() => handleEdit(addr)}
                  className="flex-1 py-1.5 flex items-center justify-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-2 hover:text-ink hover:bg-surface-2 rounded transition-colors"
                >
                  <Edit2 size={14} /> Edit
                </button>
                <button 
                  onClick={() => handleDelete(addr.id)}
                  className="flex-1 py-1.5 flex items-center justify-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-red-600 hover:bg-red-50 rounded transition-colors"
                >
                  <Trash2 size={14} /> Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {isModalOpen && (
        <AddressModal 
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSave={handleSaveAddress}
          loading={saving}
          initialData={editingAddress ? {
            id: editingAddress.id,
            type: editingAddress.type,
            name: editingAddress.name,
            mobile: editingAddress.mobile,
            addressLine1: editingAddress.addressLine1,
            addressLine2: editingAddress.addressLine2,
            city: editingAddress.city,
            state: editingAddress.state,
            pincode: editingAddress.pincode,
            landmark: editingAddress.landmark,
            isDefault: editingAddress.isDefault === 1 || editingAddress.isDefault === true
          } : null}
        />
      )}
    </div>
  );
}

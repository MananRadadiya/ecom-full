'use client';

import { createContext, useContext, useState, useEffect } from 'react';
import settingsService from '@/services/settingsService';

const SettingsContext = createContext({
  freeDeliveryThreshold: 499,
  deliveryCharge: 40,
  minOrderAmount: 0,
  loading: true
});

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState({
    freeDeliveryThreshold: 499,
    deliveryCharge: 40,
    minOrderAmount: 0,
    loading: true
  });

  useEffect(() => {
    settingsService.getPublicSettings()
      .then(res => {
        setSettings({
          freeDeliveryThreshold: Number(res.data.freeDeliveryThreshold) || 499,
          deliveryCharge: Number(res.data.deliveryCharge) || 40,
          minOrderAmount: Number(res.data.minOrderAmount) || 0,
          loading: false
        });
      })
      .catch(err => {
        console.error('Failed to load settings:', err);
        setSettings(s => ({ ...s, loading: false }));
      });
  }, []);

  return (
    <SettingsContext.Provider value={settings}>
      {children}
    </SettingsContext.Provider>
  );
}

export const useSettings = () => useContext(SettingsContext);

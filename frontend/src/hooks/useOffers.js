'use client';

import { useState, useEffect, useCallback } from 'react';
import offerService from '@/services/offerService';

const idOf = (v) => (v && ((v.id || v._id) || v))?.toString?.() || null;

// Short label shown on a product badge for a matched offer.
export function offerBadgeLabel(offer) {
  if (!offer) return null;
  if (offer.type === 'bogo') return `Buy ${offer.buyQuantity} Get ${offer.getQuantity}`;
  if (offer.discountType === 'flat' && offer.discountValue) return `₹${offer.discountValue} OFF`;
  if (offer.discountValue) return `${offer.discountValue}% OFF`;
  if (offer.type === 'combo' || offer.type === 'bundle') return 'Combo Deal';
  return 'Offer';
}

function matches(offer, product) {
  const pid = idOf(product?._id);
  const cid = idOf(product?.category);
  const bid = idOf(product?.brand);

  const inList = (list, id) => list?.length && id && list.some((x) => idOf(x) === id);

  if (inList(offer.applicableProducts, pid)) return true;
  if (inList(offer.applicableCategories, cid)) return true;
  if (inList(offer.applicableBrands, bid)) return true;

  
  const hasTargets =
    offer.applicableProducts?.length ||
    offer.applicableCategories?.length ||
    offer.applicableBrands?.length;
  const isValueType = offer.type === 'flashSale' || offer.type === 'festival';
  return !hasTargets && isValueType;
}

export function useOffers() {
  const [offers, setOffers] = useState([]);
  const [flashSales, setFlashSales] = useState([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(() => {
    setLoading(true);
    offerService.getActive().then(res => {
      const data = res.data || [];
      setOffers(data);
      setFlashSales(data.filter(o => o.type === 'flashSale'));
    }).finally(() => {
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const matchOffer = (product) => {
    return offers.find(o => matches(o, product)) || null;
  };

  return { offers, flashSales, loading, matchOffer, refresh };
}

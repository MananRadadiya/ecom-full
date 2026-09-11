import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Zap, Plus, X, Edit2, Trash2, Pause, Play, Search, Percent, DollarSign, Tag, Gift, Flame, PartyPopper, ShoppingBag, Layers, Package, Crown, CalendarDays, CheckCircle2, Clock, ChevronLeft, ChevronRight, ChevronDown, ArrowRight, Hash, TrendingUp, Eye, Target, Image as ImageIcon, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import apiClient from '../../lib/apiClient';
import Pagination from '../../components/ui/Pagination';
import ImageUploader from '../../components/ui/ImageUploader';
import { useConfirm } from '../../context/ConfirmContext';

// ── Offer type configuration ──
const OFFER_TYPES = [
  { value: 'flashSale', label: 'Flash Sale', icon: Flame, color: '#D94C3D', bg: '#FDECEA', desc: 'Limited-time deals' },
  { value: 'festival', label: 'Festival', icon: PartyPopper, color: '#E79A2B', bg: '#FFF8EB', desc: 'Seasonal offers' },
  { value: 'bogo', label: 'BOGO', icon: Gift, color: '#22A06B', bg: '#E9F8F1', desc: 'Buy one get one' },
  { value: 'combo', label: 'Combo', icon: Layers, color: '#5B68E4', bg: '#EEEFFE', desc: 'Product combos' },
  { value: 'bundle', label: 'Bundle', icon: Package, color: '#9B59B6', bg: '#F5EEF8', desc: 'Bundle deals' },
  { value: 'categoryDiscount', label: 'Category', icon: Tag, color: '#C46B2C', bg: '#FDF4EC', desc: 'Category-wide' },
  { value: 'brandDiscount', label: 'Brand', icon: Crown, color: '#2C8FC4', bg: '#ECF5FD', desc: 'Brand-wide' },
];

const getTypeConf = (t) => OFFER_TYPES.find(o => o.value === t) || OFFER_TYPES[0];



// helpers
const parseIds = (str) => (str || '').split(',').map(s => s.trim()).filter(Boolean);
const joinIds = (arr) => (arr || []).join(', ');

export default function Offers() {
  const confirm = useConfirm();
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('all');
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null);
  const [formType, setFormType] = useState('flashSale');
  const [bannerFiles, setBannerFiles] = useState([]);
  const [bannerUrl, setBannerUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [mockKey, setMockKey] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);

  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [targetSearch, setTargetSearch] = useState('');
  const [expandedProductIds, setExpandedProductIds] = useState(new Set());

  const toggleExpandProduct = (id) => {
    setExpandedProductIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const [selectedTargetIds, setSelectedTargetIds] = useState(new Set());

  useEffect(() => {
    if (modal?.data) {
      const list = ['combo', 'bundle'].includes(formType)
        ? (modal.data.bundleProducts || [])
        : (modal.data.applicableProducts || []);
      setSelectedTargetIds(new Set((list || []).map(String)));
    } else {
      setSelectedTargetIds(new Set());
    }
  }, [modal, formType]);

  const handleToggleProduct = (p) => {
    setSelectedTargetIds(prev => {
      const next = new Set(prev);
      const pId = String(p.id || p._id);
      const variants = p.variants || [];

      if (variants.length === 0) {
        if (next.has(pId)) next.delete(pId);
        else next.add(pId);
        return next;
      }

      const allSelected = variants.every(v => next.has(`v:${v.id}`) || next.has(String(v.id)) || next.has(pId));

      if (allSelected) {
        next.delete(pId);
        variants.forEach(v => {
          next.delete(`v:${v.id}`);
          next.delete(String(v.id));
        });
      } else {
        next.delete(pId);
        variants.forEach(v => {
          next.delete(String(v.id));
          next.add(`v:${v.id}`);
        });
      }
      return next;
    });
  };

  const handleToggleVariant = (p, v) => {
    setSelectedTargetIds(prev => {
      const next = new Set(prev);
      const pId = String(p.id || p._id);
      const variants = p.variants || [];
      const vKey = `v:${v.id}`;

      // If whole product was previously checked, expand to explicit variant IDs
      if (next.has(pId)) {
        next.delete(pId);
        variants.forEach(otherV => {
          next.delete(String(otherV.id));
          next.add(`v:${otherV.id}`);
        });
      }

      const wasSelected = next.has(vKey) || next.has(String(v.id));
      if (wasSelected) {
        next.delete(vKey);
        next.delete(String(v.id));
      } else {
        next.add(vKey);
      }
      return next;
    });
  };

  useEffect(() => {
    apiClient.get('/brands').then(res => setBrands(res.data || [])).catch(() => {});
    apiClient.get('/categories').then(res => setCategories(res.data || [])).catch(() => {});
    apiClient.get('/products?limit=1000').then(res => setProducts(res.data || [])).catch(() => {});
  }, []);

  const fetchOffers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/offers', { type: filterType !== 'all' ? filterType : undefined });
      setOffers(res.data || []);
      // if meta is returned, it would be in res.meta
    } catch (err) {
      toast.error(err.message || 'Failed to load offers');
    } finally {
      setLoading(false);
    }
  }, [filterType]);

  useEffect(() => { fetchOffers(); }, [fetchOffers]);

  // Listen for AI-suggested offer creation
  useEffect(() => {
    const handleAiCreate = (e) => {
      const action = e.detail;
      if (!action) return;
      const rawDiscountType = (action.discountType || '').toLowerCase();
      const numVal = parseFloat(action.discountValue) || 0;
      const isFlat = rawDiscountType === 'flat' || rawDiscountType === 'fixed' || numVal > 100 || (action.description && /flat\s*₹/i.test(action.description));
      const normalizedDiscountType = isFlat ? 'flat' : 'percentage';

      setFormType(action.type || 'flashSale');
      setBannerFiles([]);
      setBannerUrl(action.image || '');
      setModal({
        mode: 'create',
        data: {
          title: action.title || '',
          description: action.description || '',
          image: action.image || '',
          discountType: normalizedDiscountType,
          discountValue: action.discountValue || 0,
          maxDiscount: action.maxDiscount || null,
          minPurchase: action.minPurchase || 0,
          startDate: action.startDate || '',
          endDate: action.endDate || '',
          isActive: true,
          sortOrder: 0,
          buyQuantity: action.buyQuantity || 1,
          getQuantity: action.getQuantity || 1,
        },
      });
      toast.success('✨ AI pre-filled the offer form for you!');
    };
    window.addEventListener('ai-create-offer', handleAiCreate);
    return () => window.removeEventListener('ai-create-offer', handleAiCreate);
  }, []);

  const now = new Date();
  const isLive = (o) => o.isActive && new Date(o.startDate) <= now && new Date(o.endDate) >= now;
  const isUpcoming = (o) => o.isActive && new Date(o.startDate) > now;
  const isEnded = (o) => new Date(o.endDate) < now;

  const getStatusInfo = (o) => {
    if (isLive(o)) return { label: 'Live', color: 'var(--ok)', bg: '#E9F8F1', pulse: true };
    if (isUpcoming(o)) return { label: 'Scheduled', color: '#5B68E4', bg: '#EEEFFE', pulse: false };
    if (isEnded(o)) return { label: 'Ended', color: 'var(--bad)', bg: '#FDECEA', pulse: false };
    return { label: 'Inactive', color: 'var(--warn)', bg: '#FFF8EB', pulse: false };
  };

  const getTimelineProgress = (o) => {
    const start = new Date(o.startDate).getTime();
    const end = new Date(o.endDate).getTime();
    const current = now.getTime();
    if (current < start) return 0;
    if (current > end) return 100;
    return Math.round(((current - start) / (end - start)) * 100);
  };

  const formatDiscount = (o) => {
    if (o.type === 'bogo') return `Buy ${o.buyQuantity || 1} Get ${o.getQuantity || 1}`;
    if (o.discountType === 'percentage') return `${o.discountValue}% off`;
    return `₹${o.discountValue} off`;
  };

  const toggleActive = async (id) => {
    try {
      const res = await apiClient.patch(`/offers/${id}/toggle`);
      setOffers(prev => prev.map(o => (o.id || o._id) === id ? res.data : o));
      toast.success('Status updated');
    } catch (err) { toast.error(err.message || 'Failed to toggle'); }
  };

  const removeOffer = async (id, title) => {
    const offerTitle = title || offers.find(o => (o.id || o._id) === id)?.title;
    const ok = await confirm({
      title: 'Delete Offer',
      message: offerTitle
        ? `Are you sure you want to delete "${offerTitle}"? This cannot be undone.`
        : 'Are you sure you want to delete this offer? This cannot be undone.',
      confirmText: 'Delete Offer',
      confirmStyle: 'btn-danger',
    });
    if (!ok) return;
    try {
      await apiClient.delete(`/offers/${id}`);
      setOffers(prev => prev.filter(o => (o.id || o._id) !== id));
      toast.success('Offer deleted');
    } catch (err) { toast.error(err.message || 'Failed to delete'); }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const fd = new FormData(e.target);
    const body = {
      _id: modal.mode === 'edit' ? (modal.data.id || modal.data._id) : `${Date.now()}`,
      type: formType,
      title: fd.get('title'),
      description: fd.get('description') || '',
      discountType: fd.get('discountType') || 'percentage',
      discountValue: Number(fd.get('discountValue')) || 0,
      maxDiscount: fd.get('maxDiscount') ? Number(fd.get('maxDiscount')) : null,
      minPurchase: Number(fd.get('minPurchase')) || 0,
      startDate: fd.get('startDate'),
      endDate: fd.get('endDate'),
      isActive: fd.get('isActive') === 'on',
      sortOrder: Number(fd.get('sortOrder')) || 0,
      applicableBrands: Array.from(new Set(fd.getAll('applicableBrands').map(s => String(s).trim()).filter(Boolean))),
      applicableCategories: Array.from(new Set(fd.getAll('applicableCategories').map(s => String(s).trim()).filter(Boolean))),
      applicableProducts: ['combo', 'bundle', 'flashSale', 'festival', 'bogo'].includes(formType)
        ? Array.from(selectedTargetIds)
        : Array.from(new Set(fd.getAll('applicableProducts').map(s => String(s).trim()).filter(Boolean))),
      bundleProducts: ['combo', 'bundle'].includes(formType)
        ? Array.from(selectedTargetIds)
        : Array.from(new Set(fd.getAll('bundleProducts').map(s => String(s).trim()).filter(Boolean))),
    };
    if (formType === 'bogo') {
      body.buyQuantity = Number(fd.get('buyQuantity')) || 1;
      body.getQuantity = Number(fd.get('getQuantity')) || 1;
    }

    let finalImageUrl = bannerUrl?.trim() || null;
    if (bannerFiles.length > 0) {
      const uploadFd = new FormData();
      uploadFd.append('images', bannerFiles[0]);
      try {
        const uploadRes = await apiClient.post('/upload/multiple/offers', uploadFd);
        if (uploadRes.data?.[0]?.url) {
          finalImageUrl = uploadRes.data[0].url;
        }
      } catch (err) {
        console.warn('Banner image upload error:', err);
      }
    }
    body.image = finalImageUrl;

    try {
      if (modal.mode === 'edit') {
        const res = await apiClient.put(`/offers/${modal.data.id || modal.data._id}`, body);
        setOffers(prev => prev.map(o => (o.id || o._id) === (res.data.id || res.data._id) ? res.data : o));
        toast.success('Offer updated');
      } else {
        const res = await apiClient.post('/offers', body);
        setOffers(prev => [res.data, ...prev]);
        toast.success('Offer created');
      }
      setModal(null);
    } catch (err) { toast.error(err.message || 'Failed to save'); }
    finally { setSaving(false); }
  };

  const handleMockData = () => {
    const start = new Date();
    start.setMinutes(start.getMinutes() - start.getTimezoneOffset());
    const end = new Date(start);
    end.setDate(end.getDate() + 7);

    const mockBanners = [
      'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1608686207856-001b95cf60ca?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1506617420156-8e4536971650?auto=format&fit=crop&w=1200&q=80',
    ];
    const pickedBanner = mockBanners[Math.floor(Math.random() * mockBanners.length)];
    setBannerUrl(pickedBanner);
    setBannerFiles([]);

    setModal(prev => ({
      ...prev,
      data: {
        ...prev.data,
        title: `Test ${OFFER_TYPES.find(t => t.value === formType)?.label} ${Math.floor(Math.random() * 1000)}`,
        description: 'Auto-generated mock offer for quick testing.',
        image: pickedBanner,
        discountType: 'percentage',
        discountValue: Math.floor(Math.random() * 30) + 10,
        maxDiscount: 500,
        minPurchase: 499,
        startDate: start.toISOString().slice(0, 16),
        endDate: end.toISOString().slice(0, 16),
        isActive: true,
        sortOrder: 0,
        buyQuantity: 1,
        getQuantity: 1,
        applicableBrands: brands.length > 0 ? [brands[0].id || brands[0]._id] : [],
        applicableCategories: categories.length > 0 ? [categories[0].id || categories[0]._id] : [],
        bundleProducts: products.length >= 2 ? [products[0].id || products[0]._id, products[1].id || products[1]._id] : [],
        applicableProducts: products.length > 0 ? [products[0].id || products[0]._id] : [],
      }
    }));
    setMockKey(k => k + 1);
  };

  const [generatingBanner, setGeneratingBanner] = useState(false);

  // ── Dynamic Canvas Studio Banner Generator (Instant & Reliable) ──
  const generateCanvasBanner = (title, desc, type, discountVal, discountTyp) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 375;
    const ctx = canvas.getContext('2d');

    const text = `${title} ${desc} ${type}`.toLowerCase();
    const isGanesh = text.includes('ganesh') || text.includes('chaturthi') || text.includes('modak') || text.includes('pooja');
    const isDiwali = text.includes('diwali') || text.includes('deepavali') || text.includes('mithai') || text.includes('sweet');
    const isFestival = isGanesh || isDiwali || type === 'festival';

    // 1. Background Gradient
    const grad = ctx.createLinearGradient(0, 0, 1200, 375);
    if (isGanesh) {
      grad.addColorStop(0, '#541000');
      grad.addColorStop(0.45, '#9A2D00');
      grad.addColorStop(1, '#D97706');
    } else if (isDiwali) {
      grad.addColorStop(0, '#310A4D');
      grad.addColorStop(0.5, '#7E1D4B');
      grad.addColorStop(1, '#C2410C');
    } else if (type === 'flashSale') {
      grad.addColorStop(0, '#7F1D1D');
      grad.addColorStop(0.5, '#B91C1C');
      grad.addColorStop(1, '#EA580C');
    } else if (type === 'bogo') {
      grad.addColorStop(0, '#064E3B');
      grad.addColorStop(0.5, '#047857');
      grad.addColorStop(1, '#059669');
    } else {
      grad.addColorStop(0, '#1E1B4B');
      grad.addColorStop(0.5, '#3730A3');
      grad.addColorStop(1, '#4F46E5');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 375);

    // 2. Decorative background glows & geometric circles
    ctx.save();
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(1000, 187, 260, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(1000, 187, 200, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(1000, 187, 130, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 3. Golden sparkles / festive particles
    ctx.save();
    for (let i = 0; i < 45; i++) {
      const x = Math.random() * 1200;
      const y = Math.random() * 375;
      const r = Math.random() * 3.5 + 1;
      ctx.fillStyle = isFestival ? '#FEF08A' : '#FFFFFF';
      ctx.globalAlpha = Math.random() * 0.45 + 0.15;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 4. Subtitle / Festival pill
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.roundRect(70, 48, 260, 36, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 13px system-ui, -apple-system, sans-serif';
    ctx.fillText(isGanesh ? '🕉️ SHREE GANESHAY NAMAH' : isFestival ? '🎉 FESTIVE SPECIAL DEALS' : '⚡ LIMITED TIME OFFER', 86, 71);
    ctx.restore();

    // 5. Main Title
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 40px system-ui, -apple-system, sans-serif';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 4;
    const displayTitle = title || (isGanesh ? 'Ganesh Chaturthi Festive Specials' : 'Super Grocery Offers');
    ctx.fillText(displayTitle.length > 30 ? displayTitle.slice(0, 28) + '…' : displayTitle, 70, 142);
    ctx.restore();

    // 6. Description / Subtitle
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.font = '500 17px system-ui, -apple-system, sans-serif';
    const displayDesc = desc || (isGanesh ? 'Modaks, Ghee, Dry Fruits & Pooja Essentials at Best Prices' : 'Save big on fresh farm produce & daily grocery essentials');
    ctx.fillText(displayDesc.length > 56 ? displayDesc.slice(0, 53) + '…' : displayDesc, 70, 188);
    ctx.restore();

    // 7. Right-side decorative seal / discount badge
    ctx.save();
    ctx.translate(980, 187);
    ctx.fillStyle = isFestival ? '#F59E0B' : '#EA580C';
    ctx.beginPath();
    ctx.arc(0, 0, 88, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';

    const numVal = parseFloat(discountVal) || 0;
    const isFlatVal = discountTyp === 'flat' || discountTyp === 'fixed' || numVal > 100 || (desc && /flat\s*₹/i.test(desc));
    const labelText = numVal > 0 ? (isFlatVal ? `₹${numVal}` : `${numVal}%`) : 'SPECIAL';

    ctx.font = '900 32px system-ui, sans-serif';
    ctx.fillText(labelText, 0, 0);
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(numVal > 0 ? 'OFF' : 'DEAL', 0, 26);
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.fillText('GROCERYHUB', 0, 48);
    ctx.restore();

    return new Promise((resolve) => {
      canvas.toBlob((blob) => {
        if (blob) {
          const file = new File([blob], `${(title || 'festival-banner').toLowerCase().replace(/[^a-z0-9]/g, '-')}.jpg`, { type: 'image/jpeg' });
          resolve(file);
        } else {
          resolve(null);
        }
      }, 'image/jpeg', 0.95);
    });
  };

  // ── AI Dynamic Banner Generator (FLUX + Canvas Studio Engine) ──
  const handleAiSuggestBanner = async (formElement) => {
    const title = formElement?.querySelector('[name="title"]')?.value?.trim() || '';
    const desc = formElement?.querySelector('[name="description"]')?.value?.trim() || '';
    const discountVal = formElement?.querySelector('[name="discountValue"]')?.value || '';
    const discountTyp = formElement?.querySelector('[name="discountType"]')?.value || 'percentage';
    const text = `${title} ${desc} ${formType}`.toLowerCase();

    setGeneratingBanner(true);
    const toastId = toast.loading('🎨 AI is synthesizing custom banner artwork...');

    try {
      let visualTheme = '';

      if (text.includes('ganesh') || text.includes('chaturthi') || text.includes('modak') || text.includes('pooja')) {
        visualTheme = 'vibrant Lord Ganesha festival celebration with golden modaks, marigold flower garlands, traditional pooja thali, glowing diya lamps, festive warm ambient lighting';
      } else if (text.includes('diwali') || text.includes('deepavali') || text.includes('mithai') || text.includes('sweet')) {
        visualTheme = 'grand Diwali festival celebration with glowing traditional clay diyas, assorted Indian sweets and dry fruit boxes, sparkling warm festive lights, golden bokeh';
      } else if (text.includes('holi') || text.includes('gulal')) {
        visualTheme = 'vibrant energetic Holi festival with colorful organic gulal powders in copper bowls, sweet gujiya pastries, celebration atmosphere';
      } else if (text.includes('navratri') || text.includes('durga') || text.includes('garba')) {
        visualTheme = 'vibrant Navratri festival celebration with dandiya sticks, traditional festive decor, sweet fasting treats, festive lights';
      } else if (text.includes('mango') || text.includes('summer')) {
        visualTheme = 'fresh ripe golden Alphonso mangoes on rustic wooden table with green leaves, sunny bright summer harvest backdrop';
      } else if (text.includes('fruit') || text.includes('berry') || text.includes('citrus')) {
        visualTheme = 'luscious assortment of fresh vibrant organic fruits, strawberries, oranges, apples, farm fresh harvest arrangement, water droplets';
      } else if (text.includes('vegetable') || text.includes('green') || text.includes('organic') || text.includes('farm')) {
        visualTheme = 'fresh crisp organic farm vegetables, green leafy produce, ripe tomatoes, bell peppers in woven wooden basket, farm fresh natural morning light';
      } else if (text.includes('dairy') || text.includes('milk') || text.includes('cheese') || text.includes('paneer') || text.includes('butter') || text.includes('breakfast')) {
        visualTheme = 'fresh organic milk bottles, creamy butter, cottage cheese paneer, healthy wholesome farm breakfast spread, warm kitchen aesthetic';
      } else if (text.includes('snack') || text.includes('namkeen') || text.includes('tea') || text.includes('chai') || text.includes('biscuit')) {
        visualTheme = 'crispy Indian snacks, namkeen mixtures, steaming masala chai cup, cookies and treats on festive platter';
      } else if (text.includes('ration') || text.includes('staple') || text.includes('atta') || text.includes('rice') || text.includes('dal')) {
        visualTheme = 'premium quality pulses, basmati rice grains, organic whole wheat grains in traditional burlap sacks, grocery store harvest essentials';
      } else if (formType === 'festival') {
        visualTheme = `${title || 'Indian Festival'} celebration with traditional festive sweets, decorative floral arrangements, warm golden lighting`;
      } else {
        visualTheme = `${title || 'Mega Grocery Discount Sale'} fresh supermarket grocery items, modern e-commerce advertising banner, premium clean studio lighting`;
      }

      const seed = Math.floor(Math.random() * 999999);
      const promptText = `panoramic e-commerce advertising banner for ${title || 'Special Grocery Offer'}, ${visualTheme}, wide 16:7 aspect ratio, clean vibrant colors, hyperrealistic 8k, award winning commercial food photography`;
      const generatedUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(promptText)}?width=1200&height=375&nologo=true&seed=${seed}&model=flux`;

      // Try fetching FLUX AI image with 6s timeout
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6000);

      try {
        const res = await fetch(generatedUrl, { signal: controller.signal });
        clearTimeout(timeout);
        if (res.ok) {
          const blob = await res.blob();
          if (blob && blob.size > 2000) {
            const file = new File([blob], `${(title || 'banner').toLowerCase().replace(/[^a-z0-9]/g, '-')}.jpg`, { type: 'image/jpeg' });
            const blobUrl = URL.createObjectURL(file);
            setBannerFiles([file]);
            setBannerUrl(blobUrl);
            setGeneratingBanner(false);
            toast.success(`✨ Custom AI banner created for "${title || formType}"!`, { id: toastId });
            return;
          }
        }
      } catch (_e) {
        clearTimeout(timeout);
      }

      // Instant Canvas Studio Fallback
      const canvasFile = await generateCanvasBanner(title, desc, formType, discountVal, discountTyp);
      if (canvasFile) {
        const previewUrl = URL.createObjectURL(canvasFile);
        setBannerFiles([canvasFile]);
        setBannerUrl(previewUrl);
        setGeneratingBanner(false);
        toast.success(`✨ Custom AI banner created for "${title || formType}"!`, { id: toastId });
      } else {
        setGeneratingBanner(false);
        toast.error('Could not generate banner', { id: toastId });
      }
    } catch (err) {
      setGeneratingBanner(false);
      toast.error('Could not generate banner: ' + err.message, { id: toastId });
    }
  };

  // ── Filters ──
  const filtered = offers
    .filter(o => filterType === 'all' || o.type === filterType)
    .filter(o => o.title.toLowerCase().includes(search.toLowerCase()));

  const paginated = filtered.slice((page - 1) * limit, page * limit);

  // ── Stats ──
  const stats = {
    total: offers.length,
    live: offers.filter(isLive).length,
    scheduled: offers.filter(isUpcoming).length,
    ended: offers.filter(isEnded).length,
  };

  const d = modal?.data || {};
  const showValue = ['flashSale', 'festival', 'categoryDiscount', 'brandDiscount', 'combo', 'bundle'].includes(formType);

  return (
    <div className="animate-fade-in">
      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl grid place-items-center" style={{ background: 'var(--accent-wash)', color: 'var(--accent)' }}>
            <Zap size={22} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-ink tracking-tight">Offers</h1>
            <p className="text-sm text-muted mt-0.5">Flash sales, BOGO, bundles & more</p>
          </div>
        </div>
        <button onClick={() => { setFormType('flashSale'); setBannerFiles([]); setBannerUrl(''); setModal({ mode: 'create', data: {} }); }} className="btn btn-primary">
          <Plus size={16} /> Create Offer
        </button>
      </div>

      {/* ── Stats ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Total Offers', value: stats.total, icon: Hash, color: 'var(--ink)', bg: 'var(--surface-2)' },
          { label: 'Live Now', value: stats.live, icon: Zap, color: 'var(--ok)', bg: '#E9F8F1' },
          { label: 'Scheduled', value: stats.scheduled, icon: Clock, color: '#5B68E4', bg: '#EEEFFE' },
          { label: 'Ended', value: stats.ended, icon: CalendarDays, color: 'var(--bad)', bg: '#FDECEA' },
        ].map((s, i) => (
          <div key={i} className="bg-paper border border-line rounded-xl p-4 flex items-center gap-3" style={{ animation: `riseIn 0.3s ease ${i * 60}ms both` }}>
            <div className="w-9 h-9 rounded-lg grid place-items-center shrink-0" style={{ background: s.bg, color: s.color }}>
              <s.icon size={17} />
            </div>
            <div>
              <div className="text-lg font-bold text-ink leading-tight tnum">{s.value}</div>
              <div className="text-[11px] text-muted font-medium">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Type Filter Tabs + Search ── */}
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <div className="flex items-center gap-1 flex-wrap">
          <button
            onClick={() => setFilterType('all')}
            className="px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
            style={{
              background: filterType === 'all' ? 'var(--accent)' : 'var(--paper)',
              color: filterType === 'all' ? 'var(--paper)' : 'var(--muted)',
              border: `1px solid ${filterType === 'all' ? 'var(--accent)' : 'var(--line)'}`,
            }}
          >
            All
          </button>
          {OFFER_TYPES.map(t => {
            const isActive = filterType === t.value;
            return (
              <button
                key={t.value}
                onClick={() => setFilterType(t.value)}
                className="px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1"
                style={{
                  background: isActive ? t.bg : 'var(--paper)',
                  color: isActive ? t.color : 'var(--muted)',
                  border: `1px solid ${isActive ? t.color : 'var(--line)'}`,
                }}
              >
                <t.icon size={12} /> {t.label}
              </button>
            );
          })}
        </div>
        <div className="flex-1" />
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
          <input
            type="text"
            placeholder="Search offers…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="form-input pl-8 w-56 text-sm"
          />
        </div>
      </div>

      {/* ── Offer Cards Grid ── */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1,2,3,4].map(i => (
            <div key={i} className="bg-paper border border-line rounded-xl p-5 animate-pulse">
              <div className="h-5 bg-surface-3 rounded w-40 mb-3" />
              <div className="h-4 bg-surface-2 rounded w-full mb-2" />
              <div className="h-3 bg-surface-2 rounded w-2/3" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-paper border border-line rounded-xl p-12 text-center">
          <div className="w-14 h-14 rounded-xl grid place-items-center mx-auto mb-4" style={{ background: 'var(--surface-2)', color: 'var(--muted)' }}>
            <Zap size={28} />
          </div>
          <h3 className="text-base font-bold text-ink mb-1">{search || filterType !== 'all' ? 'No matching offers' : 'No offers yet'}</h3>
          <p className="text-sm text-muted">Create your first offer to start attracting customers</p>
        </div>
      ) : (
        <>
          <div className="card !p-0 overflow-hidden flex flex-col bg-transparent shadow-none border-none">
            <div className="overflow-auto max-h-[calc(100vh-320px)] custom-scrollbar pb-4 pr-2">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {paginated.map((o, i) => {
                  const conf = getTypeConf(o.type);
                  const Icon = conf.icon;
                  const status = getStatusInfo(o);
                  const progress = getTimelineProgress(o);

                  return (
                    <div
                      key={(o.id || o._id)}
                      className="bg-paper border border-line rounded-2xl overflow-hidden transition-all duration-300 hover:border-line-strong hover:shadow-lg flex flex-col justify-between group"
                      style={{ animation: `riseIn 0.3s ease ${i * 50}ms both` }}
                    >
                      <div>
                        {/* ── Top Banner / Header Cover (Fixed Height on all cards for perfect symmetry) ── */}
                        <div className="relative h-32 w-full overflow-hidden bg-surface-3 flex items-center justify-center">
                          {o.image ? (
                            <>
                              <img
                                src={o.image}
                                alt={o.title}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                onError={(e) => { e.currentTarget.style.display = 'none'; }}
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/35 pointer-events-none" />
                            </>
                          ) : (
                            <div
                              className="w-full h-full relative overflow-hidden flex items-center justify-center"
                              style={{
                                background: `linear-gradient(135deg, ${conf.bg} 0%, ${conf.color}18 100%)`,
                                borderBottom: '1px solid var(--line)',
                              }}
                            >
                              {/* Decorative watermark icon */}
                              <Icon
                                size={84}
                                className="absolute -right-3 -bottom-3 opacity-15 pointer-events-none"
                                style={{ color: conf.color }}
                              />
                            </div>
                          )}

                          {/* Top Badges Overlay */}
                          <div className="absolute top-3 inset-x-3 flex items-center justify-between pointer-events-none">
                            <span
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold shadow-sm"
                              style={{
                                background: o.image ? 'rgba(255,255,255,0.92)' : conf.bg,
                                color: o.image ? 'var(--ink)' : conf.color,
                                backdropFilter: 'blur(8px)',
                              }}
                            >
                              <Icon size={13} /> {conf.label}
                            </span>
                            <span
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold shadow-sm"
                              style={{
                                background: o.image ? 'rgba(0,0,0,0.65)' : status.bg,
                                color: o.image ? '#ffffff' : status.color,
                                backdropFilter: 'blur(8px)',
                              }}
                            >
                              {status.pulse && (
                                <span className="relative flex h-2 w-2">
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style={{ background: status.color }} />
                                  <span className="relative inline-flex rounded-full h-2 w-2" style={{ background: status.color }} />
                                </span>
                              )}
                              {!status.pulse && <span className="w-1.5 h-1.5 rounded-full" style={{ background: status.color }} />}
                              {status.label}
                            </span>
                          </div>

                          {/* Bottom Overlay Info (Discount Headline) */}
                          <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between pointer-events-none">
                            <div
                              className="text-lg font-black tracking-tight font-display"
                              style={{
                                color: o.image ? '#ffffff' : conf.color,
                                textShadow: o.image ? '0 2px 10px rgba(0,0,0,0.7)' : 'none',
                              }}
                            >
                              {formatDiscount(o)}
                            </div>
                          </div>
                        </div>

                        {/* ── Card Content ── */}
                        <div className="p-5">
                          <h3 className="text-base font-bold text-ink mb-1.5 leading-snug line-clamp-1" title={o.title}>
                            {o.title}
                          </h3>

                          {/* Conditions / Limits tags */}
                          <div className="flex items-center gap-2 flex-wrap mb-2.5">
                            {o.maxDiscount && (
                              <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-surface-2 border border-line text-muted">
                                Max ₹{o.maxDiscount}
                              </span>
                            )}
                            {o.minPurchase > 0 && (
                              <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-surface-2 border border-line text-muted">
                                Min ₹{o.minPurchase}
                              </span>
                            )}
                            {o.type === 'bogo' && (
                              <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-surface-2 border border-line text-muted">
                                Buy {o.buyQuantity || 1} Get {o.getQuantity || 1} Free
                              </span>
                            )}
                          </div>

                          {/* Description */}
                          {o.description && (
                            <p className="text-xs text-muted mb-4 leading-relaxed line-clamp-2">
                              {o.description}
                            </p>
                          )}

                          {/* Timeline progress bar */}
                          <div className="mb-2">
                            <div className="flex items-center justify-between text-[10px] text-muted mb-1.5">
                              <span>{new Date(o.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
                              <span className="font-bold tnum">{progress}% elapsed</span>
                              <span>{new Date(o.endDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
                            </div>
                            <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--surface-3)' }}>
                              <div
                                className="h-full rounded-full transition-all duration-700"
                                style={{
                                 width: `${progress}%`,
                                 background: progress >= 100 ? 'var(--bad)' : status.pulse ? 'var(--ok)' : 'var(--accent)',
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Actions footer */}
                      <div className="px-5 py-3 border-t border-line bg-surface-1 flex items-center justify-between gap-2">
                        <button
                          onClick={() => toggleActive((o.id || o._id))}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all hover:bg-surface-2 text-ink"
                        >
                          {o.isActive ? <Pause size={13} /> : <Play size={13} />}
                          <span>{o.isActive ? 'Pause' : 'Activate'}</span>
                        </button>

                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => { setFormType(o.type); setBannerFiles([]); setBannerUrl(o.image || ''); setModal({ mode: 'edit', data: o }); }}
                            className="w-8 h-8 grid place-items-center rounded-lg hover:bg-surface-2 transition-colors text-muted hover:text-ink"
                            title="Edit Offer"
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            onClick={() => removeOffer((o.id || o._id), o.title)}
                            className="w-8 h-8 grid place-items-center rounded-lg hover:bg-surface-2 transition-colors text-muted hover:text-bad"
                            title="Delete Offer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          <Pagination 
            page={page} 
            setPage={setPage} 
            limit={limit} 
            setLimit={setLimit} 
            totalPages={Math.ceil(filtered.length / limit) || 1} 
            totalItems={filtered.length} 
          />
        </>
    )}

      {/* ══════════════════════════════════════════════ */}
      {/* ── Create / Edit Modal                       */}
      {/* ══════════════════════════════════════════════ */}
      {modal && createPortal(
        <div className="fixed inset-0 z-[9999] overflow-y-auto" onClick={() => setModal(null)}>
          <div className="fixed inset-0 bg-[#241B16]/50 backdrop-blur-sm" style={{ animation: 'fadeIn 0.2s ease both' }} />
          <div className="flex min-h-full items-center justify-center p-4">
            <form
              key={mockKey}
              onSubmit={handleSave}
              onClick={(e) => e.stopPropagation()}
              className="bg-paper rounded-xl w-full max-w-2xl relative border border-line animate-scale-in"
              style={{ boxShadow: '0 25px 60px -12px rgba(36,27,22,0.25)' }}
            >
              {/* Header */}
              <div className="flex items-center justify-between px-6 py-5 border-b border-line">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg grid place-items-center" style={{ background: 'var(--accent-wash)', color: 'var(--accent)' }}>
                    <Zap size={18} />
                  </div>
                  <h2 className="text-lg font-bold text-ink">{modal.mode === 'edit' ? 'Edit Offer' : 'Create Offer'}</h2>
                </div>
                <button type="button" onClick={() => setModal(null)} className="w-9 h-9 grid place-items-center rounded-lg hover:bg-surface-2 transition-colors text-muted hover:text-ink">
                  <X size={18} />
                </button>
              </div>

              <div className="p-6 space-y-5" style={{ background: 'var(--surface-2)' }}>
                {/* Type Selector — Icon Grid */}
                <div>
                  <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-2">Offer Type</label>
                  <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                    {OFFER_TYPES.map(t => {
                      const isSelected = formType === t.value;
                      return (
                        <button
                          key={t.value}
                          type="button"
                          onClick={() => setFormType(t.value)}
                          className="flex flex-col items-center gap-1 p-2.5 rounded-xl border-2 transition-all"
                          style={{
                            borderColor: isSelected ? t.color : 'var(--line)',
                            background: isSelected ? t.bg : 'var(--paper)',
                            color: isSelected ? t.color : 'var(--muted)',
                            transform: isSelected ? 'scale(1.05)' : 'scale(1)',
                          }}
                        >
                          <t.icon size={18} />
                          <span className="text-[9px] font-bold leading-tight text-center">{t.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Title + Description */}
                <div className="grid grid-cols-1 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1.5">Title *</label>
                    <input name="title" defaultValue={d.title || ''} className="form-input" required placeholder="e.g. Summer Flash Sale" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1.5">Description</label>
                    <input name="description" defaultValue={d.description || ''} className="form-input" placeholder="Shown to customers…" />
                  </div>
                </div>

                {/* Offer Banner Image */}
                <div className="border border-line rounded-lg p-4" style={{ background: 'var(--paper)' }}>
                  <div className="flex items-center justify-between mb-2.5 flex-wrap gap-2">
                    <label className="text-xs font-bold text-muted uppercase tracking-wider flex items-center gap-1.5">
                      <ImageIcon size={14} className="text-accent" /> Offer Banner Image (Optional)
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={generatingBanner}
                        onClick={(e) => handleAiSuggestBanner(e.currentTarget.closest('form'))}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 text-white shadow-md hover:brightness-105 active:scale-95 disabled:opacity-60 cursor-pointer"
                        title="Generate bespoke AI banner artwork for this festival/offer"
                      >
                        {generatingBanner ? (
                          <>
                            <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            <span>Creating Artwork...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles size={13} className="animate-pulse" />
                            <span>✨ AI Generate Banner</span>
                          </>
                        )}
                      </button>

                      {bannerUrl && (
                        <button
                          type="button"
                          onClick={() => { setBannerUrl(''); setBannerFiles([]); }}
                          className="text-xs text-bad hover:underline font-medium ml-1"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>

                  <ImageUploader
                    images={bannerFiles.length > 0 ? [] : (bannerUrl ? [bannerUrl] : [])}
                    onChange={(imgs) => { setBannerUrl(imgs[0] || ''); setBannerFiles([]); }}
                    newFiles={bannerFiles}
                    onFilesChange={(files) => {
                      setBannerFiles(files);
                      if (files.length === 0 && bannerUrl?.startsWith('blob:')) {
                        setBannerUrl('');
                      }
                    }}
                    multiple={false}
                    aspectRatio="16:7"
                    label="Upload offer banner image"
                    hint="Offer card banner — 1200×525px (16:7 ratio) recommended"
                  />

                  <div className="mt-3">
                    <label className="block text-[11px] font-medium text-muted mb-1">Or enter image URL</label>
                    <input
                      type="text"
                      value={bannerUrl}
                      onChange={(e) => setBannerUrl(e.target.value)}
                      placeholder="https://images.unsplash.com/... or https://res.cloudinary.com/..."
                      className="form-input text-xs"
                    />
                  </div>
                </div>

                {/* Discount Config (not for pure BOGO) */}
                {showValue && (
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1.5">Discount Type</label>
                      <select name="discountType" defaultValue={d.discountType || 'percentage'} className="form-input">
                        <option value="percentage">Percentage</option>
                        <option value="flat">Flat ₹</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1.5">Value *</label>
                      <input name="discountValue" type="number" defaultValue={d.discountValue ?? ''} className="form-input" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1.5">Max Discount (₹)</label>
                      <input name="maxDiscount" type="number" defaultValue={d.maxDiscount ?? ''} className="form-input" placeholder="No cap" />
                    </div>
                  </div>
                )}

                {/* BOGO fields */}
                {formType === 'bogo' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1.5">Buy Quantity *</label>
                      <input name="buyQuantity" type="number" min="1" defaultValue={d.buyQuantity ?? 1} className="form-input" required />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1.5">Get Free Quantity *</label>
                      <input name="getQuantity" type="number" min="1" defaultValue={d.getQuantity ?? 1} className="form-input" required />
                    </div>
                  </div>
                )}

                {/* Schedule + Min Purchase */}
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1.5">Min Purchase (₹)</label>
                    <input name="minPurchase" type="number" defaultValue={d.minPurchase === 0 ? '' : (d.minPurchase ?? '')} placeholder="0" className="form-input" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1.5">Start Date *</label>
                    <input name="startDate" type="datetime-local" defaultValue={d.startDate ? d.startDate.slice(0, 16) : ''} className="form-input" required />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1.5">End Date *</label>
                    <input name="endDate" type="datetime-local" defaultValue={d.endDate ? d.endDate.slice(0, 16) : ''} className="form-input" required />
                  </div>
                </div>

                {/* Targeting Configuration */}
                {['brandDiscount', 'categoryDiscount', 'combo', 'bundle', 'flashSale', 'festival', 'bogo'].includes(formType) && (
                  <div className="grid grid-cols-1 gap-4 border border-line rounded-lg p-4" style={{ background: 'var(--paper)' }}>
                    <h3 className="text-sm font-bold text-ink flex items-center gap-2"><Target size={16} /> Select Targets</h3>
                    {['brandDiscount', 'bogo'].includes(formType) && (
                      <div>
                        <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-2">Select Brands *</label>
                        <div className="max-h-48 overflow-y-auto border border-line rounded bg-surface-2 p-2 grid grid-cols-2 gap-1">
                          {brands.map(b => (
                            <label key={b.id || b._id} className="flex items-center gap-2 text-sm p-1.5 hover:bg-surface-3 cursor-pointer rounded">
                              <input type="checkbox" name="applicableBrands" value={b.id || b._id} defaultChecked={d.applicableBrands?.includes(b.id || b._id)} className="accent-[var(--accent)]" />
                              {b.name}
                            </label>
                          ))}
                        </div>
                      </div>
                    )}
                    {['categoryDiscount', 'bogo'].includes(formType) && (
                      <div>
                        <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-2">Select Categories *</label>
                        <div className="max-h-48 overflow-y-auto border border-line rounded bg-surface-2 p-2 grid grid-cols-2 gap-1">
                          {categories.map(c => (
                            <div key={c.id || c._id} className="flex flex-col gap-1">
                              <label className="flex items-center gap-2 text-sm p-1.5 hover:bg-surface-3 cursor-pointer rounded font-bold">
                                <input type="checkbox" name="applicableCategories" value={c.id || c._id} defaultChecked={d.applicableCategories?.includes(c.id || c._id)} className="accent-[var(--accent)]" />
                                {c.name}
                              </label>
                              {c.subs?.map(s => (
                                <label key={s.id || s._id} className="flex items-center gap-2 text-sm p-1.5 ml-4 hover:bg-surface-3 cursor-pointer rounded text-muted">
                                  <input type="checkbox" name="applicableCategories" value={s.id || s._id} defaultChecked={d.applicableCategories?.includes(s.id || s._id)} className="accent-[var(--accent)]" />
                                  {s.name}
                                </label>
                              ))}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {['combo', 'bundle', 'flashSale', 'festival', 'bogo'].includes(formType) && (() => {
                      const fieldName = ['combo', 'bundle'].includes(formType) ? 'bundleProducts' : 'applicableProducts';

                      const filteredTargetProducts = products.filter(p => {
                        if (!targetSearch.trim()) return true;
                        const query = targetSearch.toLowerCase().trim();
                        if (p.name?.toLowerCase().includes(query)) return true;
                        if (p.brand?.name?.toLowerCase().includes(query)) return true;
                        if (p.category?.name?.toLowerCase().includes(query)) return true;
                        if (p.variants?.some(v => (v.name || v.pack_label)?.toLowerCase().includes(query))) return true;
                        return false;
                      });

                      return (
                        <div className="flex flex-col gap-2">
                          {/* Hidden inputs to guarantee FormData serialization */}
                          {Array.from(selectedTargetIds).map(id => (
                            <input key={id} type="hidden" name={fieldName} value={id} />
                          ))}

                          <div className="flex items-center justify-between">
                            <label className="block text-xs font-bold text-muted uppercase tracking-wider">
                              Select Products &amp; Variants {['combo', 'bundle'].includes(formType) ? '*' : '(Optional)'}
                            </label>
                            <span className="text-[11px] text-muted">
                              {selectedTargetIds.size > 0 ? `${selectedTargetIds.size} target${selectedTargetIds.size === 1 ? '' : 's'} active` : 'All items eligible (no restrictions)'}
                            </span>
                          </div>

                          {/* Search products & variants */}
                          <div className="relative">
                            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
                            <input
                              type="text"
                              placeholder="Filter products or variant sizes (e.g. 1 Litre, 500g, Oil)..."
                              value={targetSearch}
                              onChange={e => setTargetSearch(e.target.value)}
                              className="form-input pl-8 py-1.5 text-xs w-full"
                            />
                            {targetSearch && (
                              <button
                                type="button"
                                onClick={() => setTargetSearch('')}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-ink text-xs font-bold"
                              >
                                ×
                              </button>
                            )}
                          </div>

                          {/* Product and Variant List */}
                          <div className="max-h-72 overflow-y-auto border border-line rounded bg-surface-2 p-2 flex flex-col gap-1.5">
                            {filteredTargetProducts.map(p => {
                              const pId = String(p.id || p._id);
                              const variants = p.variants || [];
                              const hasVars = variants.length > 0;

                              const isVariantSelected = (v) => {
                                const vKey = `v:${v.id}`;
                                return selectedTargetIds.has(vKey) || selectedTargetIds.has(String(v.id)) || selectedTargetIds.has(pId);
                              };

                              const selectedVarsCount = hasVars ? variants.filter(v => isVariantSelected(v)).length : 0;
                              const areAllSelected = hasVars ? (selectedVarsCount === variants.length && variants.length > 0) : selectedTargetIds.has(pId);
                              const areSomeSelected = hasVars ? (selectedVarsCount > 0 && selectedVarsCount < variants.length) : false;
                              const isParentChecked = areAllSelected;
                              const isExpanded = expandedProductIds.has(p.id || p._id) || targetSearch.trim().length > 0 || areSomeSelected || areAllSelected;
                              const pImg = p.thumbnail || p.image || (p.images && p.images[0]);

                              const prices = hasVars ? variants.map(v => Number(v.price)).filter(n => !isNaN(n)) : [Number(p.price) || 0];
                              const minPrice = prices.length ? Math.min(...prices) : (p.price || 0);
                              const maxPrice = prices.length ? Math.max(...prices) : (p.price || 0);
                              const priceDisplay = minPrice === maxPrice ? `₹${minPrice}` : `₹${minPrice} – ₹${maxPrice}`;

                              return (
                                <div key={pId} className={`border rounded-lg p-2 transition-all ${areAllSelected || areSomeSelected ? 'border-orange-300 bg-orange-50/20' : 'border-line/60 bg-paper'}`}>
                                  {/* Main Product Row */}
                                  <div className="flex items-center gap-2.5">
                                    <input
                                      type="checkbox"
                                      checked={isParentChecked}
                                      onChange={() => handleToggleProduct(p)}
                                      id={`target-prod-${pId}`}
                                      className="accent-[var(--accent)] w-4 h-4 rounded cursor-pointer shrink-0"
                                    />
                                    {pImg ? (
                                      <img src={pImg} alt="" className="w-8 h-8 rounded object-cover shrink-0 border border-line/40" />
                                    ) : null}
                                    <label htmlFor={`target-prod-${pId}`} className="font-medium text-xs text-ink flex-1 truncate cursor-pointer select-none">
                                      {p.name}
                                      {p.brand?.name && <span className="text-[10px] text-muted ml-1.5 font-normal">({p.brand.name})</span>}
                                    </label>

                                    {/* Selection status badge */}
                                    {areSomeSelected && (
                                      <span className="text-[10px] font-bold text-amber-700 bg-amber-100/80 px-2 py-0.5 rounded border border-amber-300 shrink-0">
                                        {selectedVarsCount} of {variants.length} selected
                                      </span>
                                    )}
                                    {areAllSelected && hasVars && (
                                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded border border-emerald-300 shrink-0">
                                        All {variants.length} selected
                                      </span>
                                    )}

                                    {/* Variant Badge & Expand Toggle */}
                                    {hasVars && (
                                      <button
                                        type="button"
                                        onClick={() => toggleExpandProduct(p.id || p._id)}
                                        className="px-2 py-0.5 rounded text-[10px] font-semibold bg-surface-2 hover:bg-surface-3 text-muted hover:text-ink border border-line flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
                                      >
                                        <span>{variants.length} variants</span>
                                        <ChevronDown size={12} className={`transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} />
                                      </button>
                                    )}

                                    <span className="text-ink text-xs font-semibold whitespace-nowrap shrink-0 tnum">
                                      {priceDisplay}
                                    </span>
                                  </div>

                                  {/* Variants Breakdown */}
                                  {hasVars && isExpanded && (
                                    <div className="mt-2 pt-2 border-t border-line/40 pl-6 flex flex-col gap-1">
                                      <div className="text-[10px] font-bold uppercase tracking-wider text-muted mb-0.5 flex items-center justify-between">
                                        <span>Variants ({variants.length})</span>
                                        <span className="text-[9px] font-normal text-muted/80">Tick only the variants you want on sale</span>
                                      </div>
                                      {variants.map(v => {
                                        const isChecked = isVariantSelected(v);
                                        const vLabel = v.pack_label || v.packLabel || v.name;
                                        return (
                                          <label
                                            key={v.id}
                                            className={`flex items-center gap-2 text-xs p-1.5 rounded cursor-pointer transition-colors border ${isChecked ? 'bg-orange-50/60 border-orange-200' : 'hover:bg-surface-2 border-transparent'}`}
                                          >
                                            <input
                                              type="checkbox"
                                              checked={isChecked}
                                              onChange={() => handleToggleVariant(p, v)}
                                              className="accent-[var(--accent)] w-3.5 h-3.5 rounded cursor-pointer shrink-0"
                                            />
                                            <span className="font-medium text-ink flex-1 truncate">
                                              {vLabel}
                                            </span>
                                            <span className="text-muted text-[11px] font-medium tnum">
                                              ₹{v.price}
                                              {v.mrp && v.mrp > v.price ? (
                                                <span className="line-through text-[10px] text-muted/70 ml-1">₹{v.mrp}</span>
                                              ) : null}
                                            </span>
                                            {v.stock !== undefined && (
                                              <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${v.stock > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                                                {v.stock > 0 ? `${v.stock} in stock` : 'Out of stock'}
                                              </span>
                                            )}
                                          </label>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                            {filteredTargetProducts.length === 0 && (
                              <div className="text-center py-4 text-xs text-muted">
                                No products or variants matching "{targetSearch}"
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* Toggles */}
                <div className="flex items-center gap-6">
                  <label className="flex items-center gap-2 text-sm text-ink cursor-pointer">
                    <input type="checkbox" name="isActive" defaultChecked={d.isActive ?? true} className="w-4 h-4 rounded accent-[var(--accent)]" />
                    <span className="font-medium">Active</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <label className="text-xs font-bold text-muted uppercase tracking-wider">Sort</label>
                    <input name="sortOrder" type="number" defaultValue={d.sortOrder === 0 ? '' : (d.sortOrder ?? '')} placeholder="0" className="form-input w-20" />
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="px-6 py-4 border-t border-line flex justify-between gap-2">
                <button type="button" onClick={handleMockData} className="btn btn-secondary text-accent" style={{ background: 'var(--accent-wash)' }}>
                  <Zap size={14} /> Mock Data
                </button>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setModal(null)} className="btn btn-secondary">Cancel</button>
                  <button type="submit" disabled={saving} className="btn btn-primary">
                    <CheckCircle2 size={15} />
                    {saving ? 'Saving...' : modal.mode === 'edit' ? 'Update Offer' : 'Create Offer'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

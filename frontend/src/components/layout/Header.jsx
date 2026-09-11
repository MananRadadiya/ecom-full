'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useState, useEffect, useRef } from 'react';

const AVATAR_STORAGE_KEY = 'profileAvatar';
import { useRouter, usePathname } from 'next/navigation';
import {
  Search, User, Heart, ShoppingBag, Menu, X, Clock, TrendingUp, ArrowUpLeft, ArrowLeft, Mic, ScanBarcode, ArrowRight, Tag, Layers, ChevronDown
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/hooks/useCart';
import { useWishlist } from '@/hooks/useWishlist';
import { useSettings } from '@/context/SettingsContext';
import { useSearchHistory, TRENDING } from '@/hooks/useSearchHistory';
import BarcodeScanner from '../ui/BarcodeScanner';
import FallbackImage from '../ui/FallbackImage';
// Dynamic categories will be fetched inside the component
import apiClient from '@/lib/apiClient';
import {
  NavShopIcon,
  NavCategoriesIcon,
  NavOffersIcon,
  NavPaperPlaneDoodle,
} from './NavDoodleIcons';

/* Demo categories fallback if API categories are loading or empty */
const DEMO_CATEGORIES = [
  { name: 'Fruits & Vegetables', slug: 'fruits-vegetables', image: null, href: '/category/fruits-vegetables' },
  { name: 'Dairy & Eggs', slug: 'dairy-eggs', image: null, href: '/category/dairy-eggs' },
  { name: 'Bakery', slug: 'bakery', image: null, href: '/category/bakery' },
  { name: 'Pantry', slug: 'pantry', image: null, href: '/category/pantry' },
  { name: 'Beverages', slug: 'beverages', image: null, href: '/category/beverages' },
  { name: 'Frozen', slug: 'frozen', image: null, href: '/category/frozen' },
  { name: 'Snacks', slug: 'snacks', image: null, href: '/category/snacks' },
  { name: 'Household', slug: 'household', image: null, href: '/category/household' },
];

const PRIMARY_NAV = [
  { name: 'Shop', href: '/shop', icon: NavShopIcon },
  { name: 'Categories', href: '/categories', megaMenu: true, icon: NavCategoriesIcon },
  { name: 'Offers', href: '/offers', icon: NavOffersIcon },
];

export default function Header() {
  const { user, isAuthenticated, logout } = useAuth();
  const { itemCount } = useCart();
  const { items: wishlistItems } = useWishlist();
  const { freeDeliveryThreshold } = useSettings();

  const router = useRouter();
  const pathname = usePathname();

  const { recent, remember, clearRecent, suggestions, results, loading, query, setSuggestions } = useSearchHistory();

  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [inlineSearchFocused, setInlineSearchFocused] = useState(false);
  const [q, setQ] = useState('');
  const [listening, setListening] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);
  const [drawerCatOpen, setDrawerCatOpen] = useState(false);
  const [avatar, setAvatar] = useState(null);
  const searchRef = useRef(null);
  const inlineSearchRef = useRef(null);
  const inlineInputRef = useRef(null);

  // Dynamic Categories State
  const [topCategories, setTopCategories] = useState([]);
  const [allCategoriesForMobile, setAllCategoriesForMobile] = useState([]);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await apiClient.get('/categories');
        const categories = res.data || [];

        if (categories.length > 0) {
          const sorted = categories
            .filter(c => c.isActive !== false)
            .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));

          setTopCategories(
            sorted.slice(0, 8).map(c => ({
              name: c.name,
              slug: c.slug,
              image: c.image,
              href: `/category/${c.slug}`,
            }))
          );

          setAllCategoriesForMobile(
            sorted.map(c => ({
              name: c.name,
              slug: c.slug,
              image: c.image,
              href: `/category/${c.slug}`,
            }))
          );
        } else {
          setTopCategories(DEMO_CATEGORIES);
          setAllCategoriesForMobile(DEMO_CATEGORIES);
        }
      } catch (err) {
        console.error('Failed to load categories, using fallback', err);
        setTopCategories(DEMO_CATEGORIES);
        setAllCategoriesForMobile(DEMO_CATEGORIES);
      }
    };
    fetchCategories();
  }, []);

  // Load avatar and listen for updates from the profile page
  useEffect(() => {
    const load = () => setAvatar(localStorage.getItem(AVATAR_STORAGE_KEY));
    load();
    window.addEventListener('storage', load);
    return () => window.removeEventListener('storage', load);
  }, []);

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        setScrolled((prev) => {
          // Hysteresis: need to scroll past 30px to activate, back under 10px to deactivate
          if (!prev && y > 30) return true;
          if (prev && y < 10) return false;
          return prev;
        });
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => { if (searchOpen) setTimeout(() => searchRef.current?.focus(), 120); }, [searchOpen]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setInlineSearchFocused(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (inlineSearchRef.current && !inlineSearchRef.current.contains(e.target)) {
        setInlineSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const isLocked = menuOpen || searchOpen;
    if (isLocked) {
      const scrollY = window.scrollY;
      document.body.style.position = 'fixed';
      document.body.style.top = `-${scrollY}px`;
      document.body.style.width = '100%';
    } else {
      const scrollY = document.body.style.top;
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.width = '';
      if (scrollY) {
        window.scrollTo(0, parseInt(scrollY || '0') * -1);
      }
    }
  }, [menuOpen, searchOpen]);

  const onChange = (e) => { setQ(e.target.value); query(e.target.value); };

  const submit = (term) => {
    const value = (term ?? q).trim();
    if (!value) return;
    remember(value);
    setSearchOpen(false);
    setInlineSearchFocused(false);
    setQ('');
    setSuggestions([]);
    router.push(`/shop?search=${encodeURIComponent(value)}`);
  };

  const goToProduct = (p) => {
    remember(p.name);
    setSearchOpen(false);
    setInlineSearchFocused(false);
    setQ('');
    setSuggestions([]);
    router.push(`/product/${p.slug || p.id}`);
  };

  const goToCategory = (c) => {
    remember(c.name);
    setSearchOpen(false);
    setInlineSearchFocused(false);
    setQ('');
    setSuggestions([]);
    router.push(`/category/${c.slug}`);
  };

  const goToBrand = (b) => {
    remember(b.name);
    setSearchOpen(false);
    setInlineSearchFocused(false);
    setQ('');
    setSuggestions([]);
    router.push(`/shop?brand=${b.slug || b.id}`);
  };

  const startVoiceSearch = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert('Voice search is not supported in your browser.');
      return;
    }
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setListening(true);
    recognition.onresult = (event) => {
      const speechResult = event.results[0][0].transcript;
      setQ(speechResult);
      query(speechResult);
    };
    recognition.onerror = (e) => {
      console.error('Speech recognition error:', e.error);
      if (e.error === 'not-allowed') {
        alert('Microphone access denied. Please enable microphone permissions in your browser.');
      }
      setListening(false);
    };
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const handleScan = (text) => {
    setScanOpen(false);
    setSearchOpen(true);
    setQ(text);
    query(text);
    submit(text);
  };

  // Hide header on login page
  if (pathname === '/login' || pathname.startsWith('/login')) {
    return null;
  }

  return (
    <>
      {/* Announcement bar — collapses away smoothly */}
      <div className={`bg-ink text-paper text-xs overflow-hidden transition-[max-height,opacity] duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] ${scrolled ? 'max-h-0 opacity-0' : 'max-h-9 opacity-100'}`}>
        <div className="container flex items-center justify-between h-[32px] sm:h-[36px]">
          <span className="truncate mr-2" suppressHydrationWarning>
            <span className="hidden sm:inline" suppressHydrationWarning>Free delivery over ₹{freeDeliveryThreshold} · Same-day slots across the city</span>
            <span className="sm:hidden" suppressHydrationWarning>Free delivery over ₹{freeDeliveryThreshold}</span>
          </span>
          <div className="hidden sm:flex gap-6 shrink-0 text-[oklch(0.65_0.008_55)]">
            <Link href="/orders" className="hover:text-paper transition-colors">Track order</Link>
            <Link href="/pages/faq" className="hover:text-paper transition-colors">Help</Link>
          </div>
        </div>
      </div>

      {/* Header — floating glassmorphic island on scroll */}
      <div
        className={`sticky top-0 z-40 header-sticky-wrap ${scrolled ? 'header-scrolled' : ''}`}
      >
        <header
          className={`transition-[border-radius,box-shadow,border-color,background-color] duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] ${
            scrolled
              ? 'rounded-[18px] sm:rounded-[20px] lg:rounded-[22px] border border-[oklch(0.6_0.01_55/0.12)] backdrop-blur-2xl backdrop-saturate-[1.4] bg-[oklch(0.968_0.004_80/0.82)] shadow-[0_4px_6px_-1px_oklch(0.2_0.02_60/0.06),0_12px_40px_-8px_oklch(0.2_0.02_60/0.12),0_0_0_0.5px_oklch(0.6_0.01_55/0.06),inset_0_0.5px_0_oklch(1_0_0/0.3)]'
              : 'rounded-none bg-paper border-b border-line shadow-none'
          }`}
        >
          <div className="container">
            <div className={`flex items-center justify-between gap-3 lg:gap-2.5 xl:gap-4 transition-[height] duration-400 ease-[cubic-bezier(0.4,0,0.2,1)] ${scrolled ? 'h-[calc(var(--header-h)-4px)]' : 'h-[var(--header-h)]'}`}>
            {/* Logo + Fresh Doodle 1: Paper Airplane in left red marked area */}
            <div className="flex items-center gap-3 sm:gap-5 shrink-0">
              <Link href="/" className="flex items-center gap-1.5 font-display text-lg sm:text-xl font-semibold tracking-tight transition-none hover:transform-none">
                <img src="/images/logo.png" alt="GroceryHub" className="h-8 sm:h-9 object-contain" />
              </Link>
              <div className="hidden md:flex items-center select-none pointer-events-none pl-1 animate-header-airplane-fly motion-reduce:animate-none" aria-hidden="true">
                <img
                  src="/images/notion-peekers/navbar-paper-airplane.png"
                  alt=""
                  width={96}
                  height={31}
                  className="h-7 lg:h-[31px] w-auto block drop-shadow-[0_1px_4px_rgba(33,30,27,0.04)]"
                  loading="eager"
                />
              </div>
            </div>

            {/* Desktop nav */}
            <nav className="hidden lg:flex items-center justify-center gap-4 xl:gap-7 shrink-0">
              {PRIMARY_NAV.map((item) => {
                const Icon = item.icon;
                const isActive = item.megaMenu
                  ? pathname.startsWith('/category') || pathname === '/categories'
                  : (pathname.startsWith(item.href) && item.href !== '/') || pathname === item.href;

                return item.megaMenu ? (
                  <div key={item.name} className="group relative">
                    <span className={`relative text-sm font-medium py-2 inline-flex items-center gap-[7px] cursor-pointer select-none transition-colors duration-200 hover:text-ink [&>svg]:transition-[transform,color] [&>svg]:duration-200 hover:[&>svg]:-translate-y-0.5 hover:[&>svg]:text-accent after:content-[''] after:absolute after:inset-x-0 after:bottom-0 after:h-[2.5px] after:bg-accent after:rounded-full after:origin-center after:transition-[transform,opacity] after:duration-250 ${
                      isActive
                        ? 'text-ink font-semibold [&>svg]:text-ink after:scale-x-100 after:opacity-100'
                        : 'text-ink-2 after:scale-x-0 after:opacity-0 hover:after:scale-x-60 hover:after:opacity-50'
                    }`}>
                      <Icon className="w-[18px] h-[18px] shrink-0" />
                      <span>{item.name}</span>
                    </span>
                    {/* Mega menu */}
                    <div className="absolute left-1/2 -translate-x-1/2 translate-y-1 top-full pt-3 opacity-0 invisible pointer-events-none transition-[opacity,transform,visibility] duration-300 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] group-hover:opacity-100 group-hover:visible group-hover:pointer-events-auto group-hover:translate-y-0 z-50">
                      <div className="bg-paper rounded-2xl p-5 w-[600px] shadow-[0_12px_40px_oklch(0.2_0.02_60/0.14),0_0_0_1px_oklch(0.6_0.01_55/0.08)]">
                        <div className="grid grid-cols-4 gap-3">
                          {(topCategories.length > 0 ? topCategories : DEMO_CATEGORIES).map((cat) => (
                            <Link key={cat.slug} href={cat.href} className="group/cat relative rounded-xl overflow-hidden aspect-square bg-surface-2 [&_img]:transition-transform [&_img]:duration-350 [&_img]:[transition-timing-function:cubic-bezier(0.22,1,0.36,1)] hover:[&_img]:scale-108">
                              <FallbackImage src={cat.image} alt={cat.name} className="absolute inset-0 w-full h-full object-cover" fallbackText={cat.name} />
                              <div className="absolute inset-0 bg-gradient-to-t from-ink/70 to-transparent" />
                              <span className="absolute bottom-2 left-2 right-2 text-xs font-semibold text-paper leading-tight">{cat.name}</span>
                            </Link>
                          ))}
                        </div>
                        <div className="mt-4 pt-3 border-t border-line text-center">
                          <Link href="/categories" className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:text-accent-hover transition-colors">
                            View all categories <ArrowRight size={14} />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={`relative text-sm font-medium py-2 inline-flex items-center gap-[7px] select-none transition-colors duration-200 hover:text-ink [&>svg]:transition-[transform,color] [&>svg]:duration-200 hover:[&>svg]:-translate-y-0.5 hover:[&>svg]:text-accent after:content-[''] after:absolute after:inset-x-0 after:bottom-0 after:h-[2.5px] after:bg-accent after:rounded-full after:origin-center after:transition-[transform,opacity] after:duration-250 ${
                      isActive
                        ? 'text-ink font-semibold [&>svg]:text-ink after:scale-x-100 after:opacity-100'
                        : 'text-ink-2 after:scale-x-0 after:opacity-0 hover:after:scale-x-60 hover:after:opacity-50'
                    }`}
                  >
                    <Icon className="w-[18px] h-[18px] shrink-0" />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Action icons & Desktop Inline Search */}
            <div className="flex items-center justify-end shrink-0 gap-1.5 sm:gap-2 xl:gap-2.5">
              {/* Desktop Inline Search Bar matching user design reference */}
              <div ref={inlineSearchRef} className="relative hidden lg:block mr-1">
                <form suppressHydrationWarning onSubmit={(e) => { e.preventDefault(); submit(); }} className="relative flex items-center">
                  <div
                    className={`flex items-center h-9 sm:h-10 rounded-full shrink-0 border transition-[width,background-color,border-color,box-shadow] duration-240 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] ${
                      inlineSearchFocused
                        ? 'bg-paper border-ink shadow-[0_4px_16px_rgba(0,0,0,0.08),0_0_0_1px_var(--ink)] w-[170px] xl:w-[220px] 2xl:w-[260px]'
                        : 'bg-surface-2 border-transparent hover:bg-[oklch(0.94_0.006_78)] hover:border-line w-[140px] xl:w-[185px] 2xl:w-[220px]'
                    }`}
                  >
                    <Search size={16} strokeWidth={1.75} className="text-muted shrink-0 ml-3 mr-1.5 pointer-events-none" />
                    <input
                      suppressHydrationWarning
                      ref={inlineInputRef}
                      type="text"
                      value={q}
                      onChange={onChange}
                      onFocus={() => setInlineSearchFocused(true)}
                      placeholder="Search groceries..."
                      className="bg-transparent border-none outline-none text-[13px] text-ink placeholder:text-muted/80 w-full pr-2"
                      autoComplete="off"
                      spellCheck="false"
                    />
                    {loading && (
                      <span className="w-3.5 h-3.5 border-2 border-line border-t-accent rounded-full animate-spin shrink-0 mr-2.5" />
                    )}
                    {q && !loading && (
                      <button
                        suppressHydrationWarning
                        type="button"
                        onClick={() => { setQ(''); query(''); }}
                        className="text-muted hover:text-ink p-1 mr-1.5 rounded-full hover:bg-surface-3 shrink-0 transition-colors"
                        aria-label="Clear search"
                      >
                        <X size={13} />
                      </button>
                    )}
                  </div>
                </form>

                {/* Dropdown panel */}
                {inlineSearchFocused && (
                  <div className="absolute top-full mt-2.5 right-0 w-[340px] sm:w-[380px] bg-paper border border-line rounded-2xl shadow-[0_16px_40px_rgba(0,0,0,0.12),0_4px_12px_rgba(0,0,0,0.04)] animate-search-dropdown-fade overflow-hidden z-50">
                    {q.trim().length >= 2 ? (
                      <div className="p-2">
                        {loading ? (
                          <div className="py-8 text-center text-sm text-muted flex items-center justify-center gap-2">
                            <span className="w-4 h-4 border-2 border-line border-t-accent rounded-full animate-spin" />
                            <span>Searching fresh groceries...</span>
                          </div>
                        ) : (results.products.length > 0 || results.categories.length > 0 || results.brands.length > 0) ? (
                          <div>
                            {/* Products */}
                            {results.products.length > 0 && (
                              <div className="mb-2">
                                <div className="text-[11px] font-bold text-muted uppercase tracking-wider px-3 py-1.5 flex items-center gap-1.5">
                                  <Search size={11} /> Products
                                </div>
                                <div className="flex flex-col gap-0.5">
                                  {results.products.slice(0, 4).map((p) => (
                                    <button
                                      key={p.id || p.slug}
                                      onClick={() => goToProduct(p)}
                                      className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-surface-2 text-left transition-colors group"
                                    >
                                      <div className="w-9 h-9 rounded-lg overflow-hidden bg-surface-2 border border-line shrink-0">
                                        <FallbackImage
                                          src={p.thumbnail || p.images?.[0]}
                                          alt={p.name}
                                          className="w-full h-full object-cover"
                                          iconSize={14}
                                        />
                                      </div>
                                      <div className="min-w-0 flex-1">
                                        <div className="text-xs font-semibold text-ink group-hover:text-accent truncate transition-colors">
                                          {p.name}
                                        </div>
                                        {p.brand?.name && (
                                          <div className="text-[11px] text-muted truncate">{p.brand.name}</div>
                                        )}
                                      </div>
                                      <span className="text-xs font-bold text-ink shrink-0">₹{Number(p.price).toFixed(0)}</span>
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Categories */}
                            {results.categories.length > 0 && (
                              <div className="mb-2 pt-2 border-t border-line">
                                <div className="text-[11px] font-bold text-muted uppercase tracking-wider px-3 py-1 flex items-center gap-1.5">
                                  <Layers size={11} /> Categories
                                </div>
                                <div className="flex flex-wrap gap-1.5 px-3 py-1.5">
                                  {results.categories.slice(0, 5).map((c) => (
                                    <button
                                      key={c.id || c.slug}
                                      onClick={() => goToCategory(c)}
                                      className="text-xs px-2.5 py-1 rounded-full bg-surface-2 hover:bg-surface-3 text-ink-2 hover:text-ink border border-line transition-colors"
                                    >
                                      {c.name}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Brands */}
                            {results.brands.length > 0 && (
                              <div className="mb-2 pt-2 border-t border-line">
                                <div className="text-[11px] font-bold text-muted uppercase tracking-wider px-3 py-1 flex items-center gap-1.5">
                                  <Tag size={11} /> Brands
                                </div>
                                <div className="flex flex-wrap gap-1.5 px-3 py-1.5">
                                  {results.brands.slice(0, 4).map((b) => (
                                    <button
                                      key={b.id || b.slug}
                                      onClick={() => goToBrand(b)}
                                      className="text-xs px-2.5 py-1 rounded-full bg-surface-2 hover:bg-surface-3 text-ink-2 hover:text-ink border border-line transition-colors"
                                    >
                                      {b.name}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* View all results button */}
                            <div className="pt-2 border-t border-line text-center">
                              <button
                                onClick={() => submit()}
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:text-accent-hover py-1.5 transition-colors"
                              >
                                See all results for &ldquo;{q.trim()}&rdquo; <ArrowRight size={13} />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="py-8 text-center text-sm text-muted">
                            No products found for &ldquo;{q.trim()}&rdquo;.
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="p-3">
                        {recent.length > 0 && (
                          <div className="mb-3">
                            <div className="flex items-center justify-between mb-2 px-1">
                              <span className="text-[11px] font-bold text-muted uppercase tracking-wider flex items-center gap-1.5">
                                <Clock size={11} /> Recent Searches
                              </span>
                              <button onClick={clearRecent} className="text-[11px] text-muted hover:text-ink transition-colors">
                                Clear
                              </button>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {recent.slice(0, 5).map((term) => (
                                <button
                                  key={term}
                                  onClick={() => submit(term)}
                                  className="text-xs px-2.5 py-1 rounded-full bg-surface-2 hover:bg-surface-3 text-ink-2 hover:text-ink border border-line transition-colors flex items-center gap-1.5"
                                >
                                  <span>{term}</span>
                                  <ArrowUpLeft size={11} className="text-muted" />
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className={`${recent.length > 0 ? 'pt-2.5 border-t border-line' : ''}`}>
                          <div className="text-[11px] font-bold text-muted uppercase tracking-wider mb-2 px-1 flex items-center gap-1.5">
                            <TrendingUp size={11} /> Popular Searches
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {TRENDING.slice(0, 6).map((term) => (
                              <button
                                key={term}
                                onClick={() => submit(term)}
                                className="text-xs px-2.5 py-1 rounded-full bg-surface-2 hover:bg-surface-3 text-ink-2 hover:text-ink border border-line transition-colors"
                              >
                                {term}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-line flex items-center justify-between text-[11px] text-muted px-1">
                          <span className="hidden sm:inline">Press Enter to search</span>
                          <div className="flex items-center gap-3 ml-auto">
                            <button
                              type="button"
                              onClick={startVoiceSearch}
                              className="inline-flex items-center gap-1 hover:text-ink transition-colors"
                            >
                              <Mic size={12} /> Voice
                            </button>
                            <button
                              type="button"
                              onClick={() => { setInlineSearchFocused(false); setScanOpen(true); }}
                              className="inline-flex items-center gap-1 hover:text-ink transition-colors"
                            >
                              <ScanBarcode size={12} /> Barcode
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Mobile Search Icon Button (hidden on desktop) */}
              <button
                suppressHydrationWarning
                onClick={() => setSearchOpen(true)}
                aria-label="Search"
                className="lg:hidden grid place-items-center w-[34px] h-[34px] sm:w-9 sm:h-9 xl:w-[38px] xl:h-[38px] rounded-[10px] transition-[background,transform] duration-200 shrink-0 hover:bg-surface-2 hover:-translate-y-px active:scale-93"
              >
                <Search size={18} strokeWidth={1.5} />
              </button>
              <Link
                href="/wishlist"
                aria-label="Saved items"
                className="hidden lg:grid relative place-items-center w-[34px] h-[34px] sm:w-9 sm:h-9 xl:w-[38px] xl:h-[38px] rounded-[10px] transition-[background,transform] duration-200 shrink-0 hover:bg-surface-2 hover:-translate-y-px active:scale-93"
              >
                <Heart size={18} strokeWidth={1.5} />
                {wishlistItems?.length > 0 && (
                  <span className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-accent text-paper text-[10px] font-bold grid place-items-center pointer-events-none shadow-[0_0_0_2px_var(--paper)] animate-badge-pop">
                    {wishlistItems.length}
                  </span>
                )}
              </Link>
              <Link
                href="/cart"
                aria-label="Shopping bag"
                className="relative grid place-items-center w-[34px] h-[34px] sm:w-9 sm:h-9 xl:w-[38px] xl:h-[38px] rounded-[10px] transition-[background,transform] duration-200 shrink-0 hover:bg-surface-2 hover:-translate-y-px active:scale-93"
              >
                <ShoppingBag size={18} strokeWidth={1.5} />
                {itemCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-accent text-white text-[10px] font-bold grid place-items-center pointer-events-none shadow-[0_0_0_2px_var(--paper)] animate-badge-pop">
                    {itemCount}
                  </span>
                )}
              </Link>

              {isAuthenticated ? (
                <div className="relative hidden lg:block">
                  <button suppressHydrationWarning onClick={() => setUserMenuOpen((v) => !v)}
                    className="flex items-center gap-1.5 h-10 sm:h-11 px-1.5 sm:px-2 rounded-lg hover:bg-surface-2 transition-colors">
                    <span className="w-7 h-7 rounded-full overflow-hidden bg-ink text-paper grid place-items-center text-[11px] font-bold flex-shrink-0">
                      {avatar
                        ? <img src={avatar} alt="Profile" className="w-full h-full object-cover" />
                        : (user?.name?.[0]?.toUpperCase() || 'U')
                      }
                    </span>
                    <span className="hidden md:block text-sm font-medium max-w-[8ch] truncate">{user?.name}</span>
                  </button>
                  {userMenuOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setUserMenuOpen(false)} />
                      <div className="absolute right-0 mt-2 w-52 bg-paper rounded-[14px] py-2 shadow-[0_8px_30px_oklch(0.2_0.02_60/0.16),0_0_0_1px_oklch(0.6_0.01_55/0.08)] z-50 animate-menu-drop-in">
                        {[
                          { href: '/profile', label: 'My profile' },
                          { href: '/orders', label: 'My orders' },
                          { href: '/wishlist', label: 'Saved' },
                          { href: '/addresses', label: 'Addresses' },
                        ].map(({ href, label }) => (
                          <Link key={href} href={href} onClick={() => setUserMenuOpen(false)}
                            className="block px-4 py-2.5 text-sm text-ink-2 hover:bg-surface-2 hover:text-ink transition-colors">
                            {label}
                          </Link>
                        ))}
                        <div className="border-t border-line mt-1.5 pt-1.5">
                          <button suppressHydrationWarning onClick={() => { logout(); setUserMenuOpen(false); }}
                            className="w-full text-left px-4 py-2.5 text-sm text-accent hover:bg-accent-wash transition-colors">
                            Sign out
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <Link
                  href="/login"
                  className="hidden lg:inline-flex bg-ink text-paper text-[13px] font-semibold py-1.5 px-3.5 rounded-full whitespace-nowrap items-center justify-center shrink-0 transition-[background-color,transform] duration-200 hover:bg-[#332f2b] hover:-translate-y-px active:translate-y-0 ml-1"
                >
                  Sign in
                </Link>
              )}

              <button
                suppressHydrationWarning
                onClick={() => setMenuOpen((v) => !v)}
                aria-label="Menu"
                className="lg:hidden grid place-items-center w-[34px] h-[34px] sm:w-9 sm:h-9 xl:w-[38px] xl:h-[38px] rounded-[10px] transition-[background,transform] duration-200 shrink-0 hover:bg-surface-2 hover:-translate-y-px active:scale-93"
              >
                {menuOpen ? <X size={18} strokeWidth={1.5} /> : <Menu size={18} strokeWidth={1.5} />}
              </button>
            </div>
          </div>
        </div>

        </header>
      </div>

      {/* ═══════════════════════════════════════════════
          PREMIUM MOBILE DRAWER (outside header stacking context)
          ═══════════════════════════════════════════════ */}
      {menuOpen && (
        <>
          {/* Backdrop overlay */}
          <div
            className="fixed inset-0 z-[998] bg-[rgba(15,12,8,0.55)] backdrop-blur-[6px] animate-drawer-fade-in"
            onClick={() => setMenuOpen(false)}
          />

          <nav className="lg:hidden fixed top-0 right-0 bottom-0 w-[min(88vw,380px)] sm:w-[min(70vw,400px)] z-[999] bg-gradient-to-b from-[#FFFDF9] to-[#FFF8F0] flex flex-col shadow-[-8px_0_40px_rgba(0,0,0,0.18),-2px_0_12px_rgba(0,0,0,0.08)] animate-drawer-slide-in overflow-hidden" aria-label="Mobile navigation">
            {/* Drawer header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-black/[0.06] shrink-0 bg-[#FFFDF9]/92 backdrop-blur-[10px]">
              <Link href="/" onClick={() => setMenuOpen(false)} className="flex items-center gap-2">
                <img src="/images/logo.png" alt="GroceryHub" className="h-7 object-contain" />
              </Link>
              <button
                onClick={() => setMenuOpen(false)}
                className="w-[34px] h-[34px] rounded-full grid place-items-center bg-black/[0.05] hover:bg-black/10 active:bg-black/10 text-ink cursor-pointer border-none transition-all duration-200 hover:rotate-90 active:rotate-90"
                aria-label="Close menu"
              >
                <X size={18} strokeWidth={2} />
              </button>
            </div>

            {/* Scrollable content */}
            <div className="flex-1 overflow-y-auto overflow-x-hidden py-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
              {/* ── Primary Navigation ── */}
              <div className="px-5 py-3 animate-drawer-item-fade-up">
                {/* Shop */}
                {(() => {
                  const isShopActive = pathname.startsWith('/shop');
                  return (
                    <Link
                      href="/shop"
                      onClick={() => setMenuOpen(false)}
                      className={`group flex items-center gap-3.5 px-3.5 py-3 rounded-[14px] font-poppins text-[14.5px] transition-all duration-200 animate-drawer-item-fade-up mb-1 select-none ${
                        isShopActive
                          ? 'bg-gradient-to-br from-[#EE7E32]/[0.08] to-[#EE7E32]/[0.04] text-ink font-semibold'
                          : 'text-ink-2 font-medium hover:bg-black/[0.04] active:bg-black/[0.04] hover:text-ink'
                      }`}
                      style={{ animationDelay: '80ms' }}
                    >
                      <div className={`w-[38px] h-[38px] rounded-[12px] grid place-items-center shrink-0 transition-all duration-200 ${
                        isShopActive
                          ? 'bg-gradient-to-br from-[#EE7E32] to-[#D66B28] text-white shadow-[0_3px_10px_rgba(238,126,50,0.3)]'
                          : 'bg-black/[0.04] text-ink-2 group-hover:text-ink'
                      }`}>
                        <NavShopIcon className="w-5 h-5" />
                      </div>
                      <span>Shop</span>
                      <ArrowRight size={14} className="ml-auto opacity-40" />
                    </Link>
                  );
                })()}

                {/* Categories — expandable */}
                {(() => {
                  const isCatActive = pathname.startsWith('/category') || pathname === '/categories';
                  return (
                    <button
                      type="button"
                      onClick={() => setDrawerCatOpen(v => !v)}
                      className={`group flex items-center gap-3.5 px-3.5 py-3 rounded-[14px] font-poppins text-[14.5px] transition-all duration-200 animate-drawer-item-fade-up mb-1 select-none w-full border-none cursor-pointer text-left bg-transparent ${
                        isCatActive
                          ? 'bg-gradient-to-br from-[#EE7E32]/[0.08] to-[#EE7E32]/[0.04] text-ink font-semibold'
                          : 'text-ink-2 font-medium hover:bg-black/[0.04] active:bg-black/[0.04] hover:text-ink'
                      }`}
                      style={{ animationDelay: '130ms' }}
                    >
                      <div className={`w-[38px] h-[38px] rounded-[12px] grid place-items-center shrink-0 transition-all duration-200 ${
                        isCatActive
                          ? 'bg-gradient-to-br from-[#EE7E32] to-[#D66B28] text-white shadow-[0_3px_10px_rgba(238,126,50,0.3)]'
                          : 'bg-black/[0.04] text-ink-2 group-hover:text-ink'
                      }`}>
                        <NavCategoriesIcon className="w-5 h-5" />
                      </div>
                      <span>Categories</span>
                      <ChevronDown
                        size={16}
                        className={`ml-auto transition-transform duration-300 opacity-50 ${drawerCatOpen ? 'rotate-180' : 'rotate-0'}`}
                      />
                    </button>
                  );
                })()}

                {/* Category dropdown grid */}
                <div className={`overflow-hidden transition-[max-height,opacity,padding,margin] duration-350 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] px-1 ${
                  drawerCatOpen ? 'max-h-[500px] opacity-100 pt-2.5 pb-1.5 mb-1' : 'max-h-0 opacity-0 py-0 mb-0'
                }`}>
                  <div className="grid grid-cols-3 gap-2.5 mb-3.5">
                    {(allCategoriesForMobile.length > 0 ? allCategoriesForMobile : DEMO_CATEGORIES).slice(0, 6).map((cat, idx) => {
                      const isSubActive = pathname === `/category/${cat.slug}`;
                      return (
                        <Link
                          key={cat.slug}
                          href={cat.href}
                          onClick={() => setMenuOpen(false)}
                          className={`flex flex-col items-center gap-2 px-1.5 py-2.5 rounded-[14px] border transition-all duration-250 animate-drawer-item-fade-up hover:bg-white active:bg-white hover:border-[#EE7E32]/20 hover:-translate-y-0.5 hover:shadow-[0_4px_16px_rgba(0,0,0,0.08)] ${
                            isSubActive
                              ? 'border-[#EE7E32]/35 bg-[#EE7E32]/[0.05]'
                              : 'bg-white/70 border-black/[0.05]'
                          }`}
                          style={{ animationDelay: drawerCatOpen ? `${idx * 40 + 50}ms` : '0ms' }}
                        >
                          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-[12px] overflow-hidden bg-surface-2 shrink-0">
                            <FallbackImage
                              src={cat.image}
                              alt={cat.name}
                              className="w-full h-full object-cover"
                              fallbackText={cat.name.substring(0, 2)}
                              loading="lazy"
                            />
                          </div>
                          <span className="font-poppins text-[11px] sm:text-xs font-medium text-ink-2 text-center leading-[1.3] line-clamp-2">{cat.name}</span>
                        </Link>
                      );
                    })}
                  </div>
                  <Link
                    href="/categories"
                    onClick={() => setMenuOpen(false)}
                    className="inline-flex items-center gap-1.5 font-poppins text-[13px] font-semibold text-accent py-1 transition-all duration-200 hover:text-accent-hover hover:gap-2.5"
                  >
                    View all categories <ArrowRight size={14} />
                  </Link>
                </div>

                {/* Offers */}
                {(() => {
                  const isOffersActive = pathname === '/offers';
                  return (
                    <Link
                      href="/offers"
                      onClick={() => setMenuOpen(false)}
                      className={`group flex items-center gap-3.5 px-3.5 py-3 rounded-[14px] font-poppins text-[14.5px] transition-all duration-200 animate-drawer-item-fade-up mb-1 select-none ${
                        isOffersActive
                          ? 'bg-gradient-to-br from-[#EE7E32]/[0.08] to-[#EE7E32]/[0.04] text-ink font-semibold'
                          : 'text-ink-2 font-medium hover:bg-black/[0.04] active:bg-black/[0.04] hover:text-ink'
                      }`}
                      style={{ animationDelay: '180ms' }}
                    >
                      <div className={`w-[38px] h-[38px] rounded-[12px] grid place-items-center shrink-0 transition-all duration-200 ${
                        isOffersActive
                          ? 'bg-gradient-to-br from-[#EE7E32] to-[#D66B28] text-white shadow-[0_3px_10px_rgba(238,126,50,0.3)]'
                          : 'bg-gradient-to-br from-red-500/[0.08] to-red-500/[0.04] text-red-500'
                      }`}>
                        <NavOffersIcon className="w-5 h-5" />
                      </div>
                      <span>Offers</span>
                      <ArrowRight size={14} className="ml-auto opacity-40" />
                    </Link>
                  );
                })()}
              </div>

              {/* ── Quick Links ── */}
              <div className="px-5 py-3 border-t border-black/[0.05] animate-drawer-item-fade-up" style={{ animationDelay: '350ms' }}>
                <Link href="/wishlist" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 px-3.5 py-3 rounded-[12px] font-poppins text-[13.5px] font-medium text-ink-2 hover:bg-black/[0.03] active:bg-black/[0.03] hover:text-ink transition-all duration-200 mb-0.5">
                  <Heart size={16} strokeWidth={1.8} />
                  <span>Saved Items</span>
                  {wishlistItems?.length > 0 && (
                    <span className="ml-auto w-[22px] h-[22px] rounded-full grid place-items-center bg-accent text-white text-[10px] font-bold leading-none">{wishlistItems.length}</span>
                  )}
                </Link>
                <Link href="/cart" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 px-3.5 py-3 rounded-[12px] font-poppins text-[13.5px] font-medium text-ink-2 hover:bg-black/[0.03] active:bg-black/[0.03] hover:text-ink transition-all duration-200 mb-0.5">
                  <ShoppingBag size={16} strokeWidth={1.8} />
                  <span>Cart</span>
                  {itemCount > 0 && (
                    <span className="ml-auto w-[22px] h-[22px] rounded-full grid place-items-center bg-accent text-white text-[10px] font-bold leading-none">{itemCount}</span>
                  )}
                </Link>
                <Link href="/orders" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 px-3.5 py-3 rounded-[12px] font-poppins text-[13.5px] font-medium text-ink-2 hover:bg-black/[0.03] active:bg-black/[0.03] hover:text-ink transition-all duration-200 mb-0.5">
                  <Clock size={16} strokeWidth={1.8} />
                  <span>My Orders</span>
                </Link>
              </div>
            </div>

            {/* ── Bottom User Section ── */}
            <div className="shrink-0 px-5 py-4 border-t border-black/[0.06] bg-[#FFFDF9]/95 backdrop-blur-[10px]">
              {isAuthenticated ? (
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-10 h-10 rounded-full overflow-hidden bg-gradient-to-br from-ink to-[#3d3228] text-white grid place-items-center text-sm font-bold shrink-0 shadow-[0_2px_8px_rgba(0,0,0,0.12)]">
                      {avatar
                        ? <img src={avatar} alt="Profile" className="w-full h-full object-cover" />
                        : (user?.name?.[0]?.toUpperCase() || 'U')
                      }
                    </span>
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span className="font-poppins text-sm font-semibold text-ink whitespace-nowrap overflow-hidden text-ellipsis">{user?.name || 'User'}</span>
                      <Link href="/profile" onClick={() => setMenuOpen(false)} className="font-poppins text-[11.5px] font-medium text-accent hover:text-accent-hover transition-colors duration-200">
                        View profile →
                      </Link>
                    </div>
                  </div>
                  <button
                    suppressHydrationWarning
                    onClick={() => { logout(); setMenuOpen(false); }}
                    className="font-poppins text-xs font-semibold text-accent bg-[#EE7E32]/[0.08] hover:bg-[#EE7E32]/[0.14] px-4 py-2 rounded-[10px] cursor-pointer transition-all duration-200 shrink-0 whitespace-nowrap border-0"
                  >
                    Sign out
                  </button>
                </div>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-center gap-2.5 w-full px-5 py-3.5 rounded-[14px] bg-gradient-to-br from-ink to-[#3d3228] text-white font-poppins text-sm font-semibold transition-all duration-250 shadow-[0_4px_16px_rgba(0,0,0,0.15)] hover:-translate-y-0.5 hover:shadow-[0_6px_24px_rgba(0,0,0,0.22)]"
                >
                  <User size={16} strokeWidth={2} />
                  <span>Sign in / Register</span>
                </Link>
              )}
            </div>
          </nav>
        </>
      )}

      {/* ═══════════════════════════════════════════════
          FULL-SCREEN SEARCH MODAL (Mobile, Tablet & Desktop)
          ═══════════════════════════════════════════════ */}
      <div
        className={`fixed inset-0 z-[999] transition-all duration-250 flex flex-col bg-paper ${
          searchOpen ? 'visible opacity-100 pointer-events-auto' : 'invisible opacity-0 pointer-events-none'
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Search GroceryHub"
      >
        {/* Top Search Bar Header */}
        <div className="border-b border-line bg-paper px-3 sm:px-6 py-2.5 sm:py-3.5 shrink-0 shadow-[0_2px_8px_rgba(0,0,0,0.03)]">
          <div className="container max-w-5xl mx-auto flex items-center gap-2 sm:gap-3">
            {/* Search Input Form — full remaining width */}
            <form
              suppressHydrationWarning
              onSubmit={(e) => { e.preventDefault(); submit(); }}
              className="flex-1 flex items-center bg-surface-2 hover:bg-[oklch(0.94_0.006_78)] focus-within:bg-paper focus-within:border-ink rounded-full pl-3.5 pr-1.5 py-1.5 sm:py-2 border border-line transition-all min-w-0 shadow-sm"
            >
              <Search size={18} strokeWidth={2} className="text-muted shrink-0 mr-2 pointer-events-none" />
              <input
                suppressHydrationWarning
                ref={searchRef}
                value={q}
                onChange={onChange}
                placeholder="Search groceries, brands..."
                className="flex-1 bg-transparent border-none outline-none font-sans text-[14px] sm:text-[15px] text-ink placeholder:text-muted/75 min-w-0 py-1"
                autoComplete="off"
                spellCheck="false"
              />
              {loading && (
                <span className="w-4 h-4 border-2 border-line border-t-accent rounded-full animate-spin shrink-0 mr-1" />
              )}
              {q && !loading && (
                <button
                  suppressHydrationWarning
                  type="button"
                  onClick={() => { setQ(''); query(''); }}
                  className="w-5 h-5 rounded-full bg-surface-3 hover:bg-line text-muted hover:text-ink flex items-center justify-center shrink-0 transition-colors mr-1"
                  aria-label="Clear input"
                >
                  <X size={12} strokeWidth={2.5} />
                </button>
              )}

              {/* Voice Search inside input pill */}
              <button
                suppressHydrationWarning
                type="button"
                onClick={startVoiceSearch}
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-all shrink-0 ${
                  listening
                    ? 'bg-accent text-white animate-pulse shadow-[0_0_10px_rgba(238,126,50,0.5)]'
                    : 'text-muted hover:text-ink hover:bg-surface-3'
                }`}
                aria-label="Voice Search"
                title="Voice Search"
              >
                <Mic size={17} strokeWidth={1.75} />
              </button>

              {/* Barcode Scanner inside input pill */}
              <button
                suppressHydrationWarning
                type="button"
                onClick={() => setScanOpen(true)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-accent bg-[#FFF0E4] hover:bg-accent hover:text-white transition-all shrink-0 ml-0.5"
                aria-label="Barcode Search"
                title="Scan Barcode"
              >
                <ScanBarcode size={17} strokeWidth={1.75} />
              </button>
            </form>

            {/* Cancel / Close Button */}
            <button
              suppressHydrationWarning
              type="button"
              onClick={() => setSearchOpen(false)}
              className="text-xs sm:text-sm font-semibold text-ink hover:text-accent px-2 py-2 transition-colors shrink-0"
              aria-label="Close search"
            >
              Cancel
            </button>
          </div>
        </div>

        {/* Scrollable Suggestions & Results Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 [scrollbar-width:thin]">
          <div className="container max-w-5xl mx-auto">
            {/* Live Search Results */}
            {q.trim().length >= 2 ? (
              <div>
                {(results.products.length > 0 || results.categories.length > 0 || results.brands.length > 0) ? (
                  <div className="grid grid-cols-1 md:grid-cols-[1fr_220px_180px] gap-6 sm:gap-8 items-start">
                    {/* Products */}
                    <div className="min-w-0">
                      <h4 className="text-eyebrow font-semibold uppercase text-muted mb-3 flex items-center gap-1.5 pb-2 border-b border-line">
                        <Search size={12} /> Products
                      </h4>
                      {results.products.length > 0 ? (
                        <ul className="flex flex-col">
                          {results.products.map((p) => (
                            <li key={p.id || p.slug}>
                              <button
                                onClick={() => goToProduct(p)}
                                className="w-full flex items-center gap-3 py-2.5 border-b border-line text-left hover:bg-surface-2 -mx-2 px-2 rounded-xl transition-colors group"
                              >
                                <div className="relative w-11 h-11 shrink-0 bg-surface-2 rounded-lg overflow-hidden border border-line">
                                  <FallbackImage
                                    src={p.thumbnail || p.images?.[0]}
                                    alt={p.name}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                    iconSize={16}
                                  />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="text-sm font-medium text-ink group-hover:text-accent truncate transition-colors">
                                    {p.name}
                                  </div>
                                  {p.brand?.name && (
                                    <div className="text-xs text-muted truncate">{p.brand.name}</div>
                                  )}
                                </div>
                                <span className="text-sm font-bold text-ink shrink-0">₹{Number(p.price).toFixed(0)}</span>
                              </button>
                            </li>
                          ))}
                          <li>
                            <button
                              onClick={() => submit()}
                              className="mt-3 text-sm font-semibold text-accent hover:text-accent-hover py-1 flex items-center gap-1.5"
                            >
                              <span>See all results for &ldquo;{q.trim()}&rdquo;</span>
                              <ArrowRight size={14} />
                            </button>
                          </li>
                        </ul>
                      ) : (
                        <p className="text-sm text-muted py-2">No products found.</p>
                      )}
                    </div>

                    {/* Categories */}
                    <div className="shrink-0">
                      <h4 className="text-eyebrow font-semibold uppercase text-muted mb-3 flex items-center gap-1.5 pb-2 border-b border-line">
                        <Layers size={12} /> Categories
                      </h4>
                      {results.categories.length > 0 ? (
                        <ul className="flex flex-col gap-1">
                          {results.categories.map((c) => (
                            <li key={c.id || c.slug}>
                              <button
                                onClick={() => goToCategory(c)}
                                className="w-full flex items-center gap-2.5 py-2 px-2 rounded-lg text-left hover:bg-surface-2 group transition-colors"
                              >
                                {c.image ? (
                                  <img src={c.image} alt="" className="w-8 h-8 rounded-md object-cover shrink-0 border border-line" />
                                ) : (
                                  <span className="w-8 h-8 rounded-md bg-surface-2 grid place-items-center shrink-0">
                                    <Layers size={13} className="text-muted" />
                                  </span>
                                )}
                                <span className="text-sm font-medium text-ink truncate group-hover:text-accent transition-colors">{c.name}</span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-muted py-2">No categories found.</p>
                      )}
                    </div>

                    {/* Brands */}
                    <div className="shrink-0">
                      <h4 className="text-eyebrow font-semibold uppercase text-muted mb-3 flex items-center gap-1.5 pb-2 border-b border-line">
                        <Tag size={12} /> Brands
                      </h4>
                      {results.brands.length > 0 ? (
                        <ul className="flex flex-col gap-1">
                          {results.brands.map((b) => (
                            <li key={b.id || b.slug}>
                              <button
                                onClick={() => goToBrand(b)}
                                className="w-full flex items-center gap-2.5 py-2 px-2 rounded-lg text-left hover:bg-surface-2 group transition-colors"
                              >
                                {b.logo ? (
                                  <img src={b.logo} alt="" className="w-8 h-8 rounded-md object-contain shrink-0 border border-line bg-paper p-0.5" />
                                ) : (
                                  <span className="w-8 h-8 rounded-md bg-surface-2 grid place-items-center text-xs font-bold text-muted shrink-0">{b.name?.[0]}</span>
                                )}
                                <span className="text-sm font-medium text-ink truncate group-hover:text-accent transition-colors">{b.name}</span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-muted py-2">No brands found.</p>
                      )}
                    </div>
                  </div>
                ) : !loading ? (
                  <p className="text-sm text-muted py-8 text-center">No products, categories, or brands found for &ldquo;{q.trim()}&rdquo;.</p>
                ) : null}
              </div>
            ) : (
              <div>
                {/* Barcode Scanner Quick Hero Feature Card */}
                <button
                  type="button"
                  onClick={() => setScanOpen(true)}
                  className="w-full mb-6 p-3.5 sm:p-4 rounded-2xl bg-gradient-to-r from-[#FFF4EA] to-[#FAF5EE] border border-[#F5D8C3] hover:border-[#EE7E32] flex items-center justify-between gap-3 text-left transition-all shadow-[0_2px_8px_rgba(238,126,50,0.06)] active:scale-[0.99] group"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-accent text-white flex items-center justify-center shrink-0 shadow-[0_3px_10px_rgba(238,126,50,0.22)] group-hover:scale-105 transition-transform">
                      <ScanBarcode size={20} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-ink truncate">Scan Barcode</span>
                        <span className="text-[10px] font-bold uppercase tracking-wide bg-accent/15 text-accent px-2 py-0.5 rounded-full shrink-0">Camera</span>
                      </div>
                      <p className="text-xs text-muted truncate mt-0.5">Find items instantly with camera</p>
                    </div>
                  </div>
                  <div className="w-8 h-8 rounded-full bg-accent/10 group-hover:bg-accent group-hover:text-white text-accent flex items-center justify-center shrink-0 transition-all">
                    <ArrowRight size={15} />
                  </div>
                </button>

                {/* Recent and Trending Section */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Recent Searches */}
                  <div>
                    <div className="flex items-center justify-between mb-3.5 pb-2 border-b border-line">
                      <h4 className="text-eyebrow font-semibold uppercase text-muted flex items-center gap-1.5">
                        <Clock size={13} /> Recent Searches
                      </h4>
                      {recent.length > 0 && (
                        <button onClick={clearRecent} className="text-xs text-muted hover:text-ink transition-colors">
                          Clear all
                        </button>
                      )}
                    </div>
                    {recent.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {recent.map((term) => (
                          <button
                            key={term}
                            onClick={() => submit(term)}
                            className="text-xs font-medium px-3 py-1.5 rounded-full bg-surface-2 hover:bg-surface-3 text-ink border border-line transition-all flex items-center gap-1.5 active:scale-95"
                          >
                            <span>{term}</span>
                            <ArrowUpLeft size={12} className="text-muted" />
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-muted py-2">Your recent searches will appear here.</p>
                    )}
                  </div>

                  {/* Trending Searches */}
                  <div>
                    <div className="mb-3.5 pb-2 border-b border-line">
                      <h4 className="text-eyebrow font-semibold uppercase text-muted flex items-center gap-1.5">
                        <TrendingUp size={13} /> Popular Searches
                      </h4>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {TRENDING.map((term) => (
                        <button
                          key={term}
                          onClick={() => submit(term)}
                          className="text-xs font-medium px-3 py-1.5 rounded-full bg-surface-2 hover:bg-surface-3 text-ink border border-line hover:border-ink transition-all active:scale-95"
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {scanOpen && <BarcodeScanner onClose={() => setScanOpen(false)} onScan={handleScan} />}
    </>
  );
}

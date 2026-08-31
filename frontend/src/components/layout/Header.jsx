'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useState, useEffect, useRef } from 'react';

const AVATAR_STORAGE_KEY = 'profileAvatar';
import { useRouter, usePathname } from 'next/navigation';
import {
  Search, User, Heart, ShoppingBag, Menu, X, Clock, TrendingUp, ArrowUpLeft, Mic, ScanBarcode, ArrowRight, Tag, Layers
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

const PRIMARY_NAV = [
  { name: 'Shop', href: '/shop' },
  {
    name: 'Categories',
    megaMenu: true,
  },
  { name: 'Offers', href: '/offers' },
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
  const [q, setQ] = useState('');
  const [listening, setListening] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);
  const [avatar, setAvatar] = useState(null);
  const searchRef = useRef(null);
  
  // Dynamic Categories State
  const [topCategories, setTopCategories] = useState([]);
  const [allCategoriesForMobile, setAllCategoriesForMobile] = useState([]);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await apiClient.get('/categories');
        const categories = res.data || [];
        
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
      } catch (err) {
        console.error('Failed to load categories', err);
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
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => { if (searchOpen) setTimeout(() => searchRef.current?.focus(), 120); }, [searchOpen]);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && setSearchOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (menuOpen) {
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
  }, [menuOpen]);

  const onChange = (e) => { setQ(e.target.value); query(e.target.value); };

  const submit = (term) => {
    const value = (term ?? q).trim();
    if (!value) return;
    remember(value);
    setSearchOpen(false);
    setQ('');
    setSuggestions([]);
    router.push(`/shop?search=${encodeURIComponent(value)}`);
  };

  const goToProduct = (p) => {
    remember(p.name);
    setSearchOpen(false);
    setQ('');
    setSuggestions([]);
    router.push(`/product/${p.slug || p.id}`);
  };

  const goToCategory = (c) => {
    remember(c.name);
    setSearchOpen(false);
    setQ('');
    setSuggestions([]);
    router.push(`/category/${c.slug}`);
  };

  const goToBrand = (b) => {
    remember(b.name);
    setSearchOpen(false);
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

  return (
    <>
      {/* Announcement */}
      <div className="bg-ink text-paper text-xs">
        <div className="container flex items-center justify-between h-[32px] sm:h-[36px]">
          <span className="truncate mr-2" suppressHydrationWarning>
            <span className="hidden sm:inline" suppressHydrationWarning>Free delivery over ₹{freeDeliveryThreshold} · Same-day slots across the city</span>
            <span className="sm:hidden" suppressHydrationWarning>Free delivery over ₹{freeDeliveryThreshold}</span>
          </span>
          <div className="hidden sm:flex gap-6 shrink-0 header-announcement-links">
            <Link href="/orders" className="hover:text-paper transition-colors">Track order</Link>
            <Link href="/pages/faq" className="hover:text-paper transition-colors">Help</Link>
          </div>
        </div>
      </div>

      {/* Header */}
      <header className={`sticky top-0 z-40 bg-paper border-b border-line transition-shadow duration-300 ${scrolled ? 'shadow-subtle' : ''}`}>
        <div className="container">
          <div className="flex items-center header-row">
            {/* Logo — shrinks on narrow viewports */}
            <Link href="/" className="flex items-center gap-1.5 font-display text-lg sm:text-xl font-semibold tracking-tight flex-1 min-w-0">
              <img src="/images/logo.png" alt="GroceryHub" className="h-8 sm:h-9 object-contain" />
            </Link>

            {/* Desktop nav */}
            <nav className="hidden lg:flex gap-8 shrink-0">
              {PRIMARY_NAV.map((item) => {
                const isActive = item.megaMenu
                  ? pathname.startsWith('/category') || pathname === '/categories'
                  : (pathname.startsWith(item.href) && item.href !== '/') || pathname === item.href;

                return item.megaMenu ? (
                  <div key={item.name} className="mega-menu-trigger relative">
                    <span className={`text-sm font-medium relative py-1.5 flex items-center cursor-pointer after:absolute after:left-0 after:bottom-0 after:h-[1.5px] after:bg-ink after:transition-all ${isActive ? 'text-ink after:w-full' : 'text-ink-2 hover:text-ink after:w-0 hover:after:w-full'}`}>
                      {item.name}
                    </span>
                    <div className="mega-menu">
                      <div className="mega-menu-grid">
                        {topCategories.map((cat) => (
                          <Link key={cat.slug} href={cat.href} className="mega-card">
                            <FallbackImage src={cat.image} alt={cat.name} className="mega-card-img" fallbackText={cat.name} />
                            <div className="mega-card-overlay" />
                            <span className="mega-card-label">{cat.name}</span>
                          </Link>
                        ))}
                      </div>
                      <div className="mega-menu-footer">
                        <Link href="/categories">
                          View all categories <ArrowRight size={14} />
                        </Link>
                      </div>
                    </div>
                  </div>
                ) : (
                  <Link key={item.name} href={item.href}
                    className={`text-sm font-medium relative py-1.5 after:absolute after:left-0 after:bottom-0 after:h-[1.5px] after:bg-ink after:transition-all hover:after:w-full ${isActive ? 'text-ink after:w-full' : 'text-ink-2 hover:text-ink after:w-0'}`}>
                    {item.name}
                  </Link>
                )
              })}
            </nav>

            {/* Action icons — never shrink, never clip */}
            <div className="flex items-center shrink-0 gap-1.5">
              <button suppressHydrationWarning onClick={() => setSearchOpen(true)} aria-label="Search"
                className="w-9 h-9 sm:w-10 sm:h-10 grid place-items-center rounded-sm hover:bg-surface-2 transition-colors"
              >
                <Search size={18} strokeWidth={1.5} />
              </button>
              <Link href="/wishlist" aria-label="Saved items" className="hidden lg:grid relative w-9 h-9 sm:w-10 sm:h-10 place-items-center rounded-sm hover:bg-surface-2 transition-colors"
              >
                <Heart size={18} strokeWidth={1.5} />
                {wishlistItems?.length > 0 && (
                  <span className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-accent text-paper text-[10px] font-bold grid place-items-center">
                    {wishlistItems.length}
                  </span>
                )}
              </Link>
              <Link href="/cart" aria-label="Shopping bag" className="relative w-9 h-9 sm:w-10 sm:h-10 grid place-items-center rounded-sm hover:bg-surface-2 transition-colors"
              >
                <ShoppingBag size={18} strokeWidth={1.5} />
                {itemCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-accent text-paper text-[10px] font-bold grid place-items-center">
                    {itemCount}
                  </span>
                )}
              </Link>

              {isAuthenticated ? (
                <div className="relative hidden lg:block">
                  <button suppressHydrationWarning onClick={() => setUserMenuOpen((v) => !v)}
                    className="flex items-center gap-1.5 h-10 sm:h-11 px-1.5 sm:px-2 rounded-sm hover:bg-surface-2 transition-colors touch-target ">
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
                      <div className="fixed inset-0 z-40 " onClick={() => setUserMenuOpen(false)} />
                      <div className="absolute right-0 mt-2 w-52 bg-paper rounded-md shadow-overlay z-50 py-2 animate-scale-in">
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
                <Link href="/login" className="hidden lg:inline-flex btn btn-primary btn-sm ml-1 whitespace-nowrap">Sign in</Link>
              )}

              <button suppressHydrationWarning onClick={() => setMenuOpen((v) => !v)} aria-label="Menu"
                className="lg:hidden w-9 h-9 sm:w-10 sm:h-10 grid place-items-center rounded-sm hover:bg-surface-2 transition-colors"
              >
                {menuOpen ? <X size={18} strokeWidth={1.5} /> : <Menu size={18} strokeWidth={1.5} />}
              </button>
            </div>
          </div>
        </div>

        {menuOpen && (
          <nav className="lg:hidden absolute left-0 right-0 top-full max-h-[calc(100vh-60px)] overflow-y-auto border-t border-line bg-paper animate-fade-in shadow-overlay">
            <div className="container py-2">
              {PRIMARY_NAV.map((item) => {
                const isActive = item.megaMenu
                  ? pathname.startsWith('/category') || pathname === '/categories'
                  : (pathname.startsWith(item.href) && item.href !== '/') || pathname === item.href;

                return item.megaMenu ? (
                  <div key={item.name} className="py-3 border-b border-line last:border-0">
                    <div className={`text-sm font-medium mb-2 px-2 ${isActive ? 'text-ink font-semibold' : 'text-ink'}`}>{item.name}</div>
                    <div className="flex flex-col pl-2 ml-2">
                      {allCategoriesForMobile.slice(0, 6).map((cat) => {
                        const isSubActive = pathname === `/category/${cat.slug}`;
                        return (
                          <Link key={cat.slug} href={cat.href} onClick={() => setMenuOpen(false)}
                            className={`py-2.5 text-sm touch-target flex items-center gap-3 ${isSubActive ? 'text-ink font-semibold' : 'text-ink-2 hover:text-ink'}`}>
                            <FallbackImage src={cat.image} alt="" className="mobile-cat-thumb" fallbackText={cat.name.substring(0, 2)} loading="lazy" />
                            {cat.name}
                          </Link>
                        );
                      })}
                      <Link href="/categories" onClick={() => setMenuOpen(false)}
                        className="py-2.5 text-sm font-semibold text-accent hover:text-accent-hover touch-target flex items-center gap-2 mt-1">
                        View all categories <ArrowRight size={14} />
                      </Link>
                    </div>
                  </div>
                ) : (
                  <Link key={item.name} href={item.href} onClick={() => setMenuOpen(false)}
                    className={`block py-3.5 px-2 text-sm font-medium border-b border-line last:border-0 touch-target ${isActive ? 'text-ink bg-surface-2' : 'text-ink-2 hover:text-ink'}`}>
                    {item.name}
                  </Link>
                )
              })}

              <div className="mt-4 pt-4 border-t border-line">
                <Link href="/wishlist" onClick={() => setMenuOpen(false)} className="py-3.5 px-2 text-sm font-medium text-ink-2 hover:text-ink touch-target flex items-center justify-between">
                  Saved Items
                  {wishlistItems?.length > 0 && (
                    <span className="w-5 h-5 rounded-full bg-accent text-paper text-[10px] font-bold grid place-items-center">
                      {wishlistItems.length}
                    </span>
                  )}
                </Link>
                {isAuthenticated ? (
                  <>
                    <Link href="/profile" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 py-3.5 px-2 text-sm font-medium text-ink-2 hover:text-ink touch-target">
                      <span className="w-8 h-8 rounded-full overflow-hidden bg-ink text-paper grid place-items-center text-xs font-bold flex-shrink-0">
                        {avatar
                          ? <img src={avatar} alt="Profile" className="w-full h-full object-cover" />
                          : (user?.name?.[0]?.toUpperCase() || 'U')
                        }
                      </span>
                      My profile
                    </Link>
                    <Link href="/orders" onClick={() => setMenuOpen(false)} className="block py-3.5 px-2 text-sm font-medium text-ink-2 hover:text-ink touch-target">My orders</Link>
                    <button onClick={() => { logout(); setMenuOpen(false); }} className="w-full text-left py-3.5 px-2 text-sm font-medium text-accent hover:text-accent-hover touch-target">Sign out</button>
                  </>
                ) : (
                  <Link href="/login" onClick={() => setMenuOpen(false)} className="block py-3.5 px-2 text-sm font-medium text-ink-2 hover:text-ink touch-target">Sign in / Register</Link>
                )}
              </div>
            </div>
          </nav>
        )}
      </header>

      {/* Search overlay with typeahead */}
      <div className={`fixed inset-0 z-[60] transition-all duration-300 ${searchOpen ? 'visible bg-ink/45 pointer-events-auto' : 'invisible bg-transparent pointer-events-none'}`}
        onClick={(e) => e.target === e.currentTarget && setSearchOpen(false)}>
        <div className={`bg-paper py-8 pb-12 transition-all duration-300 ${searchOpen ? 'translate-y-0 opacity-100' : '-translate-y-4 opacity-0'}`}>
          <div className="container">
            <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="flex items-center gap-4 border-b-2 border-ink pb-4">
              <button type="submit" className="text-muted shrink-0 hover:text-ink transition-colors" aria-label="Search">
                <Search size={26} strokeWidth={1.5} />
              </button>
              <input ref={searchRef} value={q} onChange={onChange}
                placeholder="Search groceries, brands, essentials"
                className="flex-1 bg-transparent border-none outline-none font-display text-2xl sm:text-[1.75rem] tracking-tight placeholder:text-line-strong"
                autoComplete="off" />
              {loading && <span className="w-5 h-5 border-2 border-line border-t-accent rounded-full animate-spin" />}
              <button type="button" onClick={startVoiceSearch} className={`p-2 rounded-full transition-colors ${listening ? 'bg-accent/10 text-accent animate-pulse' : 'text-muted hover:text-ink hover:bg-surface-2'}`} aria-label="Voice Search">
                <Mic size={22} />
              </button>
              <button type="button" onClick={() => setScanOpen(true)} className="p-2 rounded-full text-muted hover:text-ink hover:bg-surface-2 transition-colors" aria-label="Barcode Search">
                <ScanBarcode size={22} />
              </button>
              <button type="button" onClick={() => setSearchOpen(false)} className="text-sm font-semibold text-muted hover:text-ink ml-2">Close (Esc)</button>
            </form>

            {/* Live suggestions — products, categories, brands */}
            {q.trim().length >= 2 ? (
              <div className="mt-6">
                {(results.products.length > 0 || results.categories.length > 0 || results.brands.length > 0) ? (
                  <div className="grid sm:grid-cols-[1fr_180px_160px] gap-8 items-start">

                    {/* Products */}
                    <div className="min-w-0">
                      <h4 className="text-eyebrow font-semibold uppercase text-muted mb-3 flex items-center gap-1.5 pb-2 border-b border-line">
                        <Search size={12} /> Products
                      </h4>
                      {results.products.length > 0 ? (
                        <ul className="flex flex-col">
                          {results.products.map((p) => (
                            <li key={p.id || p.slug}>
                              <button onClick={() => goToProduct(p)}
                                className="w-full flex items-center gap-3 py-2.5 border-b border-line text-left hover:bg-surface-2 -mx-2 px-2 rounded-sm transition-colors">
                                <div className="relative w-10 h-10 shrink-0 bg-surface-2 rounded-sm overflow-hidden">
                                  {p.thumbnail || p.images?.[0]
                                    ? <Image src={p.thumbnail || p.images[0]} alt="" fill className="object-cover" sizes="40px" />
                                    : null}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="text-sm font-medium truncate">{p.name}</div>
                                  {p.brand?.name && <div className="text-meta text-muted truncate">{p.brand.name}</div>}
                                </div>
                                <span className="text-sm font-semibold tnum shrink-0">₹{Number(p.price).toFixed(0)}</span>
                              </button>
                            </li>
                          ))}
                          <li>
                            <button onClick={() => submit()} className="mt-2 text-sm font-semibold text-accent hover:underline py-1">
                              See all results for &ldquo;{q.trim()}&rdquo; →
                            </button>
                          </li>
                        </ul>
                      ) : <p className="text-sm text-muted py-2">No products found.</p>}
                    </div>

                    {/* Categories */}
                    <div className="shrink-0">
                      <h4 className="text-eyebrow font-semibold uppercase text-muted mb-3 flex items-center gap-1.5 pb-2 border-b border-line">
                        <Layers size={12} /> Categories
                      </h4>
                      {results.categories.length > 0 ? (
                        <ul className="flex flex-col gap-0.5">
                          {results.categories.map((c) => (
                            <li key={c.id || c.slug}>
                              <button onClick={() => goToCategory(c)}
                                className="w-full flex items-center gap-2.5 py-2 text-left group transition-colors">
                                {c.image
                                  ? <img src={c.image} alt="" className="w-8 h-8 rounded-sm object-cover shrink-0 border border-line" />
                                  : <span className="w-8 h-8 rounded-sm bg-surface-2 grid place-items-center shrink-0"><Layers size={13} className="text-muted" /></span>}
                                <span className="text-sm font-medium truncate group-hover:text-accent transition-colors">{c.name}</span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : <p className="text-sm text-muted py-2">No categories found.</p>}
                    </div>

                    {/* Brands */}
                    <div className="shrink-0">
                      <h4 className="text-eyebrow font-semibold uppercase text-muted mb-3 flex items-center gap-1.5 pb-2 border-b border-line">
                        <Tag size={12} /> Brands
                      </h4>
                      {results.brands.length > 0 ? (
                        <ul className="flex flex-col gap-0.5">
                          {results.brands.map((b) => (
                            <li key={b.id || b.slug}>
                              <button onClick={() => goToBrand(b)}
                                className="w-full flex items-center gap-2.5 py-2 text-left group transition-colors">
                                {b.logo
                                  ? <img src={b.logo} alt="" className="w-8 h-8 rounded-sm object-contain shrink-0 border border-line bg-paper p-0.5" />
                                  : <span className="w-8 h-8 rounded-sm bg-surface-2 grid place-items-center text-xs font-bold text-muted shrink-0">{b.name?.[0]}</span>}
                                <span className="text-sm font-medium truncate group-hover:text-accent transition-colors">{b.name}</span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : <p className="text-sm text-muted py-2">No brands found.</p>}
                    </div>

                  </div>
                ) : !loading ? (
                  <p className="text-sm text-muted py-6">No products, categories, or brands found for &ldquo;{q.trim()}&rdquo;.</p>
                ) : null}
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-12 mt-8">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-eyebrow font-semibold uppercase text-muted flex items-center gap-1.5"><Clock size={13} /> Recent</h4>
                    {recent.length > 0 && <button onClick={clearRecent} className="text-meta text-muted hover:text-ink">Clear</button>}
                  </div>
                  {recent.length > 0 ? (
                    <ul>
                      {recent.map((term) => (
                        <li key={term}>
                          <button onClick={() => submit(term)} className="w-full flex items-center justify-between py-2.5 border-b border-line text-sm text-ink-2 hover:text-ink">
                            <span>{term}</span><ArrowUpLeft size={15} className="text-muted" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : <p className="text-meta text-muted">Your recent searches will appear here.</p>}
                </div>
                <div>
                  <h4 className="text-eyebrow font-semibold uppercase text-muted mb-4 flex items-center gap-1.5"><TrendingUp size={13} /> Trending</h4>
                  <div className="flex flex-wrap gap-2">
                    {TRENDING.map((term) => (
                      <button key={term} onClick={() => submit(term)}
                        className="px-3.5 py-2 border border-line rounded-sm text-sm text-ink-2 hover:border-ink hover:text-ink transition-colors">
                        {term}
                      </button>
                    ))}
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

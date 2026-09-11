import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, Search, Bell, LogOut, Clock, ArrowUpLeft, Package, ShoppingBag, Users, X } from 'lucide-react';
import { useAdminSearch } from '../../hooks/useAdminSearch';
import { useAuth } from '../../context/AuthContext';
import { usePermissions } from '../../hooks/usePermissions';
import FallbackImage from '../ui/FallbackImage';

export default function Header({ collapsed, onToggleSidebar }) {
  const { user, logout } = useAuth();
  const { roleName } = usePermissions();
  const navigate = useNavigate();
  const [searchOpen, setSearchOpen] = useState(false);
  const [q, setQ] = useState('');
  const searchRef = useRef(null);
  
  const { recent, remember, clearRecent, results, loading, query, setResults } = useAdminSearch();

  useEffect(() => { if (searchOpen) setTimeout(() => searchRef.current?.focus(), 120); }, [searchOpen]);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && setSearchOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const onChange = (e) => { 
    setQ(e.target.value); 
    query(e.target.value); 
  };

  const submit = (term) => {
    const value = (term ?? q).trim();
    if (!value) return;
    remember(value);
    setSearchOpen(false);
    setQ('');
    setResults({ orders: [], products: [], customers: [] });
    const path = window.location.pathname;
    if (path.startsWith('/products')) {
      navigate(`/products?search=${encodeURIComponent(value)}`);
    } else if (path.startsWith('/customers')) {
      navigate(`/customers?search=${encodeURIComponent(value)}`);
    } else {
      navigate(`/orders?search=${encodeURIComponent(value)}`);
    }
  };

  const goToRoute = (path, name) => {
    if (name) remember(name);
    setSearchOpen(false);
    setQ('');
    setResults({ orders: [], products: [], customers: [] });
    navigate(path);
  };

  const hasResults = results.orders.length > 0 || results.products.length > 0 || results.customers.length > 0;

  return (
    <>
      <header
        className="sticky top-0 z-30 h-14 sm:h-[68px] flex items-center gap-2 sm:gap-4 px-3 sm:px-6"
        style={{ background: 'var(--paper)', borderBottom: '1px solid var(--line)' }}
      >
        <button
          onClick={onToggleSidebar}
          className="lg:hidden w-9 h-9 grid place-items-center rounded-lg transition-colors"
          style={{ color: 'var(--ink)' }}
          aria-label="Toggle sidebar"
        >
          <Menu size={20} />
        </button>

        {/* Search Trigger */}
        <div className="relative flex-1 max-w-md">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted)' }} />
          <button
            onClick={() => setSearchOpen(true)}
            className="w-full h-9 sm:h-10 pl-9 pr-3 rounded-lg text-sm text-left flex items-center justify-between transition-colors"
            style={{
              background: 'var(--surface-2)',
              border: '1px solid var(--line)',
              color: 'var(--muted)',
            }}
          >
            <span className="hidden sm:inline">Search orders, products, customers</span>
            <span className="sm:hidden">Search…</span>
            <span
              className="hidden sm:inline-block px-1.5 py-0.5 rounded text-xs font-mono"
              style={{ border: '1px solid var(--line)', background: 'var(--paper)' }}
            >
              /
            </span>
          </button>
        </div>

        <div className="flex items-center gap-1 ml-auto">
          <button
            className="relative w-10 h-10 grid place-items-center rounded-lg transition-colors hover:bg-[var(--surface-2)]"
            style={{ color: 'var(--ink-2)' }}
            aria-label="Notifications"
          >
            <Bell size={19} />
            <span
              className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full"
              style={{ background: 'var(--accent)' }}
            />
          </button>

          <div className="w-px h-6 mx-1.5" style={{ background: 'var(--line)' }} />

          <div className="flex items-center gap-2.5 pl-1">
            <span
              className="w-8 h-8 rounded-lg grid place-items-center text-xs font-bold"
              style={{ background: 'var(--ink)', color: 'var(--paper)' }}
            >
              {user?.name?.[0]?.toUpperCase() || 'A'}
            </span>
            <div className="hidden sm:block leading-tight">
              <div className="text-sm font-semibold" style={{ color: 'var(--ink)' }}>
                {user?.name || 'Admin'}
              </div>
              <div className="text-[12px] font-medium" style={{ color: '#C46B2C' }}>
                {roleName}
              </div>
            </div>
            <button
              onClick={logout}
              className="w-9 h-9 grid place-items-center rounded-lg transition-colors hover:bg-[var(--surface-2)] ml-1"
              style={{ color: 'var(--ink-2)' }}
              aria-label="Sign out"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </header>

      {/* Fullscreen Search Overlay */}
      <div
        className={`fixed inset-0 z-[60] transition-all duration-300 ${searchOpen ? 'visible' : 'invisible'}`}
        style={{ background: searchOpen ? 'rgba(36,27,22,0.45)' : 'transparent' }}
        onClick={(e) => e.target === e.currentTarget && setSearchOpen(false)}
      >
        <div
          className={`py-8 pb-12 transition-all duration-300 shadow-2xl ${searchOpen ? 'translate-y-0 opacity-100' : '-translate-y-4 opacity-0'}`}
          style={{ background: 'var(--paper)' }}
        >
          <div className="max-w-4xl mx-auto px-4">
            <form
              onSubmit={(e) => { e.preventDefault(); submit(); }}
              className="flex items-center gap-4 pb-4"
              style={{ borderBottom: '2px solid var(--ink)' }}
            >
              <Search size={26} className="shrink-0" style={{ color: 'var(--muted)' }} />
              <input ref={searchRef} value={q} onChange={onChange}
                placeholder="Search by order ID, product name, or customer..."
                className="flex-1 bg-transparent border-none outline-none font-display text-2xl sm:text-[1.75rem] tracking-tight"
                style={{ color: 'var(--ink)' }}
                autoComplete="off" />
              {loading && <span className="spinner w-5 h-5 shrink-0" />}
              <button type="button" onClick={() => setSearchOpen(false)}
                className="text-sm font-semibold ml-2 flex items-center gap-1 shrink-0 transition-colors"
                style={{ color: 'var(--muted)' }}
              >
                <X size={18} /> <span className="hidden sm:inline">Close (Esc)</span>
              </button>
            </form>

            {/* Live suggestions */}
            {q.trim().length >= 2 ? (
              <div className="mt-6">
                {hasResults ? (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {results.orders.length > 0 && (
                      <div>
                        <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] mb-3 flex items-center gap-2"
                          style={{ color: 'var(--muted)' }}>
                          <Package size={14}/> Orders
                        </h3>
                        <ul className="flex flex-col gap-1">
                          {results.orders.map((o) => (
                            <li key={o.id || o._id}>
                              <button onClick={() => goToRoute(`/orders/${o.id || o._id}`, o.orderId)}
                                className="w-full flex items-center justify-between p-2 rounded-lg transition-colors text-left"
                                style={{ border: '1px solid transparent' }}
                                onMouseEnter={e => { e.currentTarget.style.background = 'var(--surface-2)'; e.currentTarget.style.borderColor = 'var(--line)'; }}
                                onMouseLeave={e => { e.currentTarget.style.background = ''; e.currentTarget.style.borderColor = 'transparent'; }}
                              >
                                <div>
                                  <div className="text-sm font-medium" style={{ color: 'var(--ink)' }}>#{o.orderId}</div>
                                  <div className="text-xs" style={{ color: 'var(--muted)' }}>{o.user?.name || 'Guest'}</div>
                                </div>
                                <div className="text-right">
                                  <span className="text-xs font-semibold block" style={{ color: 'var(--ink-2)' }}>₹{o.total}</span>
                                  <span className="text-[10px] capitalize" style={{ color: 'var(--muted)' }}>{o.status}</span>
                                </div>
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {results.products.length > 0 && (
                      <div>
                        <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] mb-3 flex items-center gap-2"
                          style={{ color: 'var(--muted)' }}>
                          <ShoppingBag size={14}/> Products
                        </h3>
                        <ul className="flex flex-col gap-1">
                          {results.products.map((p) => (
                            <li key={p.id || p._id}>
                              <button onClick={() => goToRoute(`/products?search=${encodeURIComponent(p.name)}`, p.name)}
                                className="w-full flex items-center gap-3 p-2 rounded-lg transition-colors text-left"
                                style={{ border: '1px solid transparent' }}
                                onMouseEnter={e => { e.currentTarget.style.background = 'var(--surface-2)'; e.currentTarget.style.borderColor = 'var(--line)'; }}
                                onMouseLeave={e => { e.currentTarget.style.background = ''; e.currentTarget.style.borderColor = 'transparent'; }}
                              >
                                <FallbackImage
                                  src={p.thumbnail}
                                  alt={p.name}
                                  className="w-8 h-8 rounded-md object-cover shrink-0"
                                  style={{ border: '1px solid var(--line)' }}
                                />
                                <div className="min-w-0">
                                  <div className="text-sm font-medium truncate" style={{ color: 'var(--ink)' }}>{p.name}</div>
                                  <div className="text-xs" style={{ color: 'var(--muted)' }}>Stock: {p.stock}</div>
                                </div>
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {results.customers.length > 0 && (
                      <div>
                        <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] mb-3 flex items-center gap-2"
                          style={{ color: 'var(--muted)' }}>
                          <Users size={14}/> Customers
                        </h3>
                        <ul className="flex flex-col gap-1">
                          {results.customers.map((c) => (
                            <li key={c.id || c._id}>
                              <button onClick={() => goToRoute(`/customers?search=${encodeURIComponent(c.email)}`, c.name)}
                                className="w-full flex items-center gap-3 p-2 rounded-lg transition-colors text-left"
                                style={{ border: '1px solid transparent' }}
                                onMouseEnter={e => { e.currentTarget.style.background = 'var(--surface-2)'; e.currentTarget.style.borderColor = 'var(--line)'; }}
                                onMouseLeave={e => { e.currentTarget.style.background = ''; e.currentTarget.style.borderColor = 'transparent'; }}
                              >
                                <div className="w-8 h-8 rounded-lg grid place-items-center text-xs font-bold shrink-0"
                                  style={{ background: 'var(--ink)', color: 'var(--paper)' }}
                                >{c.name?.[0]?.toUpperCase()}</div>
                                <div className="min-w-0">
                                  <div className="text-sm font-medium truncate" style={{ color: 'var(--ink)' }}>{c.name}</div>
                                  <div className="text-xs truncate" style={{ color: 'var(--muted)' }}>{c.email}</div>
                                </div>
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ) : !loading ? (
                  <p className="text-sm py-6" style={{ color: 'var(--muted)' }}>No matching orders, products, or customers found.</p>
                ) : null}
              </div>
            ) : (
              <div className="mt-8">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-[11px] font-semibold uppercase tracking-[0.12em] flex items-center gap-1.5"
                    style={{ color: 'var(--muted)' }}>
                    <Clock size={13} /> Recent Searches
                  </h4>
                  {recent.length > 0 && <button onClick={clearRecent} className="text-xs font-medium" style={{ color: 'var(--muted)' }}>Clear all</button>}
                </div>
                {recent.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {recent.map((term) => (
                      <button key={term} onClick={() => { setQ(term); query(term); searchRef.current?.focus(); }} 
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm transition-colors"
                        style={{ border: '1px solid var(--line)', background: 'var(--surface-2)', color: 'var(--ink-2)' }}
                      >
                        <span>{term}</span><ArrowUpLeft size={14} style={{ color: 'var(--muted)' }} />
                      </button>
                    ))}
                  </div>
                ) : <p className="text-sm" style={{ color: 'var(--muted)' }}>Your recent admin searches will appear here.</p>}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
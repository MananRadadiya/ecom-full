'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { User, MapPin, Package, Heart, CreditCard, Bell, LogOut, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

const AVATAR_STORAGE_KEY = 'profileAvatar';

const PROFILE_LINKS = [
  { href: '/profile', label: 'Personal Information', icon: User },
  { href: '/orders', label: 'Order History', icon: Package },
  { href: '/wishlist', label: 'Wishlist', icon: Heart },
  { href: '/addresses', label: 'Address Book', icon: MapPin },
  { href: '/payments', label: 'Saved Payments', icon: CreditCard },
];

export default function ProfileLayout({ children }) {
  const pathname = usePathname();
  const { user, isAuthenticated, logout, loading } = useAuth();
  const router = useRouter();
  const [avatar, setAvatar] = useState(null);

  // Load avatar from localStorage and listen for changes
  useEffect(() => {
    const load = () => setAvatar(localStorage.getItem(AVATAR_STORAGE_KEY));
    load();
    // Update sidebar instantly when avatar is changed on the profile page
    window.addEventListener('storage', load);
    return () => window.removeEventListener('storage', load);
  }, []);

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.push('/login');
    }
  }, [loading, isAuthenticated, router]);

  if (loading || !isAuthenticated) {
    return <div className="container py-20 grid place-items-center"><span className="spinner w-8 h-8" /></div>;
  }

  return (
    <div className="container py-8 lg:py-12">
      <div className="grid lg:grid-cols-[280px_1fr] gap-8 items-start">

        {/* Profile Sidebar */}
        <aside className="sticky top-[calc(var(--header-h)+24px)] hidden lg:block">
          <div className="bg-paper border border-line rounded-md overflow-hidden">
            <div className="p-6 bg-surface-2 border-b border-line flex items-center gap-4">
              <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-line bg-ink text-paper flex items-center justify-center text-xl font-bold flex-shrink-0">
                {avatar ? (
                  <img src={avatar} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <span>{user?.name?.[0]?.toUpperCase() || 'U'}</span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold truncate">{user?.name || 'User'}</div>
                <div className="text-sm text-muted truncate mb-1.5">{user?.email || 'user@example.com'}</div>
                {user?.status === 'active' ? (
                  <div className="flex items-center gap-1 text-xs font-medium text-emerald-600 bg-emerald-50 w-fit px-2 py-0.5 rounded-full border border-emerald-200">
                    <CheckCircle2 size={12} /> Account verified
                  </div>
                ) : (
                  <div className="flex items-center gap-1 text-xs font-medium text-amber-600 bg-amber-50 w-fit px-2 py-0.5 rounded-full border border-amber-200">
                    <AlertTriangle size={12} /> Pending verification
                  </div>
                )}
              </div>
            </div>

            <nav className="flex flex-col py-2">
              {PROFILE_LINKS.map(link => {
                const isActive = pathname === link.href;
                const Icon = link.icon;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`flex items-center gap-3 px-6 py-3 text-sm font-medium transition-colors ${isActive ? 'text-ink bg-surface-2 border-r-2 border-ink' : 'text-ink-2 hover:bg-surface-2 hover:text-ink'}`}
                  >
                    <Icon size={18} className={isActive ? 'text-ink' : 'text-muted'} />
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            <div className="p-4 border-t border-line">
              <button
                onClick={logout}
                className="flex items-center gap-3 px-2 py-2 text-sm font-medium text-accent hover:text-accent-hover w-full text-left"
              >
                <LogOut size={18} />
                Sign Out
              </button>
            </div>
          </div>
        </aside>

        {/* Mobile Navigation Dropdown (Optional for small screens, using simple horizontal scroll for now) */}
        <nav className="lg:hidden flex gap-2 overflow-x-auto pb-4 scrollbar-hide border-b border-line mb-6">
          {PROFILE_LINKS.map(link => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-medium transition-colors ${isActive ? 'bg-ink text-paper' : 'bg-surface-2 text-ink-2 border border-line'}`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Page Content */}
        <main className="min-h-[500px]">
          {children}
        </main>

      </div>
    </div>
  );
}

'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const staticGroups = {
  'Customer Service': [
    { label: 'My Account', href: '/profile' },
    { label: 'My Orders', href: '/orders' },
    { label: 'Track Order', href: '/orders' },
    { label: 'Wishlist', href: '/wishlist' },
  ],
};

const categories = ['Fruits & Vegetables', 'Dairy & Eggs', 'Bakery', 'Snacks & Beverages', 'Meat & Seafood', 'Frozen Foods'];

const INFO_LINKS = [
  { label: 'About Us', href: '/pages/about-us' },
  { label: 'Privacy Policy', href: '/pages/privacy-policy' },
  { label: 'Terms & Conditions', href: '/pages/terms' },
  { label: 'Refund Policy', href: '/pages/refund-policy' },
];

const PAYMENTS = ['Visa', 'Mastercard', 'UPI', 'Net Banking', 'COD'];

export default function Footer() {
  const pathname = usePathname();

  // Hide footer on login page
  if (pathname === '/login' || pathname.startsWith('/login')) {
    return null;
  }

  return (
    <footer className="bg-ink text-[oklch(0.68_0.008_55)]">
      <div className="container py-12 sm:py-16 lg:py-20">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-[1.6fr_1fr_1fr_1.3fr] gap-x-6 gap-y-9 sm:gap-x-8 sm:gap-y-10 lg:gap-x-12">
          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-1.5 mb-3.5">
              <span className="font-display text-xl font-bold tracking-tight text-paper">GroceryHub</span>
              <span className="w-1.5 h-1.5 rounded-full bg-accent" />
            </div>
            <p className="text-[13.5px] sm:text-sm max-w-[36ch] md:max-w-[28ch] leading-relaxed text-[oklch(0.65_0.008_55)] mb-4">
              Your trusted online grocery store. Fresh products, unbeatable prices, and lightning-fast delivery.
            </p>
            <div className="flex flex-col gap-1.5 text-xs text-[oklch(0.60_0.008_55)]">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#3d7a4e] shrink-0" />
                <span>Delivery 7 days a week</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-accent shrink-0" />
                <span>Support: support@groceryhub.com</span>
              </div>
            </div>
          </div>

          {/* Information */}
          <div className="col-span-1">
            <h4 className="text-[11px] sm:text-[11.5px] font-bold uppercase tracking-[0.08em] mb-3.5 sm:mb-4 text-[oklch(0.88_0.006_55)]">
              Information
            </h4>
            <ul className="space-y-2 sm:space-y-2.5">
              {INFO_LINKS.map(({ label, href }) => (
                <li key={label}>
                  <Link href={href} className="text-[13px] sm:text-sm transition-colors duration-200 hover:text-paper text-[oklch(0.65_0.008_55)]">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Customer Service */}
          <div className="col-span-1">
            <h4 className="text-[11px] sm:text-[11.5px] font-bold uppercase tracking-[0.08em] mb-3.5 sm:mb-4 text-[oklch(0.88_0.006_55)]">
              Customer Service
            </h4>
            <ul className="space-y-2 sm:space-y-2.5">
              {staticGroups["Customer Service"].map(({ label, href }) => (
                <li key={label}>
                  <Link href={href} className="text-[13px] sm:text-sm transition-colors duration-200 hover:text-paper text-[oklch(0.65_0.008_55)]">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Popular Categories */}
          <div className="col-span-2 md:col-span-1">
            <h4 className="text-[11px] sm:text-[11.5px] font-bold uppercase tracking-[0.08em] mb-3.5 sm:mb-4 text-[oklch(0.88_0.006_55)]">
              Popular Categories
            </h4>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2 sm:gap-y-2.5 md:grid-cols-1 md:gap-y-0 md:space-y-2.5">
              {categories.map((cat) => (
                <li key={cat}>
                  <Link href="/shop" className="text-[13px] sm:text-sm transition-colors duration-200 hover:text-paper text-[oklch(0.65_0.008_55)] truncate block">
                    {cat}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-[oklch(0.32_0.01_55)]">
        <div className="container py-4 sm:py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[oklch(0.55_0.008_55)] text-center sm:text-left">
          <p>© {new Date().getFullYear()} GroceryHub. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5">
            {PAYMENTS.map((p) => (
              <span
                key={p}
                className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-[oklch(0.26_0.015_50)] border border-[oklch(0.34_0.01_55)] text-[oklch(0.65_0.008_55)]"
              >
                {p}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}

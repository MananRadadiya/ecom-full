import Link from 'next/link';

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
  return (
    <footer className="footer">
      <div className="container py-14 sm:py-20">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:gap-x-8 lg:grid-cols-5 lg:gap-x-12">
          {/* Brand */}
          <div className="col-span-2">
            <div className="flex items-center gap-1.5 mb-4">
              <span className="font-display text-xl tracking-tight text-paper">GroceryHub</span>
              <span className="w-1.5 h-1.5 rounded-full bg-accent" />
            </div>
            <p className="text-sm max-w-[28ch] leading-relaxed footer-muted">
              Your trusted online grocery store. Fresh products, unbeatable prices, and lightning-fast delivery.
            </p>
          </div>

          {/* Information */}
          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-wider mb-4 footer-heading">Information</h4>
            <ul className="space-y-2.5">
              {INFO_LINKS.map(({ label, href }) => (
                <li key={label}>
                  <Link href={href} className="text-sm transition-colors hover:text-paper footer-muted">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Customer Service */}
          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-wider mb-4 footer-heading">Customer Service</h4>
            <ul className="space-y-2.5">
              {staticGroups["Customer Service"].map(({ label, href }) => (
                <li key={label}>
                  <Link href={href} className="text-sm transition-colors hover:text-paper footer-muted">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Popular Categories */}
          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-wider mb-4 footer-heading">Popular Categories</h4>
            <ul className="space-y-2.5">
              {categories.map((cat) => (
                <li key={cat}>
                  <Link href="/shop" className="text-sm transition-colors hover:text-paper footer-muted">
                    {cat}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="footer-bar">
        <div className="container py-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs footer-bar-text">
          <p>© {new Date().getFullYear()} GroceryHub. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-5">
            {PAYMENTS.map((p) => (
              <span key={p} className="text-[11px] uppercase tracking-wider">{p}</span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}

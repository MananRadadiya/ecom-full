import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Package, ShoppingBag, FolderTree, Tag, Users,
  ClipboardList, Ticket, Target, Image, Star, TrendingUp,
  FileText, Settings, Shield, ChevronLeft, ChevronRight, History, Truck, Activity,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { usePermissions } from '../../hooks/usePermissions';

/* ── Navigation structure with permission modules ── */
const NAV_GROUPS = [
  {
    section: 'Overview',
    items: [
      { label: 'Dashboard', path: '/', icon: LayoutDashboard, module: 'dashboard' },
    ],
  },
  {
    section: 'Commerce',
    items: [
      { label: 'Orders', path: '/orders', icon: Package, module: 'orders' },
      { label: 'Products', path: '/products', icon: ShoppingBag, module: 'products' },
      { label: 'Categories', path: '/categories', icon: FolderTree, module: 'categories' },
      { label: 'Brands', path: '/brands', icon: Tag, module: 'brands' },
      { label: 'Inventory', path: '/inventory', icon: ClipboardList, module: 'inventory' },
    ],
  },
  {
    section: 'Customers & Growth',
    items: [
      { label: 'Customers', path: '/customers', icon: Users, module: 'customers' },
      { label: 'Coupons', path: '/coupons', icon: Ticket, module: 'coupons' },
      { label: 'Offers', path: '/offers', icon: Target, module: 'offers' },
      { label: 'Reviews', path: '/reviews', icon: Star, module: 'reviews' },
    ],
  },
  {
    section: 'Content',
    items: [
      { label: 'Banners', path: '/banners', icon: Image, module: 'banners' },
      { label: 'CMS Pages', path: '/cms', icon: FileText, module: 'cms' },
    ],
  },
  {
    section: 'Logistics',
    items: [
      { label: 'Delivery Partners', path: '/delivery-partners', icon: Truck, module: 'logistics' },
      { label: 'Delivery Status', path: '/delivery-status', icon: Activity, module: 'logistics' },
    ],
  },
  {
    section: 'Insights',
    items: [
      { label: 'Reports', path: '/reports/sales', icon: TrendingUp, module: 'reports' },
    ],
  },
  {
    section: 'System',
    items: [
      { label: 'Settings', path: '/settings', icon: Settings, module: 'settings' },
      { label: 'Roles', path: '/roles', icon: Shield, module: 'roles' },
      { label: 'Audit Log', path: '/audit', icon: History, module: 'audit' },
    ],
  },
];

/* ── NavItem ── */
function NavItem({ item, collapsed, onNavClick }) {
  const { label, path, icon: Icon } = item;

  return (
    <NavLink
      to={path}
      end={path === '/'}
      aria-label={label}
      onClick={onNavClick}
      className={({ isActive }) =>
        [
          'group/item relative flex items-center rounded-lg',
          'text-[13px] font-medium leading-normal',
          'outline-none focus-visible:ring-2 focus-visible:ring-[#C46B2C]/40',
          'transition-all duration-200 ease-out',
          collapsed ? 'justify-center h-10 w-10 mx-auto' : 'gap-2.5 h-10 px-3',
          isActive
            ? [
              'bg-[#FAF7F2] text-[#241B16]',
              'shadow-nav-active',
            ].join(' ')
            : [
              'text-white',
              'hover:bg-white/[0.08]',
            ].join(' '),
        ].join(' ')
      }
    >
      {({ isActive }) => (
        <>
          {isActive && !collapsed && (
            <span
              className="absolute -left-3 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full"
              style={{ background: '#C46B2C' }}
            />
          )}

          <span
            className={[
              'grid shrink-0 place-items-center transition-colors duration-200',
              collapsed ? 'h-10 w-10' : 'h-5 w-5',
              isActive ? 'text-[#241B16]' : 'text-white',
            ].join(' ')}
          >
            <Icon size={collapsed ? 18 : 16} strokeWidth={isActive ? 2 : 1.6} />
          </span>

          {!collapsed && (
            <span className="truncate tracking-[-0.01em]">{label}</span>
          )}

          {collapsed && (
            <span
              role="tooltip"
              className="pointer-events-none absolute left-full z-50 ml-3.5 -translate-x-1
                         whitespace-nowrap rounded-lg px-2.5 py-1.5
                         text-[12px] font-medium
                         opacity-0 transition-all duration-150 ease-out
                         group-hover/item:translate-x-0 group-hover/item:opacity-100"
              style={{
                background: '#332923',
                color: '#E8DED2',
                border: '1px solid rgba(255,253,252,0.08)',
                boxShadow: '0 4px 16px -4px rgba(0,0,0,0.3)',
              }}
            >
              {label}
            </span>
          )}
        </>
      )}
    </NavLink>
  );
}

/* ── Sidebar ── */
export default function Sidebar({ collapsed, onToggle, isMobile, mobileOpen, onMobileClose }) {
  const { user } = useAuth();
  const { can, isSuperAdmin, roleName } = usePermissions();

  const isCollapsed = isMobile ? false : collapsed;

  // Dynamically filter navigation groups strictly based on active role permissions
  const filteredGroups = NAV_GROUPS.map((group) => {
    const visibleItems = group.items.filter((it) => {
      if (isSuperAdmin) return true;
      return can(it.module, 'read') || can(it.module, 'update') || can(it.module, 'create');
    });
    return { ...group, items: visibleItems };
  }).filter((group) => group.items.length > 0);

  const sidebarContent = (
    <>
      {/* ─── Brand header ─── */}
      <div
        className={[
          'flex shrink-0 items-center',
          isCollapsed ? 'justify-center h-[72px]' : 'h-[72px] px-5',
        ].join(' ')}
      >
        {isCollapsed ? (
          <button
            onClick={onToggle}
            aria-label="Expand sidebar"
            className="group/logo relative grid h-10 w-10 place-items-center rounded-xl overflow-hidden
                       transition-transform duration-200 hover:scale-105"
          >
            <img src="/favicon-copy.png" alt="Logo" className="w-full h-full object-contain transition-opacity duration-150 group-hover/logo:opacity-0" />
            <ChevronRight
              size={17}
              className="absolute opacity-0 transition-opacity duration-150
                         group-hover/logo:opacity-100 text-white"
            />
          </button>
        ) : (
          <>
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl overflow-hidden">
              <img src="/favicon-copy.png" alt="Logo" className="w-full h-full object-contain" />
            </div>
            <div className="ml-3 min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span
                  className="font-display text-[15px] font-bold leading-none"
                  style={{ color: '#FAF7F2' }}
                >
                  GroceryHub
                </span>
                <span
                  className="h-[5px] w-[5px] rounded-full shrink-0"
                  style={{ background: '#C46B2C' }}
                />
              </div>
              <div
                className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.14em]"
                style={{ color: 'rgba(255,253,252,0.40)' }}
              >
                Admin Console
              </div>
            </div>
            {isMobile ? (
              <button
                onClick={onMobileClose}
                aria-label="Close sidebar"
                className="ml-1 grid h-8 w-8 shrink-0 place-items-center rounded-lg
                           transition-all duration-200
                           hover:bg-white/[0.06]"
                style={{ color: 'rgba(255,253,252,0.5)' }}
              >
                <X size={18} />
              </button>
            ) : (
              <button
                onClick={onToggle}
                aria-label="Collapse sidebar"
                className="ml-1 grid h-8 w-8 shrink-0 place-items-center rounded-lg
                           transition-all duration-200
                           hover:bg-white/[0.06]"
                style={{ color: 'rgba(255,253,252,0.35)' }}
              >
                <ChevronLeft size={16} />
              </button>
            )}
          </>
        )}
      </div>

      {/* ─── Subtle divider ─── */}
      <div className="mx-4 h-px" style={{ background: 'rgba(255,253,252,0.06)' }} />

      {/* ─── Dynamic Navigation ─── */}
      <nav className="no-scrollbar flex-1 overflow-y-auto px-3 py-4">
        {filteredGroups.map((group, i) => (
          <div key={group.section} className={i === 0 ? '' : 'mt-6'}>
            {!isCollapsed ? (
              <div
                className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.14em]"
                style={{ color: 'rgba(255,255,255,0.60)' }}
              >
                {group.section}
              </div>
            ) : (
              i > 0 && (
                <div className="flex justify-center mb-3 mt-1">
                  <span
                    className="h-px w-5 rounded-full"
                    style={{ background: 'rgba(255,253,252,0.08)' }}
                  />
                </div>
              )
            )}
            <div className="flex flex-col gap-0.5">
              {group.items.map((item) => (
                <NavItem key={item.path} item={item} collapsed={isCollapsed} onNavClick={isMobile ? onMobileClose : undefined} />
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* ─── Subtle divider ─── */}
      <div className="mx-4 h-px" style={{ background: 'rgba(255,253,252,0.06)' }} />

      {/* ─── User identity with live dynamic role badge ─── */}
      <div className={['shrink-0 p-3', isCollapsed ? 'flex justify-center' : ''].join(' ')}>
        <div
          className={[
            'flex items-center rounded-xl transition-colors duration-200',
            isCollapsed ? 'justify-center p-2' : 'gap-3 px-3 py-2.5',
            'hover:bg-white/[0.04]',
          ].join(' ')}
        >
          <span
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[12px] font-bold"
            style={{ background: 'rgba(255,253,252,0.10)', color: '#E8DED2' }}
          >
            {user?.name?.[0]?.toUpperCase() || 'A'}
          </span>
          {!isCollapsed && (
            <div className="min-w-0 flex-1">
              <div
                className="truncate text-[13px] font-semibold flex items-center justify-between gap-1"
                style={{ color: 'rgba(255,253,252,0.85)' }}
              >
                <span className="truncate">{user?.name || 'Admin User'}</span>
              </div>
              <div
                className="truncate text-[11px] font-medium"
                style={{ color: '#C46B2C' }}
              >
                {roleName}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );

  if (isMobile) {
    return (
      <>
        <div
          className={[
            'fixed inset-0 z-40 transition-opacity duration-300',
            mobileOpen ? 'opacity-100 visible' : 'opacity-0 invisible pointer-events-none',
          ].join(' ')}
          style={{ background: 'rgba(36,27,22,0.45)' }}
          onClick={onMobileClose}
        />
        <aside
          style={{ background: '#2B221D' }}
          className={[
            'fixed top-0 left-0 z-50 h-[100dvh] w-[280px] flex flex-col',
            'transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
            'overflow-hidden shadow-2xl',
            mobileOpen ? 'translate-x-0' : '-translate-x-full',
          ].join(' ')}
        >
          {sidebarContent}
        </aside>
      </>
    );
  }

  return (
    <aside
      style={{ background: '#2B221D' }}
      className={[
        isCollapsed ? 'w-[72px]' : 'w-[248px]',
        'sticky top-0 flex h-screen shrink-0 flex-col',
        'transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
        'overflow-hidden',
      ].join(' ')}
    >
      {sidebarContent}
    </aside>
  );
}
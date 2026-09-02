import { useState, useEffect, useCallback } from 'react';
import { createBrowserRouter, RouterProvider, Outlet, useLocation, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';
import PermissionGuard from './components/common/PermissionGuard';
import { ConfirmProvider } from './context/ConfirmContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { usePermissions } from './hooks/usePermissions';
import { AiAssistantProvider } from './context/AiAssistantContext';
import AiAssistantModal from './components/ui/AiAssistantModal';
import LoginPage from './features/auth/LoginPage';
import Dashboard from './features/dashboard/Dashboard';
import Customers from './features/customers/Customers';
import CustomerDetail from './features/customers/CustomerDetail';
import Categories from './features/categories/Categories';
import CategoryFormPage from './features/categories/CategoryFormPage';
import CategoryDetail from './features/categories/CategoryDetail';
import Brands from './features/brands/Brands';
import BrandDetail from './features/brands/BrandDetail';
import BrandFormPage from './features/brands/BrandFormPage';
import Products from './features/products/Products';
import ProductDetail from './features/products/ProductDetail';
import ProductForm from './features/products/ProductForm';
import Inventory from './features/inventory/Inventory';
import MovementPage from './features/inventory/MovementPage';
import Orders from './features/orders/Orders';
import OrderDetail from './features/orders/OrderDetail';
import PackingSlip from './features/orders/PackingSlip';
import DeliveryStatus from './features/deliveryPartners/DeliveryStatus';
import DeliveryPartners from './features/deliveryPartners/DeliveryPartners';
import Coupons from './features/coupons/Coupons';
import Offers from './features/offers/Offers';
import Reviews from './features/reviews/Reviews';
import Reports from './features/reports/Reports';
import ChartDetailPage from './features/reports/ChartDetailPage';
import AuditLog from './features/audit/AuditLog';
import Roles from './features/roles/Roles';
import Settings from './features/settings/Settings';
import Banners from './features/banners/Banners';
import CmsPages from './features/cms/CmsPages';

function RootRoute() {
  const { can, isSuperAdmin } = usePermissions();

  if (isSuperAdmin || can('dashboard', 'read')) {
    return <Dashboard />;
  }

  // If dashboard is not granted, automatically route to the user's first accessible section
  const candidateRoutes = [
    { module: 'orders', path: '/orders' },
    { module: 'products', path: '/products' },
    { module: 'inventory', path: '/inventory' },
    { module: 'customers', path: '/customers' },
    { module: 'coupons', path: '/coupons' },
    { module: 'offers', path: '/offers' },
    { module: 'reviews', path: '/reviews' },
    { module: 'banners', path: '/banners' },
    { module: 'cms', path: '/cms' },
    { module: 'logistics', path: '/delivery-partners' },
    { module: 'reports', path: '/reports/sales' },
    { module: 'settings', path: '/settings' },
    { module: 'roles', path: '/roles' },
    { module: 'audit', path: '/audit' },
  ];

  for (const r of candidateRoutes) {
    if (can(r.module, 'read') || can(r.module, 'create') || can(r.module, 'update')) {
      return <Navigate to={r.path} replace />;
    }
  }

  return (
    <PermissionGuard module="dashboard">
      <Dashboard />
    </PermissionGuard>
  );
}

function MainLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const mql = window.matchMedia('(max-width: 1023px)');
    const handler = (e) => {
      setIsMobile(e.matches);
      if (!e.matches) setMobileOpen(false);
    };
    setIsMobile(mql.matches);
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    if (isMobile) setMobileOpen(false);
  }, [location.pathname, isMobile]);

  const toggleSidebar = useCallback(() => {
    if (isMobile) {
      setMobileOpen((o) => !o);
    } else {
      setSidebarCollapsed((c) => !c);
    }
  }, [isMobile]);

  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen" style={{ background: 'var(--bg-page)' }}>
        <div className="text-center">
          <div className="w-10 h-10 border-3 border-t-transparent rounded-full animate-spin mx-auto mb-3" style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }} />
          <p className="text-sm" style={{ color: 'var(--ink-2)' }}>Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <AiAssistantProvider>
      <div className="flex h-screen" style={{ background: 'var(--bg-page)' }}>
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggle={toggleSidebar}
          isMobile={isMobile}
          mobileOpen={mobileOpen}
          onMobileClose={() => setMobileOpen(false)}
        />
        <div className="flex-1 flex flex-col overflow-hidden min-w-0">
          <Header
            collapsed={sidebarCollapsed}
            onToggleSidebar={toggleSidebar}
          />
          <main className="flex-1 overflow-x-hidden overflow-y-auto p-3 sm:p-4 md:p-6">
            <Outlet />
          </main>
        </div>
        <AiAssistantModal />
      </div>
    </AiAssistantProvider>
  );
}

const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />
  },
  {
    element: <MainLayout />,
    children: [
      { path: '/', element: <RootRoute /> },
      
      // Commerce
      { path: '/orders', element: <PermissionGuard module="orders"><Orders /></PermissionGuard> },
      { path: '/orders/:id', element: <PermissionGuard module="orders"><OrderDetail /></PermissionGuard> },
      { path: '/products', element: <PermissionGuard module="products"><Products /></PermissionGuard> },
      { path: '/products/new', element: <PermissionGuard module="products" action="create"><ProductForm /></PermissionGuard> },
      { path: '/products/:id', element: <PermissionGuard module="products"><ProductDetail /></PermissionGuard> },
      { path: '/products/:id/edit', element: <PermissionGuard module="products" action="update"><ProductForm /></PermissionGuard> },
      { path: '/categories', element: <PermissionGuard module="categories"><Categories /></PermissionGuard> },
      { path: '/categories/new', element: <PermissionGuard module="categories" action="create"><CategoryFormPage /></PermissionGuard> },
      { path: '/categories/:id', element: <PermissionGuard module="categories"><CategoryDetail /></PermissionGuard> },
      { path: '/categories/:id/edit', element: <PermissionGuard module="categories" action="update"><CategoryFormPage /></PermissionGuard> },
      { path: '/brands', element: <PermissionGuard module="brands"><Brands /></PermissionGuard> },
      { path: '/brands/new', element: <PermissionGuard module="brands" action="create"><BrandFormPage /></PermissionGuard> },
      { path: '/brands/:id', element: <PermissionGuard module="brands"><BrandDetail /></PermissionGuard> },
      { path: '/brands/:id/edit', element: <PermissionGuard module="brands" action="update"><BrandFormPage /></PermissionGuard> },
      { path: '/inventory', element: <PermissionGuard module="inventory"><Inventory /></PermissionGuard> },
      { path: '/inventory/:mode', element: <PermissionGuard module="inventory" action="update"><MovementPage /></PermissionGuard> },
      
      // Customers & Growth
      { path: '/customers', element: <PermissionGuard module="customers"><Customers /></PermissionGuard> },
      { path: '/customers/:id', element: <PermissionGuard module="customers"><CustomerDetail /></PermissionGuard> },
      { path: '/coupons', element: <PermissionGuard module="coupons"><Coupons /></PermissionGuard> },
      { path: '/offers', element: <PermissionGuard module="offers"><Offers /></PermissionGuard> },
      { path: '/reviews', element: <PermissionGuard module="reviews"><Reviews /></PermissionGuard> },
      
      // Content
      { path: '/banners', element: <PermissionGuard module="banners"><Banners /></PermissionGuard> },
      { path: '/cms', element: <PermissionGuard module="cms"><CmsPages /></PermissionGuard> },
      
      // Logistics
      { path: '/delivery-partners', element: <PermissionGuard module="logistics"><DeliveryPartners /></PermissionGuard> },
      { path: '/delivery-status', element: <PermissionGuard module="logistics"><DeliveryStatus /></PermissionGuard> },
      
      // Insights
      { path: '/reports/:tabId', element: <PermissionGuard module="reports"><Reports /></PermissionGuard> },
      { path: '/reports/:tabId/chart/:chartId', element: <PermissionGuard module="reports"><ChartDetailPage /></PermissionGuard> },
      
      // System
      { path: '/settings', element: <PermissionGuard module="settings"><Settings /></PermissionGuard> },
      { path: '/roles', element: <PermissionGuard module="roles"><Roles /></PermissionGuard> },
      { path: '/audit', element: <PermissionGuard module="audit"><AuditLog /></PermissionGuard> },
    ]
  },
  {
    path: '/orders/:id/packing-slip',
    element: <PackingSlip />
  }
]);

function App() {
  return (
    <AuthProvider>
      <ConfirmProvider>
        <RouterProvider router={router} />
        <Toaster
          position="bottom-center"
          toastOptions={{
            style: {
              background: '#241B16',
              color: '#FAF7F2',
              border: '1px solid rgba(255,253,252,0.08)',
              borderRadius: '12px',
              fontSize: '14px',
              fontFamily: 'var(--font-sans)',
            },
          }}
        />
      </ConfirmProvider>
    </AuthProvider>
  );
}

export default App;

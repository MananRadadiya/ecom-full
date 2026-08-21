import { useState, useEffect, useCallback } from 'react';
import { createBrowserRouter, RouterProvider, Outlet, useLocation, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';
import { ConfirmProvider } from './context/ConfirmContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginPage from './features/auth/LoginPage';
import Dashboard from './features/dashboard/Dashboard';
import Customers from './features/customers/Customers';
import CustomerDetail from './features/customers/CustomerDetail';
import Categories from './features/categories/Categories';
import CategoryDetail from './features/categories/CategoryDetail';
import CategoryFormPage from './features/categories/CategoryFormPage';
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
    </div>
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
      { path: '/', element: <Dashboard /> },
      { path: '/customers', element: <Customers /> },
      { path: '/customers/:id', element: <CustomerDetail /> },
      { path: '/categories', element: <Categories /> },
      { path: '/categories/new', element: <CategoryFormPage /> },
      { path: '/categories/:id', element: <CategoryDetail /> },
      { path: '/categories/:id/edit', element: <CategoryFormPage /> },
      { path: '/brands', element: <Brands /> },
      { path: '/brands/new', element: <BrandFormPage /> },
      { path: '/brands/:id', element: <BrandDetail /> },
      { path: '/brands/:id/edit', element: <BrandFormPage /> },
      { path: '/products', element: <Products /> },
      { path: '/products/new', element: <ProductForm /> },
      { path: '/products/:id', element: <ProductDetail /> },
      { path: '/products/:id/edit', element: <ProductForm /> },
      { path: '/inventory', element: <Inventory /> },
      { path: '/inventory/:mode', element: <MovementPage /> },
      { path: '/orders', element: <Orders /> },
      { path: '/orders/:id', element: <OrderDetail /> },
      { path: '/delivery-status', element: <DeliveryStatus /> },
      { path: '/delivery-partners', element: <DeliveryPartners /> },
      { path: '/coupons', element: <Coupons /> },
      { path: '/offers', element: <Offers /> },
      { path: '/reviews', element: <Reviews /> },
      { path: '/reports/:tabId', element: <Reports /> },
      { path: '/reports/:tabId/chart/:chartId', element: <ChartDetailPage /> },
      { path: '/audit', element: <AuditLog /> },
      { path: '/roles', element: <Roles /> },
      { path: '/settings', element: <Settings /> },
      { path: '/banners', element: <Banners /> },
      { path: '/cms', element: <CmsPages /> },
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

import './globals.css';
import { Toaster } from 'react-hot-toast';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { AuthProvider } from '@/context/AuthContext';
import { CartProvider } from '@/hooks/useCart';
import { WishlistProvider } from '@/hooks/useWishlist';
import { SettingsProvider } from '@/context/SettingsContext';

export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
  title: {
    template: '%s | GroceryHub',
    default: 'GroceryHub — Fresh Groceries Delivered to Your Doorstep',
  },
  description: 'Order fresh fruits, vegetables, dairy, bakery, snacks and more. Fast delivery, great prices, and a wide selection of grocery products online.',
  keywords: ['grocery', 'online grocery', 'fresh fruits', 'vegetables', 'dairy', 'bakery', 'delivery'],
  icons: {
    icon: '/images/favicon-copy.png',
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: 'GroceryHub',
    title: 'GroceryHub — Fresh Groceries Delivered',
    description: 'Your trusted online grocery store. Fresh products, fast delivery.',
  },
};

function Providers({ children }) {
  return (
    <SettingsProvider>
      <AuthProvider>
        <CartProvider>
          <WishlistProvider>
            {children}
          </WishlistProvider>
        </CartProvider>
      </AuthProvider>
    </SettingsProvider>
  );
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="flex flex-col min-h-screen">
        <Providers>
          <Toaster 
            position="bottom-center" 
            containerStyle={{ zIndex: 99999 }}
            toastOptions={{
              style: {
                background: 'oklch(0.235 0.012 55)',
                color: 'oklch(0.986 0.006 60)',
                border: '1px solid oklch(0.905 0.008 60 / 0.15)',
                borderRadius: '8px',
                fontSize: '14px',
              },
            }} 
          />
          <Header />
          <main className="flex-1">
            {children}
          </main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}

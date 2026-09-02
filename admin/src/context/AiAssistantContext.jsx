import { createContext, useContext, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import apiClient from '../lib/apiClient';
import toast from 'react-hot-toast';
import {
  BarChart2, Flame, AlertCircle, TrendingDown, UserPlus, ShoppingCart,
  Package, ShoppingBag, FolderTree, Tag, ClipboardList, Users,
  Ticket, Target, Star, FileText, Settings, Truck
} from 'lucide-react';

/* ─────────────────────────────────────────────────────────
   Page-specific AI Suggestion Configs
   ───────────────────────────────────────────────────────── */
const PAGE_SUGGESTIONS = {
  dashboard: [
    { text: "Give me a summary of today's sales and performance.", icon: BarChart2, gradient: 'from-orange-500 to-orange-600' },
    { text: "What are the top-selling products this week?", icon: Flame, gradient: 'from-orange-500 to-red-500' },
    { text: "Identify any low stock items needing immediate attention.", icon: AlertCircle, gradient: 'from-amber-500 to-yellow-500' },
    { text: "Compare this month's revenue with last month's.", icon: TrendingDown, gradient: 'from-blue-500 to-cyan-500' },
    { text: "Provide insights on customer growth.", icon: UserPlus, gradient: 'from-emerald-500 to-teal-500' },
    { text: "Are there any unusual patterns in recent orders?", icon: ShoppingCart, gradient: 'from-pink-500 to-rose-500' },
  ],
  orders: [
    { text: "Summarize today's pending orders.", icon: Package, gradient: 'from-orange-500 to-orange-600' },
    { text: "Which orders are delayed or stuck?", icon: AlertCircle, gradient: 'from-red-500 to-rose-500' },
    { text: "Average delivery time this week.", icon: Truck, gradient: 'from-blue-500 to-cyan-500' },
    { text: "Top customers by order count.", icon: Users, gradient: 'from-emerald-500 to-teal-500' },
    { text: "Payment method breakdown for recent orders.", icon: BarChart2, gradient: 'from-amber-500 to-yellow-500' },
    { text: "What's the cancellation rate this month?", icon: TrendingDown, gradient: 'from-pink-500 to-rose-500' },
  ],
  products: [
    { text: "Which products have the lowest sales?", icon: TrendingDown, gradient: 'from-red-500 to-rose-500' },
    { text: "Show me out-of-stock products.", icon: AlertCircle, gradient: 'from-amber-500 to-yellow-500' },
    { text: "Which products have the best margins?", icon: BarChart2, gradient: 'from-emerald-500 to-teal-500' },
    { text: "Products that need images or descriptions.", icon: FileText, gradient: 'from-blue-500 to-cyan-500' },
    { text: "Price distribution analysis.", icon: ShoppingBag, gradient: 'from-orange-500 to-orange-600' },
    { text: "Top-reviewed products.", icon: Star, gradient: 'from-pink-500 to-rose-500' },
  ],
  categories: [
    { text: "Which categories drive the most revenue?", icon: BarChart2, gradient: 'from-orange-500 to-orange-600' },
    { text: "Categories with no products.", icon: AlertCircle, gradient: 'from-red-500 to-rose-500' },
    { text: "Category-wise order breakdown.", icon: FolderTree, gradient: 'from-blue-500 to-cyan-500' },
    { text: "Suggest new categories based on trends.", icon: Flame, gradient: 'from-amber-500 to-yellow-500' },
    { text: "Underperforming categories.", icon: TrendingDown, gradient: 'from-pink-500 to-rose-500' },
    { text: "Category growth trends.", icon: UserPlus, gradient: 'from-emerald-500 to-teal-500' },
  ],
  brands: [
    { text: "Which brands generate the most revenue?", icon: BarChart2, gradient: 'from-orange-500 to-orange-600' },
    { text: "Brands with the fewest products.", icon: Tag, gradient: 'from-red-500 to-rose-500' },
    { text: "Brand popularity by order volume.", icon: Flame, gradient: 'from-amber-500 to-yellow-500' },
    { text: "Brands needing more products.", icon: AlertCircle, gradient: 'from-blue-500 to-cyan-500' },
    { text: "Compare brand performance this month.", icon: TrendingDown, gradient: 'from-emerald-500 to-teal-500' },
    { text: "Top rated brands.", icon: Star, gradient: 'from-pink-500 to-rose-500' },
  ],
  inventory: [
    { text: "Show critical low stock items.", icon: AlertCircle, gradient: 'from-red-500 to-rose-500' },
    { text: "Items expiring soon.", icon: ClipboardList, gradient: 'from-amber-500 to-yellow-500' },
    { text: "Reorder suggestions based on trends.", icon: Flame, gradient: 'from-orange-500 to-orange-600' },
    { text: "Stock movement trends.", icon: BarChart2, gradient: 'from-blue-500 to-cyan-500' },
    { text: "Dead stock analysis.", icon: TrendingDown, gradient: 'from-pink-500 to-rose-500' },
    { text: "Inventory valuation summary.", icon: ShoppingBag, gradient: 'from-emerald-500 to-teal-500' },
  ],
  customers: [
    { text: "Top spending customers.", icon: Users, gradient: 'from-orange-500 to-orange-600' },
    { text: "Inactive customers (no orders in 30 days).", icon: AlertCircle, gradient: 'from-red-500 to-rose-500' },
    { text: "Customer acquisition trend.", icon: UserPlus, gradient: 'from-emerald-500 to-teal-500' },
    { text: "Average order frequency per customer.", icon: BarChart2, gradient: 'from-blue-500 to-cyan-500' },
    { text: "Customer segmentation insights.", icon: Target, gradient: 'from-amber-500 to-yellow-500' },
    { text: "Repeat purchase rate analysis.", icon: Flame, gradient: 'from-pink-500 to-rose-500' },
  ],
  coupons: [
    { text: "Most used coupons.", icon: Ticket, gradient: 'from-orange-500 to-orange-600' },
    { text: "Expired coupons to clean up.", icon: AlertCircle, gradient: 'from-red-500 to-rose-500' },
    { text: "Coupon redemption rate.", icon: BarChart2, gradient: 'from-blue-500 to-cyan-500' },
    { text: "Revenue impact of coupons.", icon: TrendingDown, gradient: 'from-amber-500 to-yellow-500' },
    { text: "Suggest new coupon strategies.", icon: Flame, gradient: 'from-emerald-500 to-teal-500' },
    { text: "Unused coupon analysis.", icon: Target, gradient: 'from-pink-500 to-rose-500' },
  ],
  offers: [
    { text: "Active offers performance.", icon: Target, gradient: 'from-orange-500 to-orange-600' },
    { text: "Which offers drive the most sales?", icon: Flame, gradient: 'from-red-500 to-rose-500' },
    { text: "Expired offers report.", icon: AlertCircle, gradient: 'from-amber-500 to-yellow-500' },
    { text: "Offer overlap analysis.", icon: BarChart2, gradient: 'from-blue-500 to-cyan-500' },
    { text: "Suggest seasonal offers.", icon: ShoppingCart, gradient: 'from-emerald-500 to-teal-500' },
    { text: "Offer vs regular price comparison.", icon: TrendingDown, gradient: 'from-pink-500 to-rose-500' },
  ],
  reviews: [
    { text: "Average rating trend.", icon: Star, gradient: 'from-orange-500 to-orange-600' },
    { text: "Products with most negative reviews.", icon: AlertCircle, gradient: 'from-red-500 to-rose-500' },
    { text: "Unresponded reviews.", icon: Flame, gradient: 'from-amber-500 to-yellow-500' },
    { text: "Rating distribution breakdown.", icon: BarChart2, gradient: 'from-blue-500 to-cyan-500' },
    { text: "Common customer complaints.", icon: TrendingDown, gradient: 'from-pink-500 to-rose-500' },
    { text: "Top praised products.", icon: UserPlus, gradient: 'from-emerald-500 to-teal-500' },
  ],
};

/* Fallback suggestions for any unrecognized page */
const DEFAULT_SUGGESTIONS = [
  { text: "Help me understand the data on this page.", icon: BarChart2, gradient: 'from-orange-500 to-orange-600' },
  { text: "What actions should I prioritize?", icon: Target, gradient: 'from-red-500 to-rose-500' },
  { text: "Show me any alerts or issues.", icon: AlertCircle, gradient: 'from-amber-500 to-yellow-500' },
  { text: "Summarize recent activity.", icon: Flame, gradient: 'from-blue-500 to-cyan-500' },
  { text: "Give me performance insights.", icon: TrendingDown, gradient: 'from-emerald-500 to-teal-500' },
  { text: "What can I improve?", icon: Settings, gradient: 'from-pink-500 to-rose-500' },
];

/* Map URL paths → page keys */
function getPageKey(pathname) {
  const clean = pathname.replace(/^\//, '').split('/')[0] || 'dashboard';
  const map = {
    '': 'dashboard',
    'orders': 'orders',
    'products': 'products',
    'categories': 'categories',
    'brands': 'brands',
    'inventory': 'inventory',
    'customers': 'customers',
    'coupons': 'coupons',
    'offers': 'offers',
    'reviews': 'reviews',
    'reports': 'reports',
    'settings': 'settings',
    'banners': 'banners',
    'cms': 'cms',
    'delivery-partners': 'delivery-partners',
    'delivery-status': 'delivery-status',
    'roles': 'roles',
    'audit': 'audit',
  };
  return map[clean] || clean;
}

/* Pretty page name for display */
const PAGE_LABELS = {
  dashboard: 'Dashboard',
  orders: 'Orders',
  products: 'Products',
  categories: 'Categories',
  brands: 'Brands',
  inventory: 'Inventory',
  customers: 'Customers',
  coupons: 'Coupons',
  offers: 'Offers',
  reviews: 'Reviews',
  reports: 'Reports',
  settings: 'Settings',
  banners: 'Banners',
  cms: 'CMS Pages',
  'delivery-partners': 'Delivery Partners',
  'delivery-status': 'Delivery Status',
  roles: 'Roles',
  audit: 'Audit Log',
};

/* ─────────────────────────────────────────────────────────
   Context
   ───────────────────────────────────────────────────────── */
const AiAssistantContext = createContext(null);

export function useAiAssistant() {
  const ctx = useContext(AiAssistantContext);
  if (!ctx) throw new Error('useAiAssistant must be used within AiAssistantProvider');
  return ctx;
}

export function AiAssistantProvider({ children }) {
  const location = useLocation();

  /* ── State ── */
  const [showAiPanel, setShowAiPanel] = useState(false);
  const [aiPanelClosing, setAiPanelClosing] = useState(false);
  const [aiConversation, setAiConversation] = useState([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiInput, setAiInput] = useState('');
  const aiScrollRef = useRef(null);
  const aiInputRef = useRef(null);

  /* Page data registry — each page can register its data */
  const pageDataRef = useRef({});

  /* ── Derived ── */
  const currentPage = useMemo(() => getPageKey(location.pathname), [location.pathname]);
  const currentPageLabel = PAGE_LABELS[currentPage] || currentPage;
  const suggestions = PAGE_SUGGESTIONS[currentPage] || DEFAULT_SUGGESTIONS;

  /* ── Register page data ── */
  const registerPageData = useCallback((pageName, data) => {
    pageDataRef.current[pageName] = data;
  }, []);

  /* ── Auto-fetch page data when navigating ── */
  useEffect(() => {
    // Skip if data already exists for this page (e.g. Dashboard registers its own richer data)
    if (pageDataRef.current[currentPage]) return;

    const fetchPageData = async () => {
      try {
        const data = {};
        switch (currentPage) {
          case 'orders': {
            const [statsRes, pipelineRes] = await Promise.all([
              apiClient.get('/orders/stats'),
              apiClient.get('/orders/pipeline'),
            ]);
            data.stats = statsRes.data;
            data.pipeline = pipelineRes.data;
            break;
          }
          case 'products': {
            const [statsRes, lowStockRes] = await Promise.all([
              apiClient.get('/products/admin/stats'),
              apiClient.get('/products/admin/low-stock'),
            ]);
            data.stats = statsRes.data;
            data.lowStock = lowStockRes.data;
            break;
          }
          case 'customers': {
            const statsRes = await apiClient.get('/users/customers/stats');
            data.stats = statsRes.data;
            break;
          }
          case 'categories': {
            const [catRes, reportRes] = await Promise.all([
              apiClient.get('/categories'),
              apiClient.get('/reports/categories'),
            ]);
            data.categories = catRes.data;
            data.report = reportRes.data;
            break;
          }
          case 'brands': {
            const res = await apiClient.get('/brands');
            data.brands = res.data;
            break;
          }
          case 'inventory': {
            const res = await apiClient.get('/reports/inventory');
            data.inventory = res.data;
            break;
          }
          case 'coupons': {
            const res = await apiClient.get('/coupons');
            data.coupons = res.data;
            break;
          }
          case 'offers': {
            const res = await apiClient.get('/offers');
            data.offers = res.data;
            break;
          }
          case 'reviews': {
            const res = await apiClient.get('/reviews/admin/all');
            data.reviews = res.data;
            break;
          }
          default:
            // No auto-fetch for other pages
            return;
        }
        pageDataRef.current[currentPage] = data;
      } catch (_err) {
        // Silently fail — AI will just have less context
      }
    };

    fetchPageData();
  }, [currentPage]);

  /* ── Open / Close ── */
  const openAiPanel = useCallback(() => {
    setShowAiPanel(true);
    setTimeout(() => aiInputRef.current?.focus(), 400);
  }, []);

  const closeAiPanel = useCallback(() => {
    setAiPanelClosing(true);
    setTimeout(() => {
      setShowAiPanel(false);
      setAiPanelClosing(false);
    }, 300);
  }, []);

  const resetAiConversation = useCallback(() => {
    setAiConversation([]);
    setAiInput('');
  }, []);

  /* ── Ask AI ── */
  const handleAskAi = useCallback(async (prompt) => {
    if (!prompt.trim()) return;
    const userMsg = { role: 'user', content: prompt, timestamp: new Date() };
    const nextConversation = [...aiConversation, userMsg];
    setAiConversation(nextConversation);
    setAiInput('');
    setAiLoading(true);

    setTimeout(() => {
      aiScrollRef.current?.scrollTo({ top: aiScrollRef.current.scrollHeight, behavior: 'smooth' });
    }, 50);

    try {
      const pageData = pageDataRef.current[currentPage] || {};
      const res = await apiClient.post('/orders/ai-summary', {
        prompt,
        history: aiConversation.slice(-10).map(m => ({ role: m.role, content: m.content })),
        dashboardData: pageData,
        pageName: currentPage,
        pageLabel: currentPageLabel,
        dateContext: pageData.dateContext || null,
      });
      const aiMsg = { role: 'ai', content: res.data?.summary || 'No response generated.', timestamp: new Date() };
      setAiConversation(prev => [...prev, aiMsg]);
    } catch (_err) {
      toast.error('Failed to get AI response');
      const errorMsg = { role: 'ai', content: 'An error occurred while communicating with the AI. Please try again.', timestamp: new Date(), isError: true };
      setAiConversation(prev => [...prev, errorMsg]);
    } finally {
      setAiLoading(false);
      setTimeout(() => {
        aiScrollRef.current?.scrollTo({ top: aiScrollRef.current.scrollHeight, behavior: 'smooth' });
      }, 100);
    }
  }, [aiConversation, currentPage, currentPageLabel]);

  /* ── Context value ── */
  const value = useMemo(() => ({
    showAiPanel,
    aiPanelClosing,
    aiConversation,
    aiLoading,
    aiInput,
    setAiInput,
    aiScrollRef,
    aiInputRef,
    suggestions,
    currentPage,
    currentPageLabel,
    openAiPanel,
    closeAiPanel,
    resetAiConversation,
    handleAskAi,
    registerPageData,
  }), [showAiPanel, aiPanelClosing, aiConversation, aiLoading, aiInput, suggestions, currentPage, currentPageLabel, openAiPanel, closeAiPanel, resetAiConversation, handleAskAi, registerPageData]);

  return (
    <AiAssistantContext.Provider value={value}>
      {children}
    </AiAssistantContext.Provider>
  );
}

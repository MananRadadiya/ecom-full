/**
 * Mock data for admin panel.
 * Used when no backend is available.
 * Remove this file and the mock interceptor in apiClient.js when connecting to a real API.
 */

export const MOCK_USER = {
  id: 1, name: 'Admin User', role: 'admin', email: 'admin@groceryhub.com',
};

export const MOCK_ORDER_STATS = {
  todayOrders: 47,
  yesterdayOrders: 38,
  totalRevenue: 842500,
  lastMonthRevenue: 715300,
  monthlyGoal: 1020000,
  lastWeekRevenue: 225400,
  lastWeekOrders: 268,
  totalCustomers: 3842,
  lastWeekCustomers: 3416,
  newCustomersThisWeek: 126,
  newCustomersToday: 28,
  totalProducts: 450,
  pendingOrders: 12,
  yesterdayPendingOrders: 11,
  processingOrders: 8,
  deliveredToday: 29,
  lowStockCount: 7,
  yesterdayLowStock: 5,
  outOfStockCount: 2,
  avgOrderValue: 1890,
  lastMonthAvgOrderValue: 1820,
  avgOrderTarget: 2000,
  conversionRate: 3.8,
  recentOrders: [
    { _id: '1', orderId: 'ORD-7842', customer: 'Priya Sharma', email: 'priya@email.com', total: 2450, items: 4, status: 'pending', paymentMethod: 'UPI', createdAt: '2026-07-27T10:32:00Z' },
    { _id: '2', orderId: 'ORD-7841', customer: 'Rahul Verma', email: 'rahul@email.com', total: 1820, items: 2, status: 'confirmed', paymentMethod: 'Card', createdAt: '2026-07-27T10:15:00Z' },
    { _id: '3', orderId: 'ORD-7840', customer: 'Anita Desai', email: 'anita@email.com', total: 3640, items: 7, status: 'packed', paymentMethod: 'UPI', createdAt: '2026-07-27T09:48:00Z' },
    { _id: '4', orderId: 'ORD-7839', customer: 'Vikram Singh', email: 'vikram@email.com', total: 950, items: 1, status: 'outForDelivery', paymentMethod: 'COD', createdAt: '2026-07-27T09:12:00Z' },
    { _id: '5', orderId: 'ORD-7838', customer: 'Meera Patel', email: 'meera@email.com', total: 4200, items: 6, status: 'delivered', paymentMethod: 'Card', createdAt: '2026-07-27T08:30:00Z' },
    { _id: '6', orderId: 'ORD-7837', customer: 'Arjun Nair', email: 'arjun@email.com', total: 1100, items: 3, status: 'delivered', paymentMethod: 'UPI', createdAt: '2026-07-26T22:15:00Z' },
    { _id: '7', orderId: 'ORD-7836', customer: 'Sneha Gupta', email: 'sneha@email.com', total: 2780, items: 5, status: 'cancelled', paymentMethod: 'Card', createdAt: '2026-07-26T20:45:00Z' },
  ],
  categoryBreakdown: [
    { name: 'Fruits & Vegetables', orders: 156, revenue: 124500, percentage: 34 },
    { name: 'Dairy & Breakfast', orders: 98, revenue: 89200, percentage: 24 },
    { name: 'Rice, Atta & Dal', orders: 67, revenue: 78400, percentage: 21 },
    { name: 'Snacks & Beverages', orders: 45, revenue: 42300, percentage: 12 },
    { name: 'Household', orders: 34, revenue: 32100, percentage: 9 },
  ],
  topProducts: [
    { name: 'Alphonso Mango', quantity: 234, revenue: 58500, thumbnail: 'https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=80&q=80' },
    { name: 'Amul Butter', quantity: 189, revenue: 28350, thumbnail: 'https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?auto=format&fit=crop&w=80&q=80' },
    { name: 'Basmati Rice 5kg', quantity: 156, revenue: 62400, thumbnail: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=80&q=80' },
    { name: 'Farm Fresh Eggs', quantity: 145, revenue: 10440, thumbnail: 'https://images.unsplash.com/photo-1582169505937-b9992bd01ed9?auto=format&fit=crop&w=80&q=80' },
    { name: 'Amul Paneer', quantity: 132, revenue: 26400, thumbnail: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=80&q=80' },
  ],
  lowStockItems: [
    { name: 'Dragon Fruit', stock: 3, threshold: 10 },
    { name: 'Organic Honey', stock: 5, threshold: 15 },
    { name: 'Kiwi', stock: 4, threshold: 12 },
    { name: 'Greek Yogurt', stock: 6, threshold: 20 },
    { name: 'Almond Milk', stock: 2, threshold: 10 },
    { name: 'Quinoa', stock: 7, threshold: 15 },
    { name: 'Avocado', stock: 1, threshold: 8 },
  ],
};

export const MOCK_SALES_TREND = [
  { period: '2026-07-21', revenue: 28400, orders: 32 },
  { period: '2026-07-22', revenue: 34200, orders: 41 },
  { period: '2026-07-23', revenue: 31800, orders: 37 },
  { period: '2026-07-24', revenue: 42500, orders: 52 },
  { period: '2026-07-25', revenue: 38900, orders: 45 },
  { period: '2026-07-26', revenue: 45600, orders: 54 },
  { period: '2026-07-27', revenue: 41200, orders: 47 },
];

export const MOCK_TOP_PRODUCTS = {
  rows: [
    { name: 'Alphonso Mango', quantity: 234, revenue: 58500, thumbnail: 'https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=80&q=80' },
    { name: 'Amul Butter', quantity: 189, revenue: 28350, thumbnail: 'https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?auto=format&fit=crop&w=80&q=80' },
    { name: 'Basmati Rice', quantity: 156, revenue: 62400, thumbnail: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=80&q=80' },
    { name: 'Farm Fresh Eggs', quantity: 145, revenue: 10440, thumbnail: 'https://images.unsplash.com/photo-1582169505937-b9992bd01ed9?auto=format&fit=crop&w=80&q=80' },
    { name: 'Amul Paneer', quantity: 132, revenue: 26400, thumbnail: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=80&q=80' },
  ],
};

/* ── Category mock data ── */
export const MOCK_CATEGORIES = [
  { _id: 'cat1', name: 'Fruits & Vegetables', slug: 'fruits-vegetables', avatarId: 'leaf', description: 'Fresh produce sourced daily from local farms.', image: 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=400&q=80', banner: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80', isFeatured: true, isActive: true, displayOrder: 1, productCount: 89, seo: { metaTitle: 'Fresh Fruits & Vegetables', metaDescription: 'Order fresh fruits and vegetables with same-day delivery.', slug: 'fruits-vegetables' } },
  { _id: 'cat2', name: 'Dairy & Breakfast', slug: 'dairy-breakfast', avatarId: 'droplet', description: 'Milk, curd, cheese, butter, eggs and breakfast essentials.', image: 'https://images.unsplash.com/photo-1628088062854-d1870b4553da?auto=format&fit=crop&w=400&q=80', banner: 'https://images.unsplash.com/photo-1563636619-e9143da7973b?auto=format&fit=crop&w=1200&q=80', isFeatured: true, isActive: true, displayOrder: 2, productCount: 67, seo: { metaTitle: 'Dairy Products & Breakfast Items', metaDescription: 'Fresh dairy products and breakfast essentials delivered to your door.', slug: 'dairy-breakfast' } },
  { _id: 'cat3', name: 'Rice, Atta & Dal', slug: 'rice-atta-dal', avatarId: 'wheat', description: 'Staples and pulses for everyday cooking.', image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=400&q=80', banner: '', isFeatured: false, isActive: true, displayOrder: 3, productCount: 45, seo: {} },
  { _id: 'cat4', name: 'Snacks & Beverages', slug: 'snacks-beverages', avatarId: 'shoppingBag', description: 'Chips, cookies, juices and cold drinks.', image: 'https://images.unsplash.com/photo-1621939514649-280e2ee25f60?auto=format&fit=crop&w=400&q=80', banner: '', isFeatured: true, isActive: true, displayOrder: 4, productCount: 112, seo: {} },
  { _id: 'cat5', name: 'Household & Cleaning', slug: 'household-cleaning', avatarId: 'box', description: 'Detergents, floor cleaners, and household essentials.', image: 'https://images.unsplash.com/photo-1563453392212-326f5e854473?auto=format&fit=crop&w=400&q=80', banner: '', isFeatured: false, isActive: true, displayOrder: 5, productCount: 34, seo: {} },
  { _id: 'cat6', name: 'Personal Care', slug: 'personal-care', avatarId: 'box', description: 'Skincare, haircare, oral care, and hygiene products.', image: 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&w=400&q=80', banner: '', isFeatured: false, isActive: false, displayOrder: 6, productCount: 28, seo: {} },
  { _id: 'cat7', name: 'Bakery & Sweets', slug: 'bakery-sweets', avatarId: 'coffee', description: 'Freshly baked breads, cakes, and traditional sweets.', image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=400&q=80', banner: '', isFeatured: true, isActive: true, displayOrder: 7, productCount: 23, seo: {} },
  { _id: 'cat8', name: 'Masala & Spices', slug: 'masala-spices', avatarId: 'leaf', description: 'Whole spices, ground masalas, and cooking pastes.', image: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=400&q=80', banner: '', isFeatured: false, isActive: true, displayOrder: 8, productCount: 52, seo: {} },
];

/* ── Brand mock data ── */
export const MOCK_BRANDS = [
  { _id: 'br1', name: 'Amul', slug: 'amul', description: 'The Taste of India — dairy products and ice cream.', logo: 'https://upload.wikimedia.org/wikipedia/en/thumb/5/5b/Amul_official_logo.svg/1200px-Amul_official_logo.svg.png', banner: '', isActive: true, productCount: 34, seo: { metaTitle: 'Amul Products', metaDescription: 'Shop Amul dairy products online.', slug: 'amul' } },
  { _id: 'br2', name: 'Tata', slug: 'tata', description: 'Premium quality food products from Tata Consumer.', logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8e/Tata_logo.svg/1200px-Tata_logo.svg.png', banner: '', isActive: true, productCount: 28, seo: {} },
  { _id: 'br3', name: 'Nestle', slug: 'nestle', description: 'Good food, good life — international food brand.', logo: 'https://upload.wikimedia.org/wikipedia/en/thumb/d/d8/Nestl%C3%A9.svg/1200px-Nestl%C3%A9.svg.png', banner: '', isActive: true, productCount: 22, seo: {} },
  { _id: 'br4', name: 'Britannia', slug: 'britannia', description: 'Eat healthy, think better — biscuits and bakery.', logo: 'https://upload.wikimedia.org/wikipedia/en/thumb/c/c6/Britannia_Industries_logo.svg/1200px-Britannia_Industries_logo.svg.png', banner: '', isActive: true, productCount: 19, seo: {} },
  { _id: 'br5', name: 'Mother Dairy', slug: 'mother-dairy', description: 'Fresh and pure dairy products.', logo: '', banner: '', isActive: true, productCount: 15, seo: {} },
  { _id: 'br6', name: 'Dabur', slug: 'dabur', description: 'Ayurvedic and natural products.', logo: '', banner: '', isActive: false, productCount: 8, seo: {} },
  { _id: 'br7', name: 'Organic India', slug: 'organic-india', description: 'Certified organic teas and supplements.', logo: '', banner: '', isActive: true, productCount: 12, seo: {} },
  { _id: 'br8', name: 'Paper Boat', slug: 'paper-boat', description: 'Traditional Indian beverages and snacks.', logo: '', banner: '', isActive: true, productCount: 6, seo: {} },
];

/* ── Product mock data (enhanced) ── */
export const MOCK_PRODUCTS = [
  { _id: 'p1', name: 'Alphonso Mango (1kg)', sku: 'MNG-ALP-1KG', barcode: '8901234567890', price: 450, mrp: 550, stock: 45, unit: 'kg', category: { _id: 'cat1', name: 'Fruits & Vegetables' }, brand: null, thumbnail: 'https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=200&q=80', images: ['https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=600&q=80'], isActive: true, isFeatured: true, isBestSeller: true, isNewArrival: false, weight: '1000', weightUnit: 'g', shelfLife: '5', shelfLifeUnit: 'days', gstRate: 0, discount: 18, lowStockThreshold: 10, manufacturer: 'Farm Fresh Organics', countryOfOrigin: 'India', ingredients: 'Fresh Alphonso Mangoes', storageInstructions: 'Store in a cool, dry place. Refrigerate after cutting.', nutritionFacts: [{ label: 'Calories', value: '60 kcal' }, { label: 'Carbs', value: '15g' }, { label: 'Fiber', value: '1.6g' }, { label: 'Sugar', value: '14g' }, { label: 'Vitamin C', value: '36mg' }], batchNumber: 'BT-2026-0534', expiryDate: '2026-08-05', warehouse: 'Mumbai Central' },
  { _id: 'p2', name: 'Amul Butter (500g)', sku: 'AML-BTR-500G', barcode: '8901234567891', price: 280, mrp: 295, stock: 120, unit: 'pcs', category: { _id: 'cat2', name: 'Dairy & Breakfast' }, brand: { _id: 'br1', name: 'Amul' }, thumbnail: 'https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?auto=format&fit=crop&w=200&q=80', images: ['https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?auto=format&fit=crop&w=600&q=80'], isActive: true, isFeatured: false, isBestSeller: true, isNewArrival: false, weight: '500', weightUnit: 'g', shelfLife: '6', shelfLifeUnit: 'months', gstRate: 12, discount: 5, lowStockThreshold: 20, manufacturer: 'Amul (GCMMF)', countryOfOrigin: 'India', ingredients: 'Pasteurized cream (from milk), salt, common salt.', storageInstructions: 'Keep refrigerated at 2-8°C.', nutritionFacts: [{ label: 'Calories', value: '717 kcal' }, { label: 'Fat', value: '81g' }, { label: 'Protein', value: '0.85g' }], batchNumber: 'BT-2026-1290', expiryDate: '2027-01-15', warehouse: 'Mumbai Central' },
  { _id: 'p3', name: 'Basmati Rice (5kg)', sku: 'TAT-BSM-5KG', barcode: '8901234567892', price: 825, mrp: 999, stock: 67, unit: 'kg', category: { _id: 'cat3', name: 'Rice, Atta & Dal' }, brand: { _id: 'br2', name: 'Tata' }, thumbnail: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=200&q=80', images: ['https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=600&q=80'], isActive: true, isFeatured: true, isBestSeller: false, isNewArrival: false, weight: '5000', weightUnit: 'g', shelfLife: '24', shelfLifeUnit: 'months', gstRate: 5, discount: 17, lowStockThreshold: 15, manufacturer: 'Tata Consumer Products', countryOfOrigin: 'India', ingredients: 'Premium Basmati Rice', storageInstructions: 'Store in a cool, dry place.', nutritionFacts: [{ label: 'Calories', value: '345 kcal' }, { label: 'Carbs', value: '78g' }, { label: 'Protein', value: '7g' }], batchNumber: 'BT-2026-0891', expiryDate: '2028-06-01', warehouse: 'Pune Warehouse' },
  { _id: 'p4', name: 'Farm Fresh Eggs (12pcs)', sku: 'EGG-FF-12', barcode: '8901234567893', price: 96, mrp: 110, stock: 3, unit: 'dozen', category: { _id: 'cat2', name: 'Dairy & Breakfast' }, brand: null, thumbnail: 'https://images.unsplash.com/photo-1582169505937-b9992bd01ed9?auto=format&fit=crop&w=200&q=80', images: ['https://images.unsplash.com/photo-1582169505937-b9992bd01ed9?auto=format&fit=crop&w=600&q=80'], isActive: true, isFeatured: false, isBestSeller: false, isNewArrival: true, weight: '720', weightUnit: 'g', shelfLife: '15', shelfLifeUnit: 'days', gstRate: 0, discount: 13, lowStockThreshold: 10, manufacturer: 'Happy Hens Farm', countryOfOrigin: 'India', ingredients: 'Fresh country eggs from free-range hens.', storageInstructions: 'Refrigerate upon receipt.', nutritionFacts: [{ label: 'Calories', value: '155 kcal' }, { label: 'Protein', value: '13g' }, { label: 'Fat', value: '11g' }], batchNumber: 'BT-2026-0677', expiryDate: '2026-08-12', warehouse: 'Mumbai Central' },
  { _id: 'p5', name: 'Amul Paneer (200g)', sku: 'AML-PNR-200G', barcode: '8901234567894', price: 100, mrp: 110, stock: 0, unit: 'pcs', category: { _id: 'cat2', name: 'Dairy & Breakfast' }, brand: { _id: 'br1', name: 'Amul' }, thumbnail: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=200&q=80', images: ['https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=600&q=80'], isActive: true, isFeatured: false, isBestSeller: false, isNewArrival: false, weight: '200', weightUnit: 'g', shelfLife: '5', shelfLifeUnit: 'days', gstRate: 5, discount: 9, lowStockThreshold: 15, manufacturer: 'Amul (GCMMF)', countryOfOrigin: 'India', ingredients: 'Pasteurized toned milk, citric acid.', storageInstructions: 'Keep refrigerated at 2-8°C.', nutritionFacts: [{ label: 'Calories', value: '265 kcal' }, { label: 'Protein', value: '18g' }, { label: 'Fat', value: '21g' }], batchNumber: 'BT-2026-1145', expiryDate: '2026-08-02', warehouse: 'Mumbai Central' },
  { _id: 'p6', name: 'Maggi Noodles (Pack of 8)', sku: 'NES-MGI-8PK', barcode: '8901234567895', price: 120, mrp: 140, stock: 200, unit: 'pack', category: { _id: 'cat4', name: 'Snacks & Beverages' }, brand: { _id: 'br3', name: 'Nestle' }, thumbnail: 'https://images.unsplash.com/photo-1612929633738-8fe44f7ec841?auto=format&fit=crop&w=200&q=80', images: [], isActive: true, isFeatured: false, isBestSeller: true, isNewArrival: false, weight: '560', weightUnit: 'g', shelfLife: '12', shelfLifeUnit: 'months', gstRate: 18, discount: 14, lowStockThreshold: 30, manufacturer: 'Nestle India', countryOfOrigin: 'India', ingredients: 'Wheat flour, palm oil, salt, sugar, spices.', storageInstructions: 'Store in cool, dry place.', nutritionFacts: [], batchNumber: 'BT-2026-0400', expiryDate: '2027-07-28', warehouse: 'Pune Warehouse' },
  { _id: 'p7', name: 'Organic Honey (500g)', sku: 'ORG-HNY-500', barcode: '8901234567896', price: 395, mrp: 450, stock: 5, unit: 'pcs', category: { _id: 'cat3', name: 'Rice, Atta & Dal' }, brand: { _id: 'br7', name: 'Organic India' }, thumbnail: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=200&q=80', images: [], isActive: true, isFeatured: true, isBestSeller: false, isNewArrival: true, weight: '500', weightUnit: 'g', shelfLife: '24', shelfLifeUnit: 'months', gstRate: 0, discount: 12, lowStockThreshold: 10, manufacturer: 'Organic India', countryOfOrigin: 'India', ingredients: '100% raw, unfiltered honey.', storageInstructions: 'Store at room temperature away from sunlight.', nutritionFacts: [{ label: 'Calories', value: '304 kcal' }, { label: 'Carbs', value: '82g' }, { label: 'Sugar', value: '82g' }], batchNumber: 'BT-2026-0323', expiryDate: '2028-07-01', warehouse: 'Mumbai Central' },
  { _id: 'p8', name: 'Good Day Biscuits (600g)', sku: 'BRI-GD-600', barcode: '8901234567897', price: 165, mrp: 195, stock: 88, unit: 'pcs', category: { _id: 'cat4', name: 'Snacks & Beverages' }, brand: { _id: 'br4', name: 'Britannia' }, thumbnail: 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?auto=format&fit=crop&w=200&q=80', images: [], isActive: false, isFeatured: false, isBestSeller: false, isNewArrival: false, weight: '600', weightUnit: 'g', shelfLife: '9', shelfLifeUnit: 'months', gstRate: 18, discount: 15, lowStockThreshold: 20, manufacturer: 'Britannia Industries', countryOfOrigin: 'India', ingredients: 'Wheat flour, sugar, edible vegetable oil, butter, milk solids.', storageInstructions: 'Store in airtight container.', nutritionFacts: [], batchNumber: 'BT-2026-0200', expiryDate: '2027-04-15', warehouse: 'Pune Warehouse' },
];

/* ── Inventory mock data ── */
export const MOCK_INVENTORY_LOGS = [
  { _id: 'il1', type: 'stockIn', product: { _id: 'p1', name: 'Alphonso Mango (1kg)' }, quantity: 50, previousStock: 0, newStock: 50, reason: 'New batch received from farm', batchNumber: 'BT-2026-0534', reference: 'PO-2026-0123', createdBy: { name: 'Admin User' }, createdAt: '2026-07-27T08:00:00Z' },
  { _id: 'il2', type: 'stockOut', product: { _id: 'p1', name: 'Alphonso Mango (1kg)' }, quantity: 5, previousStock: 50, newStock: 45, reason: 'Order fulfillment ORD-7842', reference: 'ORD-7842', createdBy: { name: 'System' }, createdAt: '2026-07-27T10:32:00Z' },
  { _id: 'il3', type: 'purchase', product: { _id: 'p2', name: 'Amul Butter (500g)' }, quantity: 100, previousStock: 20, newStock: 120, reason: 'Weekly restocking', batchNumber: 'BT-2026-1290', reference: 'PO-2026-0125', createdBy: { name: 'Admin User' }, createdAt: '2026-07-26T14:00:00Z' },
  { _id: 'il4', type: 'damage', product: { _id: 'p4', name: 'Farm Fresh Eggs (12pcs)' }, quantity: 2, previousStock: 5, newStock: 3, reason: 'Cracked during transport', reference: 'DMG-2026-0045', createdBy: { name: 'Warehouse Staff' }, createdAt: '2026-07-26T11:30:00Z' },
  { _id: 'il5', type: 'adjustment', product: { _id: 'p6', name: 'Maggi Noodles (Pack of 8)' }, quantity: 10, previousStock: 190, newStock: 200, reason: 'Physical count reconciliation', createdBy: { name: 'Admin User' }, createdAt: '2026-07-25T16:00:00Z' },
  { _id: 'il6', type: 'stockIn', product: { _id: 'p3', name: 'Basmati Rice (5kg)' }, quantity: 30, previousStock: 37, newStock: 67, reason: 'Restocking from distributor', batchNumber: 'BT-2026-0891', reference: 'PO-2026-0120', createdBy: { name: 'Admin User' }, createdAt: '2026-07-25T09:00:00Z' },
  { _id: 'il7', type: 'stockOut', product: { _id: 'p5', name: 'Amul Paneer (200g)' }, quantity: 8, previousStock: 8, newStock: 0, reason: 'Order fulfillment batch', reference: 'ORD-7835, ORD-7836', createdBy: { name: 'System' }, createdAt: '2026-07-24T18:00:00Z' },
  { _id: 'il8', type: 'purchase', product: { _id: 'p7', name: 'Organic Honey (500g)' }, quantity: 20, previousStock: 5, newStock: 25, reason: 'New stock from Organic India', batchNumber: 'BT-2026-0323', reference: 'PO-2026-0118', createdBy: { name: 'Admin User' }, createdAt: '2026-07-23T10:00:00Z' },
];

export const MOCK_INVENTORY_BATCHES = [
  { _id: 'ib1', product: { _id: 'p1', name: 'Alphonso Mango (1kg)' }, batchNumber: 'BT-2026-0534', initialQuantity: 50, availableQuantity: 45, expiryDate: '2026-08-05', warehouse: 'Mumbai Central', createdAt: '2026-07-27T08:00:00Z' },
  { _id: 'ib2', product: { _id: 'p2', name: 'Amul Butter (500g)' }, batchNumber: 'BT-2026-1290', initialQuantity: 100, availableQuantity: 100, expiryDate: '2027-01-15', warehouse: 'Mumbai Central', createdAt: '2026-07-26T14:00:00Z' },
  { _id: 'ib3', product: { _id: 'p4', name: 'Farm Fresh Eggs (12pcs)' }, batchNumber: 'BT-2026-0677', initialQuantity: 20, availableQuantity: 3, expiryDate: '2026-08-12', warehouse: 'Mumbai Central', createdAt: '2026-07-20T08:00:00Z' },
  { _id: 'ib4', product: { _id: 'p5', name: 'Amul Paneer (200g)' }, batchNumber: 'BT-2026-1145', initialQuantity: 30, availableQuantity: 0, expiryDate: '2026-08-02', warehouse: 'Mumbai Central', createdAt: '2026-07-18T08:00:00Z' },
  { _id: 'ib5', product: { _id: 'p3', name: 'Basmati Rice (5kg)' }, batchNumber: 'BT-2026-0891', initialQuantity: 30, availableQuantity: 30, expiryDate: '2028-06-01', warehouse: 'Pune Warehouse', createdAt: '2026-07-25T09:00:00Z' },
  { _id: 'ib6', product: { _id: 'p7', name: 'Organic Honey (500g)' }, batchNumber: 'BT-2026-0323', initialQuantity: 20, availableQuantity: 5, expiryDate: '2028-07-01', warehouse: 'Mumbai Central', createdAt: '2026-07-23T10:00:00Z' },
];

/* ── Order mock data (enhanced with details) ── */
export const MOCK_ORDERS = [
  {
    _id: 'ord1', orderId: 'ORD-7842', status: 'pending', paymentStatus: 'paid', paymentMethod: 'UPI',
    total: 2450, subtotal: 2300, deliveryFee: 40, discount: 0, tax: 110,
    user: { _id: 'c1', name: 'Priya Sharma', email: 'priya.sharma@gmail.com', mobile: '9876543210' },
    deliveryAddress: { line1: '402, Sea View Apartments', line2: 'Bandra West', city: 'Mumbai', state: 'Maharashtra', pincode: '400050' },
    items: [
      { _id: 'oi1', product: { _id: 'p1', name: 'Alphonso Mango (1kg)', thumbnail: 'https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=80&q=80' }, quantity: 2, price: 450, total: 900 },
      { _id: 'oi2', product: { _id: 'p2', name: 'Amul Butter (500g)', thumbnail: 'https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?auto=format&fit=crop&w=80&q=80' }, quantity: 1, price: 280, total: 280 },
      { _id: 'oi3', product: { _id: 'p3', name: 'Basmati Rice (5kg)', thumbnail: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=80&q=80' }, quantity: 1, price: 825, total: 825 },
      { _id: 'oi4', product: { _id: 'p7', name: 'Organic Honey (500g)', thumbnail: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=80&q=80' }, quantity: 1, price: 395, total: 395 },
    ],
    deliveryAgent: null, notes: 'Please deliver before 6 PM.',
    statusHistory: [{ status: 'pending', date: '2026-07-27T10:32:00Z' }],
    createdAt: '2026-07-27T10:32:00Z',
  },
  {
    _id: 'ord2', orderId: 'ORD-7841', status: 'confirmed', paymentStatus: 'paid', paymentMethod: 'Card',
    total: 1820, subtotal: 1740, deliveryFee: 0, discount: 50, tax: 130,
    user: { _id: 'c2', name: 'Rahul Verma', email: 'rahul.verma@outlook.com', mobile: '9823456789' },
    deliveryAddress: { line1: 'B-12, Green Park Extension', line2: '', city: 'New Delhi', state: 'Delhi', pincode: '110016' },
    items: [
      { _id: 'oi5', product: { _id: 'p6', name: 'Maggi Noodles (Pack of 8)', thumbnail: 'https://images.unsplash.com/photo-1612929633738-8fe44f7ec841?auto=format&fit=crop&w=80&q=80' }, quantity: 3, price: 120, total: 360 },
      { _id: 'oi6', product: { _id: 'p3', name: 'Basmati Rice (5kg)', thumbnail: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=80&q=80' }, quantity: 1, price: 825, total: 825 },
    ],
    deliveryAgent: null, notes: '',
    statusHistory: [{ status: 'pending', date: '2026-07-27T10:15:00Z' }, { status: 'confirmed', date: '2026-07-27T10:45:00Z' }],
    createdAt: '2026-07-27T10:15:00Z',
  },
  {
    _id: 'ord3', orderId: 'ORD-7840', status: 'packed', paymentStatus: 'paid', paymentMethod: 'UPI',
    total: 3640, subtotal: 3400, deliveryFee: 40, discount: 0, tax: 200,
    user: { _id: 'c3', name: 'Anita Desai', email: 'anita.d@yahoo.com', mobile: '9734567890' },
    deliveryAddress: { line1: '15, Koregaon Park', line2: 'Lane 7', city: 'Pune', state: 'Maharashtra', pincode: '411001' },
    items: [
      { _id: 'oi7', product: { _id: 'p1', name: 'Alphonso Mango (1kg)', thumbnail: 'https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=80&q=80' }, quantity: 3, price: 450, total: 1350 },
      { _id: 'oi8', product: { _id: 'p2', name: 'Amul Butter (500g)', thumbnail: 'https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?auto=format&fit=crop&w=80&q=80' }, quantity: 2, price: 280, total: 560 },
      { _id: 'oi9', product: { _id: 'p4', name: 'Farm Fresh Eggs (12pcs)', thumbnail: 'https://images.unsplash.com/photo-1582169505937-b9992bd01ed9?auto=format&fit=crop&w=80&q=80' }, quantity: 2, price: 96, total: 192 },
    ],
    deliveryAgent: 'Rajesh Kumar', notes: 'Ring the doorbell twice.',
    statusHistory: [{ status: 'pending', date: '2026-07-27T09:48:00Z' }, { status: 'confirmed', date: '2026-07-27T10:00:00Z' }, { status: 'packed', date: '2026-07-27T11:30:00Z' }],
    createdAt: '2026-07-27T09:48:00Z',
  },
  {
    _id: 'ord4', orderId: 'ORD-7839', status: 'outForDelivery', paymentStatus: 'pending', paymentMethod: 'COD',
    total: 950, subtotal: 900, deliveryFee: 50, discount: 0, tax: 0,
    user: { _id: 'c4', name: 'Vikram Singh', email: 'vikram.s@gmail.com', mobile: '9654321098' },
    deliveryAddress: { line1: '22, C-Scheme', line2: 'Near Birla Mandir', city: 'Jaipur', state: 'Rajasthan', pincode: '302001' },
    items: [
      { _id: 'oi10', product: { _id: 'p1', name: 'Alphonso Mango (1kg)', thumbnail: 'https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=80&q=80' }, quantity: 2, price: 450, total: 900 },
    ],
    deliveryAgent: 'Suresh Yadav', notes: '',
    statusHistory: [{ status: 'pending', date: '2026-07-27T09:12:00Z' }, { status: 'confirmed', date: '2026-07-27T09:30:00Z' }, { status: 'packed', date: '2026-07-27T10:00:00Z' }, { status: 'outForDelivery', date: '2026-07-27T11:00:00Z' }],
    createdAt: '2026-07-27T09:12:00Z',
  },
  {
    _id: 'ord5', orderId: 'ORD-7838', status: 'delivered', paymentStatus: 'paid', paymentMethod: 'Card',
    total: 4200, subtotal: 4000, deliveryFee: 0, discount: 200, tax: 400,
    user: { _id: 'c5', name: 'Meera Patel', email: 'meera.patel@gmail.com', mobile: '9512345678' },
    deliveryAddress: { line1: '301, Shivalik Tower', line2: 'SG Highway', city: 'Ahmedabad', state: 'Gujarat', pincode: '380015' },
    items: [
      { _id: 'oi11', product: { _id: 'p3', name: 'Basmati Rice (5kg)', thumbnail: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=80&q=80' }, quantity: 2, price: 825, total: 1650 },
      { _id: 'oi12', product: { _id: 'p7', name: 'Organic Honey (500g)', thumbnail: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=80&q=80' }, quantity: 2, price: 395, total: 790 },
      { _id: 'oi13', product: { _id: 'p6', name: 'Maggi Noodles (Pack of 8)', thumbnail: 'https://images.unsplash.com/photo-1612929633738-8fe44f7ec841?auto=format&fit=crop&w=80&q=80' }, quantity: 5, price: 120, total: 600 },
    ],
    deliveryAgent: 'Amit Sharma', notes: '',
    statusHistory: [{ status: 'pending', date: '2026-07-27T08:30:00Z' }, { status: 'confirmed', date: '2026-07-27T08:45:00Z' }, { status: 'packed', date: '2026-07-27T09:15:00Z' }, { status: 'outForDelivery', date: '2026-07-27T10:00:00Z' }, { status: 'delivered', date: '2026-07-27T11:30:00Z' }],
    createdAt: '2026-07-27T08:30:00Z',
  },
  {
    _id: 'ord6', orderId: 'ORD-7837', status: 'delivered', paymentStatus: 'paid', paymentMethod: 'UPI',
    total: 1100, subtotal: 1060, deliveryFee: 40, discount: 0, tax: 0,
    user: { _id: 'c6', name: 'Arjun Nair', email: 'arjun.nair@proton.me', mobile: '9487654321' },
    deliveryAddress: { line1: 'TC 14/2, Panampilly Nagar', line2: '', city: 'Kochi', state: 'Kerala', pincode: '682036' },
    items: [
      { _id: 'oi14', product: { _id: 'p1', name: 'Alphonso Mango (1kg)', thumbnail: 'https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=80&q=80' }, quantity: 1, price: 450, total: 450 },
      { _id: 'oi15', product: { _id: 'p4', name: 'Farm Fresh Eggs (12pcs)', thumbnail: 'https://images.unsplash.com/photo-1582169505937-b9992bd01ed9?auto=format&fit=crop&w=80&q=80' }, quantity: 3, price: 96, total: 288 },
    ],
    deliveryAgent: 'Vinod Kumar', notes: '',
    statusHistory: [{ status: 'pending', date: '2026-07-26T22:15:00Z' }, { status: 'confirmed', date: '2026-07-26T22:30:00Z' }, { status: 'packed', date: '2026-07-27T06:00:00Z' }, { status: 'outForDelivery', date: '2026-07-27T08:00:00Z' }, { status: 'delivered', date: '2026-07-27T09:30:00Z' }],
    createdAt: '2026-07-26T22:15:00Z',
  },
  {
    _id: 'ord7', orderId: 'ORD-7836', status: 'cancelled', paymentStatus: 'refunded', paymentMethod: 'Card',
    total: 2780, subtotal: 2700, deliveryFee: 0, discount: 0, tax: 80,
    user: { _id: 'c7', name: 'Sneha Gupta', email: 'sneha.g@hotmail.com', mobile: '9376543210' },
    deliveryAddress: { line1: '45, Gomti Nagar', line2: 'Sector 6', city: 'Lucknow', state: 'Uttar Pradesh', pincode: '226010' },
    items: [
      { _id: 'oi16', product: { _id: 'p8', name: 'Good Day Biscuits (600g)', thumbnail: 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?auto=format&fit=crop&w=80&q=80' }, quantity: 4, price: 165, total: 660 },
    ],
    deliveryAgent: null, notes: 'Customer requested cancellation.',
    cancelReason: 'Changed my mind about the order.',
    statusHistory: [{ status: 'pending', date: '2026-07-26T20:45:00Z' }, { status: 'cancelled', date: '2026-07-26T21:00:00Z' }],
    createdAt: '2026-07-26T20:45:00Z',
  },
];

export const MOCK_ORDER_PIPELINE = {
  pending: 12, confirmed: 8, packed: 5, outForDelivery: 3, delivered: 892, cancelled: 23,
};

/* ── Customer mock data ── */
export const MOCK_CUSTOMERS = [
  { _id: 'c1', name: 'Priya Sharma', email: 'priya.sharma@gmail.com', mobile: '9876543210', status: 'active', isBlocked: false, orderCount: 24, totalSpent: 18450, lastOrderAt: '2026-07-27T10:32:00Z', createdAt: '2025-11-05T09:00:00Z', city: 'Mumbai', addresses: [{ _id: 'a1', label: 'Home', line1: '402, Sea View Apartments', line2: 'Bandra West', city: 'Mumbai', state: 'Maharashtra', pincode: '400050', isDefault: true }, { _id: 'a2', label: 'Office', line1: '8th Floor, Indiabulls Finance Centre', line2: 'Lower Parel', city: 'Mumbai', state: 'Maharashtra', pincode: '400013', isDefault: false }] },
  { _id: 'c2', name: 'Rahul Verma', email: 'rahul.verma@outlook.com', mobile: '9823456789', status: 'active', isBlocked: false, orderCount: 18, totalSpent: 14200, lastOrderAt: '2026-07-27T10:15:00Z', createdAt: '2025-12-12T14:30:00Z', city: 'Delhi', addresses: [{ _id: 'a3', label: 'Home', line1: 'B-12, Green Park Extension', line2: '', city: 'New Delhi', state: 'Delhi', pincode: '110016', isDefault: true }] },
  { _id: 'c3', name: 'Anita Desai', email: 'anita.d@yahoo.com', mobile: '9734567890', status: 'active', isBlocked: false, orderCount: 31, totalSpent: 28900, lastOrderAt: '2026-07-27T09:48:00Z', createdAt: '2025-08-20T11:00:00Z', city: 'Pune', addresses: [{ _id: 'a4', label: 'Home', line1: '15, Koregaon Park', line2: 'Lane 7', city: 'Pune', state: 'Maharashtra', pincode: '411001', isDefault: true }] },
  { _id: 'c4', name: 'Vikram Singh', email: 'vikram.s@gmail.com', mobile: '9654321098', status: 'active', isBlocked: false, orderCount: 7, totalSpent: 5400, lastOrderAt: '2026-07-27T09:12:00Z', createdAt: '2026-03-15T08:00:00Z', city: 'Jaipur', addresses: [{ _id: 'a5', label: 'Home', line1: '22, C-Scheme', line2: 'Near Birla Mandir', city: 'Jaipur', state: 'Rajasthan', pincode: '302001', isDefault: true }] },
  { _id: 'c5', name: 'Meera Patel', email: 'meera.patel@gmail.com', mobile: '9512345678', status: 'active', isBlocked: false, orderCount: 42, totalSpent: 38700, lastOrderAt: '2026-07-27T08:30:00Z', createdAt: '2025-06-01T16:00:00Z', city: 'Ahmedabad', addresses: [{ _id: 'a6', label: 'Home', line1: '301, Shivalik Tower', line2: 'SG Highway', city: 'Ahmedabad', state: 'Gujarat', pincode: '380015', isDefault: true }, { _id: 'a7', label: 'Parents', line1: '9, Navrangpura', line2: '', city: 'Ahmedabad', state: 'Gujarat', pincode: '380009', isDefault: false }] },
  { _id: 'c6', name: 'Arjun Nair', email: 'arjun.nair@proton.me', mobile: '9487654321', status: 'active', isBlocked: false, orderCount: 15, totalSpent: 11800, lastOrderAt: '2026-07-26T22:15:00Z', createdAt: '2026-01-10T10:00:00Z', city: 'Kochi', addresses: [{ _id: 'a8', label: 'Home', line1: 'TC 14/2, Panampilly Nagar', line2: '', city: 'Kochi', state: 'Kerala', pincode: '682036', isDefault: true }] },
  { _id: 'c7', name: 'Sneha Gupta', email: 'sneha.g@hotmail.com', mobile: '9376543210', status: 'inactive', isBlocked: false, orderCount: 3, totalSpent: 2100, lastOrderAt: '2026-05-14T12:00:00Z', createdAt: '2026-04-22T09:30:00Z', city: 'Lucknow', addresses: [{ _id: 'a9', label: 'Home', line1: '45, Gomti Nagar', line2: 'Sector 6', city: 'Lucknow', state: 'Uttar Pradesh', pincode: '226010', isDefault: true }] },
  { _id: 'c8', name: 'Rohan Mehta', email: 'rohan.mehta@gmail.com', mobile: '9265432109', status: 'active', isBlocked: false, orderCount: 56, totalSpent: 52300, lastOrderAt: '2026-07-26T18:00:00Z', createdAt: '2025-03-10T07:00:00Z', city: 'Bangalore', addresses: [{ _id: 'a10', label: 'Home', line1: '204, Prestige Ozone', line2: 'Whitefield', city: 'Bangalore', state: 'Karnataka', pincode: '560066', isDefault: true }] },
  { _id: 'c9', name: 'Kavita Reddy', email: 'kavita.r@gmail.com', mobile: '9154321098', status: 'active', isBlocked: false, orderCount: 29, totalSpent: 24600, lastOrderAt: '2026-07-25T14:30:00Z', createdAt: '2025-09-18T13:00:00Z', city: 'Hyderabad', addresses: [{ _id: 'a11', label: 'Home', line1: 'Plot 18, Jubilee Hills', line2: '', city: 'Hyderabad', state: 'Telangana', pincode: '500033', isDefault: true }] },
  { _id: 'c10', name: 'Amit Joshi', email: 'amit.joshi@yahoo.com', mobile: '9043210987', status: 'pending', isBlocked: false, orderCount: 0, totalSpent: 0, lastOrderAt: null, createdAt: '2026-07-26T20:00:00Z', city: 'Nagpur', addresses: [] },
  { _id: 'c11', name: 'Deepa Krishnan', email: 'deepa.k@gmail.com', mobile: '8976543210', status: 'active', isBlocked: false, orderCount: 12, totalSpent: 9800, lastOrderAt: '2026-07-24T11:00:00Z', createdAt: '2026-02-05T15:00:00Z', city: 'Chennai', addresses: [{ _id: 'a12', label: 'Home', line1: '7, Adyar', line2: 'Near Iyengar Bakery', city: 'Chennai', state: 'Tamil Nadu', pincode: '600020', isDefault: true }] },
  { _id: 'c12', name: 'Sanjay Thakur', email: 'sanjay.t@outlook.com', mobile: '8865432109', status: 'active', isBlocked: false, orderCount: 8, totalSpent: 6200, lastOrderAt: '2026-07-22T09:00:00Z', createdAt: '2026-05-01T12:00:00Z', city: 'Chandigarh', addresses: [{ _id: 'a13', label: 'Home', line1: '1234, Sector 22', line2: '', city: 'Chandigarh', state: 'Chandigarh', pincode: '160022', isDefault: true }] },
  { _id: 'c13', name: 'Isha Banerjee', email: 'isha.b@gmail.com', mobile: '8754321098', status: 'inactive', isBlocked: true, orderCount: 2, totalSpent: 890, lastOrderAt: '2026-02-10T16:00:00Z', createdAt: '2025-12-28T08:00:00Z', city: 'Kolkata', addresses: [{ _id: 'a14', label: 'Home', line1: '12A, Salt Lake', line2: 'Sector V', city: 'Kolkata', state: 'West Bengal', pincode: '700091', isDefault: true }] },
  { _id: 'c14', name: 'Nikhil Agarwal', email: 'nikhil.a@gmail.com', mobile: '8643210987', status: 'active', isBlocked: false, orderCount: 19, totalSpent: 16400, lastOrderAt: '2026-07-26T07:30:00Z', createdAt: '2025-10-14T10:30:00Z', city: 'Indore', addresses: [{ _id: 'a15', label: 'Home', line1: '67, Vijay Nagar', line2: '', city: 'Indore', state: 'Madhya Pradesh', pincode: '452010', isDefault: true }] },
  { _id: 'c15', name: 'Pooja Iyer', email: 'pooja.iyer@gmail.com', mobile: '8532109876', status: 'active', isBlocked: false, orderCount: 35, totalSpent: 31200, lastOrderAt: '2026-07-27T06:00:00Z', createdAt: '2025-07-22T14:00:00Z', city: 'Coimbatore', addresses: [{ _id: 'a16', label: 'Home', line1: 'RS Puram, Cross Cut Road', line2: '', city: 'Coimbatore', state: 'Tamil Nadu', pincode: '641002', isDefault: true }] },
];

/* ── Order history per customer (keyed by customer _id) ── */
export const MOCK_CUSTOMER_ORDERS = {
  c1: [
    { _id: 'o1', orderId: 'ORD-7842', total: 2450, items: 4, status: 'pending', createdAt: '2026-07-27T10:32:00Z' },
    { _id: 'o2', orderId: 'ORD-7680', total: 1890, items: 3, status: 'delivered', createdAt: '2026-07-20T14:00:00Z' },
    { _id: 'o3', orderId: 'ORD-7412', total: 3200, items: 6, status: 'delivered', createdAt: '2026-07-12T09:00:00Z' },
  ],
  c2: [
    { _id: 'o4', orderId: 'ORD-7841', total: 1820, items: 2, status: 'confirmed', createdAt: '2026-07-27T10:15:00Z' },
    { _id: 'o5', orderId: 'ORD-7590', total: 2340, items: 5, status: 'delivered', createdAt: '2026-07-15T11:30:00Z' },
  ],
  c3: [
    { _id: 'o6', orderId: 'ORD-7840', total: 3640, items: 7, status: 'packed', createdAt: '2026-07-27T09:48:00Z' },
    { _id: 'o7', orderId: 'ORD-7700', total: 1560, items: 2, status: 'delivered', createdAt: '2026-07-22T08:00:00Z' },
    { _id: 'o8', orderId: 'ORD-7500', total: 4800, items: 9, status: 'delivered', createdAt: '2026-07-10T16:30:00Z' },
  ],
  c5: [
    { _id: 'o10', orderId: 'ORD-7838', total: 4200, items: 6, status: 'delivered', createdAt: '2026-07-27T08:30:00Z' },
    { _id: 'o11', orderId: 'ORD-7750', total: 2100, items: 3, status: 'delivered', createdAt: '2026-07-24T10:00:00Z' },
  ],
  c8: [
    { _id: 'o13', orderId: 'ORD-7835', total: 3400, items: 5, status: 'delivered', createdAt: '2026-07-26T18:00:00Z' },
    { _id: 'o14', orderId: 'ORD-7780', total: 1900, items: 2, status: 'delivered', createdAt: '2026-07-23T09:30:00Z' },
  ],
};

export let MOCK_DELIVERY_PARTNERS = [
  { _id: 'dp1', name: 'Rajesh Kumar', mobile: '9876000001', email: 'rajesh@groceryhub.com', status: 'active', vehicle: 'Bike', vehicleNumber: 'MH-04-AB-1234', rating: 4.8, totalDeliveries: 342, todayDeliveries: 7, totalEarnings: 58400, currentOrder: 'ORD-7842', createdAt: '2025-11-15T10:00:00Z', lastActiveAt: '2026-07-28T09:30:00Z' },
  { _id: 'dp2', name: 'Suresh Yadav', mobile: '9876000002', email: 'suresh@groceryhub.com', status: 'active', vehicle: 'Scooter', vehicleNumber: 'MH-04-CD-5678', rating: 4.5, totalDeliveries: 218, todayDeliveries: 4, totalEarnings: 37200, currentOrder: null, createdAt: '2025-12-01T10:00:00Z', lastActiveAt: '2026-07-28T08:45:00Z' },
  { _id: 'dp3', name: 'Amit Sharma', mobile: '9876000003', email: 'amit@groceryhub.com', status: 'pending', vehicle: 'Bike', vehicleNumber: 'MH-02-EF-9012', rating: 0, totalDeliveries: 0, todayDeliveries: 0, totalEarnings: 0, currentOrder: null, createdAt: '2026-07-25T10:00:00Z', lastActiveAt: null },
  { _id: 'dp4', name: 'Vinod Kumar', mobile: '9876000004', email: 'vinod@groceryhub.com', status: 'inactive', vehicle: 'Bicycle', vehicleNumber: 'N/A', rating: 3.9, totalDeliveries: 56, todayDeliveries: 0, totalEarnings: 9520, currentOrder: null, createdAt: '2026-01-10T10:00:00Z', lastActiveAt: '2026-07-20T14:00:00Z' },
  { _id: 'dp5', name: 'Pradeep Singh', mobile: '9876000005', email: 'pradeep@groceryhub.com', status: 'active', vehicle: 'Bike', vehicleNumber: 'MH-04-GH-3456', rating: 4.9, totalDeliveries: 512, todayDeliveries: 9, totalEarnings: 87200, currentOrder: 'ORD-7850', createdAt: '2025-08-20T10:00:00Z', lastActiveAt: '2026-07-28T10:00:00Z' },
  { _id: 'dp6', name: 'Manoj Patil', mobile: '9876000006', email: 'manoj@groceryhub.com', status: 'active', vehicle: 'Scooter', vehicleNumber: 'MH-04-IJ-7890', rating: 4.2, totalDeliveries: 145, todayDeliveries: 3, totalEarnings: 24700, currentOrder: null, createdAt: '2026-03-05T10:00:00Z', lastActiveAt: '2026-07-28T07:15:00Z' },
];

export let MOCK_DELIVERY_SETTINGS = {
  deliveryCharge: 40,
  deliveryRadius: 15,
  minOrderAmount: 200,
  freeDeliveryLimit: 500,
  estimatedDeliveryTime: '45-60 mins',
  timeSlots: [
    { id: '1', label: '09:00 AM - 12:00 PM', isActive: true },
    { id: '2', label: '12:00 PM - 03:00 PM', isActive: true },
    { id: '3', label: '03:00 PM - 06:00 PM', isActive: true },
    { id: '4', label: '06:00 PM - 09:00 PM', isActive: true }
  ]
};

/**
 * Mock route matcher — returns mock data if the endpoint matches, otherwise null.
 */
export function getMockResponse(endpoint, method = 'GET', body = null) {
  const generateId = () => Math.random().toString(36).substr(2, 9);
  const now = new Date().toISOString();

  // ── Auth ──
  if (endpoint.includes('/auth/me')) {
    return { data: { user: MOCK_USER } };
  }
  if (endpoint.includes('/auth/login')) {
    return { data: { user: MOCK_USER, token: 'mock-token-123' } };
  }

  // ── Settings ──
  if (endpoint.includes('/settings/delivery')) {
    if (method === 'PUT') {
      MOCK_DELIVERY_SETTINGS = { ...MOCK_DELIVERY_SETTINGS, ...body };
      return { data: MOCK_DELIVERY_SETTINGS };
    }
    return { data: MOCK_DELIVERY_SETTINGS };
  }

  // ── Dashboard ──
  if (endpoint.includes('/orders/stats')) {
    return { data: MOCK_ORDER_STATS };
  }
  if (endpoint.includes('/reports/sales/trend')) {
    return { data: MOCK_SALES_TREND };
  }
  if (endpoint.includes('/reports/categories')) {
    let rows = MOCK_ORDER_STATS.categoryBreakdown;
    try {
      const qs = endpoint.split('?')[1];
      if (qs) {
        const limit = parseInt(new URLSearchParams(qs).get('limit'), 10);
        if (limit && !isNaN(limit)) rows = rows.slice(0, limit);
      }
    } catch (e) {}
    return { data: rows };
  }
  if (endpoint.includes('/reports/products')) {
    let rows = MOCK_TOP_PRODUCTS.rows;
    try {
      const qs = endpoint.split('?')[1];
      if (qs) {
        const limit = parseInt(new URLSearchParams(qs).get('limit'), 10);
        if (limit && !isNaN(limit)) rows = rows.slice(0, limit);
      }
    } catch (e) {}
    return { data: { rows } };
  }

  // ── Categories ──
  if (endpoint.match(/\/categories\/[^/?]+$/) && !endpoint.includes('?')) {
    const id = endpoint.split('/categories/')[1];
    if (method === 'PUT') {
       const idx = MOCK_CATEGORIES.findIndex(c => c._id === id);
       if (idx === -1) return { error: 'Category not found', status: 404 };
       MOCK_CATEGORIES[idx] = { ...MOCK_CATEGORIES[idx], ...body, updatedAt: now };
       return { data: MOCK_CATEGORIES[idx] };
    }
    if (method === 'DELETE') {
       const idx = MOCK_CATEGORIES.findIndex(c => c._id === id);
       if (idx !== -1) MOCK_CATEGORIES.splice(idx, 1);
       return { data: { success: true } };
    }
    const cat = MOCK_CATEGORIES.find(c => c._id === id);
    if (cat) return { data: cat };
  }
  if (endpoint.includes('/categories')) {
    if (method === 'POST') {
       const newCat = { _id: 'cat_' + generateId(), ...body, productCount: 0, createdAt: now };
       MOCK_CATEGORIES.push(newCat);
       return { data: newCat };
    }
    return { data: MOCK_CATEGORIES };
  }

  // ── Brands ──
  if (endpoint.match(/\/brands\/[^/?]+$/) && !endpoint.includes('active')) {
    const id = endpoint.split('/brands/')[1];
    if (method === 'PUT') {
       const idx = MOCK_BRANDS.findIndex(b => b._id === id);
       if (idx === -1) return { error: 'Brand not found', status: 404 };
       MOCK_BRANDS[idx] = { ...MOCK_BRANDS[idx], ...body, updatedAt: now };
       return { data: MOCK_BRANDS[idx] };
    }
    if (method === 'DELETE') {
       const idx = MOCK_BRANDS.findIndex(b => b._id === id);
       if (idx !== -1) MOCK_BRANDS.splice(idx, 1);
       return { data: { success: true } };
    }
    const br = MOCK_BRANDS.find(b => b._id === id);
    if (br) return { data: br };
  }
  if (endpoint.includes('/brands')) {
    if (method === 'POST') {
       const newBrand = { _id: 'br_' + generateId(), ...body, productCount: 0, createdAt: now };
       MOCK_BRANDS.push(newBrand);
       return { data: newBrand };
    }
    const active = endpoint.includes('/active');
    const data = active ? MOCK_BRANDS.filter(b => b.isActive) : MOCK_BRANDS;
    return { data };
  }

  // ── Products ──
  if (endpoint.includes('/products/admin/low-stock')) {
    return { data: MOCK_PRODUCTS.filter(p => p.stock > 0 && p.stock <= p.lowStockThreshold) };
  }
  if (endpoint.includes('/products/admin/out-of-stock')) {
    return { data: MOCK_PRODUCTS.filter(p => p.stock === 0) };
  }
  if (endpoint.includes('/products/admin/all')) {
    let data = [...MOCK_PRODUCTS];
    try {
      const qs = endpoint.split('?')[1];
      if (qs) {
        const params = new URLSearchParams(qs);
        const search = params.get('search');
        if (search) {
          const s = search.toLowerCase();
          data = data.filter(p => p.name.toLowerCase().includes(s) || (p.sku && p.sku.toLowerCase().includes(s)));
        }
      }
    } catch (e) {}
    return { data, meta: { totalItems: data.length, currentPage: 1, totalPages: 1, limit: 15 } };
  }
  if (endpoint.match(/\/products\/[^/?]+$/) && !endpoint.includes('admin')) {
    const id = endpoint.split('/products/')[1];
    if (method === 'PUT') {
       const idx = MOCK_PRODUCTS.findIndex(p => p._id === id);
       if (idx === -1) return { error: 'Product not found', status: 404 };
       MOCK_PRODUCTS[idx] = { ...MOCK_PRODUCTS[idx], ...body, updatedAt: now };
       return { data: MOCK_PRODUCTS[idx] };
    }
    if (method === 'DELETE') {
       const idx = MOCK_PRODUCTS.findIndex(p => p._id === id);
       if (idx !== -1) MOCK_PRODUCTS.splice(idx, 1);
       return { data: { success: true } };
    }
    const prod = MOCK_PRODUCTS.find(p => p._id === id);
    if (prod) return { data: prod };
  }
  if (endpoint.includes('/products/admin/bulk-import') && method === 'POST') {
     if (body && body._isCsv) {
        const rows = body.text.split('\n').map(r => r.trim()).filter(Boolean);
        let added = 0;
        for (let i = 1; i < rows.length; i++) {
           const cols = rows[i].split(',').map(c => c.trim().replace(/^"|"$/g, ''));
           if (cols.length >= 2) {
              const newProd = {
                 _id: 'p_' + generateId(),
                 sku: cols[0] || '',
                 name: cols[1] || '',
                 price: Number(cols[2]) || 0,
                 mrp: Number(cols[3]) || 0,
                 stock: Number(cols[4]) || 0,
                 category: { name: cols[5] || 'Uncategorized' },
                 brand: { name: cols[6] || '' },
                 gstRate: Number(cols[7]) || 0,
                 barcode: cols[8] || '',
                 isActive: true,
                 createdAt: now
              };
              MOCK_PRODUCTS.push(newProd);
              added++;
           }
        }
        return { data: { success: true, count: added } };
     }
  }

  if (endpoint.includes('/products/admin/bulk-stock') && method === 'POST') {
     if (body && body._isCsv) {
        const rows = body.text.split('\n').map(r => r.trim()).filter(Boolean);
        let updated = 0;
        for (let i = 1; i < rows.length; i++) {
           const cols = rows[i].split(',').map(c => c.trim().replace(/^"|"$/g, ''));
           if (cols.length >= 5) {
              const sku = cols[0];
              const stock = Number(cols[4]);
              if (sku && !isNaN(stock)) {
                 const prod = MOCK_PRODUCTS.find(p => p.sku === sku);
                 if (prod) {
                    prod.stock = stock;
                    updated++;
                 }
              }
           }
        }
        return { data: { success: true, count: updated } };
     }
  }

  if (endpoint.endsWith('/products') && method === 'POST') {
     const newProd = { _id: 'p_' + generateId(), ...body, createdAt: now };
     MOCK_PRODUCTS.push(newProd);
     return { data: newProd };
  }

  // ── Inventory ──
  if (endpoint.includes('/inventory/logs')) {
    let data = [...MOCK_INVENTORY_LOGS];
    try {
      const qs = endpoint.split('?')[1];
      if (qs) {
        const params = new URLSearchParams(qs);
        const type = params.get('type');
        if (type) data = data.filter(l => l.type === type);
      }
    } catch (e) {}
    return { data, meta: { totalItems: data.length, currentPage: 1, totalPages: 1 } };
  }
  if (endpoint.includes('/inventory/') && (endpoint.includes('stock-in') || endpoint.includes('purchase') || endpoint.includes('stock-out') || endpoint.includes('damage') || endpoint.includes('adjustment'))) {
     if (method === 'POST' || method === 'PUT') {
       const type = endpoint.split('/inventory/')[1];
       const prodIdx = MOCK_PRODUCTS.findIndex(p => p._id === body.productId);
       
       if (prodIdx !== -1) {
         let qty = body.quantity || 0;
         if (type === 'adjustment') qty = body.delta || 0;
         
         const isSubtract = type === 'stock-out' || type === 'damage' || (type === 'adjustment' && qty < 0);
         const isAdd = type === 'stock-in' || type === 'purchase' || (type === 'adjustment' && qty > 0);
         
         const prevStock = MOCK_PRODUCTS[prodIdx].stock;
         if (isSubtract) {
           MOCK_PRODUCTS[prodIdx].stock -= Math.abs(qty);
         } else if (isAdd) {
           MOCK_PRODUCTS[prodIdx].stock += Math.abs(qty);
         }

         // Create log
         MOCK_INVENTORY_LOGS.unshift({
           _id: 'log_' + generateId(),
           type: type === 'stock-in' ? 'stockIn' : type === 'stock-out' ? 'stockOut' : type,
           product: { name: MOCK_PRODUCTS[prodIdx].name, sku: MOCK_PRODUCTS[prodIdx].sku },
           quantity: Math.abs(qty),
           previousStock: prevStock,
           newStock: MOCK_PRODUCTS[prodIdx].stock,
           reason: body.reason || '',
           reference: body.reference || '',
           createdAt: now
         });
         
         // Create batch if purchase/stock-in
         if (isAdd && body.batchNumber) {
            MOCK_INVENTORY_BATCHES.unshift({
               _id: 'batch_' + generateId(),
               product: { name: MOCK_PRODUCTS[prodIdx].name, sku: MOCK_PRODUCTS[prodIdx].sku },
               batchNumber: body.batchNumber,
               initialQuantity: Math.abs(qty),
               availableQuantity: Math.abs(qty),
               expiryDate: body.expiryDate || new Date(Date.now() + 180*86400000).toISOString(),
               warehouse: 'Main Warehouse',
               createdAt: now
            });
         }
       }
       return { data: { success: true } };
     }
  }
  if (endpoint.includes('/inventory/batches')) {
    return { data: MOCK_INVENTORY_BATCHES };
  }
  if (endpoint.includes('/inventory/expiring')) {
    let days = 30;
    try {
      const qs = endpoint.split('?')[1];
      if (qs) days = parseInt(new URLSearchParams(qs).get('days'), 10) || 30;
    } catch (e) {}
    const cutoff = new Date(Date.now() + days * 86400000);
    const data = MOCK_INVENTORY_BATCHES.filter(b => new Date(b.expiryDate) <= cutoff && b.availableQuantity > 0);
    return { data };
  }

  // ── Orders ──
  if (endpoint.match(/\/orders\/[^/?]+$/) && !endpoint.includes('status') && !endpoint.includes('packing') && !endpoint.includes('cancel') && !endpoint.includes('delivery') && !endpoint.includes('revert')) {
    const id = endpoint.split('/orders/')[1];
    if (method === 'PUT' || method === 'PATCH') {
       const idx = MOCK_ORDERS.findIndex(o => o._id === id || o.orderId === id);
       if (idx === -1) return { error: 'Order not found', status: 404 };
       MOCK_ORDERS[idx] = { ...MOCK_ORDERS[idx], ...body, updatedAt: now };
       return { data: MOCK_ORDERS[idx] };
    }
    let order = MOCK_ORDERS.find(o => o._id === id);
    
    // Fallback: If it's a customer order ID like 'o1', try to find the matching full order
    if (!order) {
      let custOrder;
      Object.values(MOCK_CUSTOMER_ORDERS).forEach(orders => {
        const match = orders.find(o => o._id === id);
        if (match) custOrder = match;
      });
      
      if (custOrder) {
        order = MOCK_ORDERS.find(o => o.orderId === custOrder.orderId);
        
        // If it still doesn't exist in our limited mock data, generate a generic one so the page doesn't crash
        if (!order) {
           order = {
             _id: id,
             orderId: custOrder.orderId,
             status: custOrder.status,
             paymentStatus: 'paid',
             paymentMethod: 'UPI',
             total: custOrder.total,
             subtotal: custOrder.total,
             deliveryFee: 0, discount: 0, tax: 0,
             user: MOCK_CUSTOMERS.find(c => c._id === Object.keys(MOCK_CUSTOMER_ORDERS).find(k => MOCK_CUSTOMER_ORDERS[k].some(co => co._id === id))) || { name: 'Customer' },
             deliveryAddress: { line1: 'Mock Address', city: 'City' },
             items: [ { _id: 'mock1', product: { _id: 'p1', name: 'Mock Product', thumbnail: 'https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=80&q=80' }, quantity: 1, price: custOrder.total, total: custOrder.total } ],
             createdAt: custOrder.createdAt,
             statusHistory: [{ status: 'pending', date: custOrder.createdAt }]
           };
        }
      }
    }
    
    if (order) return { data: { ...order } };
  }
  if (endpoint.includes('/orders/') && (endpoint.includes('status') || endpoint.includes('cancel') || endpoint.includes('delivery') || endpoint.includes('revert'))) {
     const id = endpoint.split('/orders/')[1].split('/')[0];
     const idx = MOCK_ORDERS.findIndex(o => o._id === id || o.orderId === id);
     if (idx !== -1) {
       if (body && body.status) {
         MOCK_ORDERS[idx].status = body.status;
         if (!MOCK_ORDERS[idx].statusHistory) MOCK_ORDERS[idx].statusHistory = [];
         MOCK_ORDERS[idx].statusHistory.push({ status: body.status, date: new Date().toISOString() });
       }
       if (endpoint.includes('cancel')) {
         MOCK_ORDERS[idx].status = 'cancelled';
         if (!MOCK_ORDERS[idx].statusHistory) MOCK_ORDERS[idx].statusHistory = [];
         MOCK_ORDERS[idx].statusHistory.push({ status: 'cancelled', date: new Date().toISOString(), note: body?.reason });
       }
       if (body && body.deliveryAgent) {
           MOCK_ORDERS[idx].deliveryAgent = { name: body.deliveryAgent, phone: '9876543210', id: 'dp1' };
       }
       return { data: { ...MOCK_ORDERS[idx] } };
     }
  }
  if (endpoint.includes('/orders/pipeline')) {
    return { data: MOCK_ORDER_PIPELINE };
  }
  if (endpoint.includes('/orders') && !endpoint.includes('/stats') && !endpoint.includes('/reports/')) {
    let data = [...MOCK_ORDERS];
    try {
      const qs = endpoint.split('?')[1];
      if (qs) {
        const params = new URLSearchParams(qs);
        const status = params.get('status');
        if (status) data = data.filter(o => o.status === status);
        const search = params.get('search');
        if (search) data = data.filter(o => o.orderId.toLowerCase().includes(search.toLowerCase()));
      }
    } catch (e) {}
    return { data, meta: { totalItems: data.length, currentPage: 1, totalPages: 1, limit: 15 } };
  }

  // ── Delivery Partners ──
  if (endpoint.includes('/users/delivery-partners')) {
    if (endpoint.includes('toggle-active')) {
      const id = endpoint.split('/users/delivery-partners/')[1].split('/')[0];
      const idx = MOCK_DELIVERY_PARTNERS.findIndex(p => p._id === id);
      if (idx !== -1) {
        MOCK_DELIVERY_PARTNERS[idx].status = MOCK_DELIVERY_PARTNERS[idx].status === 'active' ? 'inactive' : 'active';
      }
      return { data: { success: true } };
    }
    if (method === 'POST') {
      MOCK_DELIVERY_PARTNERS.push({
        _id: 'dp' + generateId(),
        name: body.name,
        email: body.email,
        mobile: body.mobile,
        status: 'active',
        createdAt: new Date().toISOString()
      });
      return { data: { success: true } };
    }
    let data = [...MOCK_DELIVERY_PARTNERS];
    try {
      const qs = endpoint.split('?')[1];
      if (qs) {
        const search = new URLSearchParams(qs).get('search');
        if (search) {
          const s = search.toLowerCase();
          data = data.filter(p => p.name.toLowerCase().includes(s) || (p.email && p.email.toLowerCase().includes(s)));
        }
      }
    } catch(e) {}
    return { data, meta: { totalItems: data.length, currentPage: 1, totalPages: 1, limit: 20 } };
  }

  if (endpoint.match(/\/users\/customers\/[^/?]+$/)) {
    const id = endpoint.split('/users/customers/')[1];
    const cust = MOCK_CUSTOMERS.find(c => c._id === id);
    if (cust) return { data: cust };
  }

  if (endpoint.includes('/users/customers')) {
    let data = MOCK_CUSTOMERS;
    try {
      const qs = endpoint.split('?')[1];
      if (qs) {
        const params = new URLSearchParams(qs);
        const search = params.get('search');
        if (search) {
          const s = search.toLowerCase();
          data = MOCK_CUSTOMERS.filter(c => 
            c.name?.toLowerCase().includes(s) || 
            c.email?.toLowerCase().includes(s) || 
            c.city?.toLowerCase().includes(s)
          );
        }
      }
    } catch (e) {}

    return {
      data,
      meta: { totalItems: data.length, currentPage: 1, totalPages: 1, limit: 20 },
    };
  }
  
  // ── Upload ──
  if (endpoint.includes('/upload')) {
     return { data: [{ url: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80' }] };
  }

  // ── Reports: Sales ──
  if (endpoint.includes('/reports/sales') && !endpoint.includes('trend')) {
    const qs = endpoint.split('?')[1] || '';
    const params = new URLSearchParams(qs);
    const period = params.get('period') || 'daily';
    let rows;
    const from = params.get('from');
    const to = params.get('to');
    
    if (period === 'yearly') {
      rows = [
        { period: '2024', revenue: 6842000, orders: 3420, itemsSold: 14200 },
        { period: '2025', revenue: 8215000, orders: 4580, itemsSold: 19400 },
        { period: '2026', revenue: 5420000, orders: 2870, itemsSold: 12100 },
      ];
    } else if (period === 'monthly') {
      rows = [
        { period: 'Jan 2026', revenue: 720000, orders: 384, itemsSold: 1620 },
        { period: 'Feb 2026', revenue: 685000, orders: 358, itemsSold: 1490 },
        { period: 'Mar 2026', revenue: 810000, orders: 425, itemsSold: 1780 },
        { period: 'Apr 2026', revenue: 765000, orders: 401, itemsSold: 1680 },
        { period: 'May 2026', revenue: 892000, orders: 468, itemsSold: 1960 },
        { period: 'Jun 2026', revenue: 940000, orders: 495, itemsSold: 2080 },
        { period: 'Jul 2026', revenue: 608000, orders: 339, itemsSold: 1490 },
      ];
    } else {
      rows = [
        { period: '2026-07-21', revenue: 28400, orders: 32, itemsSold: 128 },
        { period: '2026-07-22', revenue: 34200, orders: 41, itemsSold: 164 },
        { period: '2026-07-23', revenue: 31800, orders: 37, itemsSold: 148 },
        { period: '2026-07-24', revenue: 42500, orders: 52, itemsSold: 208 },
        { period: '2026-07-25', revenue: 38900, orders: 45, itemsSold: 180 },
        { period: '2026-07-26', revenue: 45600, orders: 54, itemsSold: 216 },
        { period: '2026-07-27', revenue: 41200, orders: 47, itemsSold: 188 },
        { period: '2026-07-28', revenue: 36800, orders: 43, itemsSold: 172 },
        { period: '2026-07-29', revenue: 48200, orders: 56, itemsSold: 224 },
        { period: '2026-07-30', revenue: 39500, orders: 46, itemsSold: 184 },
      ];
      
      if (from) rows = rows.filter(r => r.period >= from);
      if (to) rows = rows.filter(r => r.period <= to);
    }
    
    const totals = {
      revenue: rows.reduce((s, r) => s + r.revenue, 0),
      orders: rows.reduce((s, r) => s + r.orders, 0),
      itemsSold: rows.reduce((s, r) => s + r.itemsSold, 0),
    };
    totals.avgOrderValue = Math.round(totals.revenue / (totals.orders || 1));
    return { data: { rows, totals } };
  }

  // ── Reports: Orders (status counts) ──
  if (endpoint.includes('/reports/orders') && !endpoint.includes('/orders/')) {
    return { data: { total: 1042, counts: { pending: 12, confirmed: 8, packed: 5, readyForDispatch: 3, outForDelivery: 7, delivered: 892, cancelled: 67, returned: 28, refunded: 20 } } };
  }

  // ── Reports: Customers ──
  if (endpoint.includes('/reports/customers') && !endpoint.includes('/users')) {
    return { data: { newCustomers: 126, totalCustomers: 3842, activeCustomers: 2890, repeatBuyers: 1456, avgOrdersPerCustomer: 4.2, topCities: [{ city: 'Mumbai', count: 890 }, { city: 'Delhi', count: 645 }, { city: 'Bangalore', count: 520 }, { city: 'Pune', count: 412 }, { city: 'Hyderabad', count: 375 }] } };
  }

  // ── Reports: Inventory ──
  if (endpoint.includes('/reports/inventory') && !endpoint.includes('/inventory/')) {
    return {
      data: {
        lowStockCount: 7, outOfStockCount: 2, totalSKUs: 450, healthyStockCount: 441,
        lowStock: [
          { _id: 'p4', name: 'Farm Fresh Eggs (12pcs)', stock: 3, threshold: 10 },
          { _id: 'p7', name: 'Organic Honey (500g)', stock: 5, threshold: 10 },
          { _id: 'p_a', name: 'Dragon Fruit', stock: 4, threshold: 12 },
          { _id: 'p_b', name: 'Greek Yogurt', stock: 6, threshold: 20 },
          { _id: 'p_c', name: 'Almond Milk', stock: 2, threshold: 10 },
          { _id: 'p_d', name: 'Quinoa', stock: 7, threshold: 15 },
          { _id: 'p_e', name: 'Avocado', stock: 1, threshold: 8 },
        ],
        outOfStock: [
          { _id: 'p5', name: 'Amul Paneer (200g)' },
          { _id: 'p_f', name: 'Imported Cheese (Cheddar)' },
        ],
      },
    };
  }

  // ── Reports: Coupons ──
  if (endpoint.includes('/reports/coupons') && !endpoint.includes('/coupons')) {
    return {
      data: {
        rows: [
          { code: 'WELCOME50', timesUsed: 342, totalDiscount: 17100, revenueInfluenced: 128400 },
          { code: 'SUMMER20', timesUsed: 218, totalDiscount: 43600, revenueInfluenced: 196200 },
          { code: 'FRESH10', timesUsed: 156, totalDiscount: 12480, revenueInfluenced: 89400 },
          { code: 'BULK30', timesUsed: 89, totalDiscount: 26700, revenueInfluenced: 156300 },
          { code: 'FIRST100', timesUsed: 67, totalDiscount: 6700, revenueInfluenced: 42100 },
          { code: 'DIWALI25', timesUsed: 445, totalDiscount: 111250, revenueInfluenced: 534000 },
        ],
      },
    };
  }

  // ── Reports: Tax ──
  if (endpoint.includes('/reports/tax')) {
    return {
      data: {
        taxTracked: false,
        grossTotal: 5420000,
        rows: [
          { period: 'Jan 2026', orders: 384, grossCollected: 720000 },
          { period: 'Feb 2026', orders: 358, grossCollected: 685000 },
          { period: 'Mar 2026', orders: 425, grossCollected: 810000 },
          { period: 'Apr 2026', orders: 401, grossCollected: 765000 },
          { period: 'May 2026', orders: 468, grossCollected: 892000 },
          { period: 'Jun 2026', orders: 495, grossCollected: 940000 },
          { period: 'Jul 2026', orders: 339, grossCollected: 608000 },
        ],
      },
    };
  }

  // ── Roles ──
  if (endpoint.includes('/roles/matrix')) {
    return {
      data: {
        modules: ['products', 'categories', 'brands', 'orders', 'customers', 'inventory', 'coupons', 'offers', 'reviews', 'reports', 'settings', 'roles'],
        actions: ['create', 'read', 'update', 'delete'],
      },
    };
  }
  if (endpoint.match(/\/roles\/[^/?]+$/) && !endpoint.includes('matrix') && !endpoint.includes('assign')) {
    const id = endpoint.split('/roles/')[1];
    if (method === 'PUT') {
      const idx = MOCK_ROLES.findIndex((r) => r._id === id);
      if (idx === -1) return { error: 'Role not found', status: 404 };
      MOCK_ROLES[idx] = { ...MOCK_ROLES[idx], ...body, updatedAt: now };
      return { data: MOCK_ROLES[idx] };
    }
    if (method === 'DELETE') {
      const idx = MOCK_ROLES.findIndex((r) => r._id === id);
      if (idx !== -1) MOCK_ROLES.splice(idx, 1);
      return { data: { success: true } };
    }
    const role = MOCK_ROLES.find((r) => r._id === id);
    if (role) return { data: role };
  }
  if (endpoint.includes('/roles/assign') && method === 'POST') {
    return { data: { success: true } };
  }
  if (endpoint.includes('/roles') && !endpoint.includes('matrix') && !endpoint.includes('assign')) {
    if (method === 'POST') {
      const newRole = { _id: 'role_' + generateId(), ...body, isSystem: false, isSuperAdmin: false, createdAt: now };
      MOCK_ROLES.push(newRole);
      return { data: newRole };
    }
    return { data: MOCK_ROLES };
  }

  // ── Audit ──
  if (endpoint.includes('/audit')) {
    let data = [...MOCK_AUDIT_LOGS];
    try {
      const qs = endpoint.split('?')[1];
      if (qs) {
        const params = new URLSearchParams(qs);
        const mod = params.get('module');
        const act = params.get('action');
        const actor = params.get('actor');
        if (mod) data = data.filter((l) => l.module?.toLowerCase().includes(mod.toLowerCase()));
        if (act) data = data.filter((l) => l.action === act);
        if (actor) data = data.filter((l) => l.actorId === actor || l.actorName?.toLowerCase().includes(actor.toLowerCase()));
      }
    } catch (e) {}
    const page = 1, limit = 25;
    return { data, meta: { totalItems: data.length, currentPage: page, totalPages: Math.ceil(data.length / limit) } };
  }

  // ── Settings ──
  if (endpoint.includes('/settings/slots')) {
    const slotId = endpoint.match(/\/slots\/([^/?]+)/)?.[1];
    if (slotId && method === 'PUT') {
      const idx = MOCK_SETTINGS.deliverySlots.findIndex((s) => s._id === slotId);
      if (idx !== -1) MOCK_SETTINGS.deliverySlots[idx] = { ...MOCK_SETTINGS.deliverySlots[idx], ...body };
      return { data: MOCK_SETTINGS };
    }
    if (slotId && method === 'DELETE') {
      MOCK_SETTINGS.deliverySlots = MOCK_SETTINGS.deliverySlots.filter((s) => s._id !== slotId);
      return { data: MOCK_SETTINGS };
    }
    if (method === 'POST') {
      MOCK_SETTINGS.deliverySlots.push({ _id: 'slot_' + generateId(), ...body });
      return { data: MOCK_SETTINGS };
    }
  }
  if (endpoint.includes('/settings')) {
    if (method === 'PUT') {
      Object.assign(MOCK_SETTINGS, body);
      return { data: MOCK_SETTINGS };
    }
    return { data: MOCK_SETTINGS };
  }

  return null;
}

/* ──────────────────────────────────────────────────────────
   MOCK DATA: Roles
   ────────────────────────────────────────────────────────── */
export let MOCK_ROLES = [
  {
    _id: 'role_superadmin', name: 'Super Admin', description: 'Full unrestricted access to everything', isSystem: true, isSuperAdmin: true,
    permissions: [], createdAt: '2025-01-01T00:00:00Z',
  },
  {
    _id: 'role_manager', name: 'Store Manager', description: 'Manages products, orders, customers, and inventory', isSystem: true, isSuperAdmin: false,
    permissions: [
      { module: 'products', actions: ['create', 'read', 'update', 'delete'] },
      { module: 'categories', actions: ['create', 'read', 'update'] },
      { module: 'brands', actions: ['create', 'read', 'update'] },
      { module: 'orders', actions: ['read', 'update'] },
      { module: 'customers', actions: ['read', 'update'] },
      { module: 'inventory', actions: ['create', 'read', 'update'] },
      { module: 'coupons', actions: ['create', 'read', 'update', 'delete'] },
      { module: 'offers', actions: ['create', 'read', 'update', 'delete'] },
      { module: 'reviews', actions: ['read', 'update', 'delete'] },
      { module: 'reports', actions: ['read'] },
    ],
    createdAt: '2025-01-01T00:00:00Z',
  },
  {
    _id: 'role_warehouse', name: 'Warehouse Staff', description: 'Inventory and order packing only', isSystem: false, isSuperAdmin: false,
    permissions: [
      { module: 'products', actions: ['read'] },
      { module: 'orders', actions: ['read', 'update'] },
      { module: 'inventory', actions: ['create', 'read', 'update'] },
    ],
    createdAt: '2025-06-15T10:00:00Z',
  },
  {
    _id: 'role_support', name: 'Customer Support', description: 'Handle customer queries and reviews', isSystem: false, isSuperAdmin: false,
    permissions: [
      { module: 'orders', actions: ['read'] },
      { module: 'customers', actions: ['read'] },
      { module: 'reviews', actions: ['read', 'update'] },
    ],
    createdAt: '2025-09-20T14:00:00Z',
  },
];

/* ──────────────────────────────────────────────────────────
   MOCK DATA: Audit Logs
   ────────────────────────────────────────────────────────── */
export const MOCK_AUDIT_LOGS = [
  { _id: 'aud1', action: 'create', module: 'products', targetId: 'p1', actorId: 'u1', actorName: 'Admin User', ip: '192.168.1.10', description: 'Created product "Alphonso Mango (1kg)"', before: null, after: { name: 'Alphonso Mango (1kg)', price: 450, stock: 50 }, createdAt: '2026-07-30T09:15:00Z' },
  { _id: 'aud2', action: 'update', module: 'products', targetId: 'p2', actorId: 'u1', actorName: 'Admin User', ip: '192.168.1.10', description: 'Updated price for "Amul Butter (500g)"', before: { price: 260 }, after: { price: 280 }, createdAt: '2026-07-30T08:42:00Z' },
  { _id: 'aud3', action: 'update', module: 'orders', targetId: 'ord1', actorId: 'u1', actorName: 'Admin User', ip: '192.168.1.10', description: 'Changed status of ORD-7842 to confirmed', before: { status: 'pending' }, after: { status: 'confirmed' }, createdAt: '2026-07-30T08:30:00Z' },
  { _id: 'aud4', action: 'create', module: 'coupons', targetId: 'cpn_1', actorId: 'u1', actorName: 'Admin User', ip: '192.168.1.10', description: 'Created coupon "SUMMER20"', before: null, after: { code: 'SUMMER20', discount: 20, type: 'percentage' }, createdAt: '2026-07-29T16:20:00Z' },
  { _id: 'aud5', action: 'delete', module: 'products', targetId: 'p_old', actorId: 'u1', actorName: 'Admin User', ip: '192.168.1.10', description: 'Deleted product "Expired Yogurt (200g)"', before: { name: 'Expired Yogurt (200g)', price: 45 }, after: null, createdAt: '2026-07-29T14:50:00Z' },
  { _id: 'aud6', action: 'update', module: 'settings', targetId: 'settings', actorId: 'u1', actorName: 'Admin User', ip: '192.168.1.10', description: 'Updated delivery charge from ₹30 to ₹40', before: { deliveryCharge: 30 }, after: { deliveryCharge: 40 }, createdAt: '2026-07-29T11:00:00Z' },
  { _id: 'aud7', action: 'create', module: 'categories', targetId: 'cat8', actorId: 'u1', actorName: 'Admin User', ip: '192.168.1.10', description: 'Created category "Masala & Spices"', before: null, after: { name: 'Masala & Spices' }, createdAt: '2026-07-28T17:30:00Z' },
  { _id: 'aud8', action: 'update', module: 'inventory', targetId: 'p1', actorId: 'u2', actorName: 'Warehouse Staff', ip: '192.168.1.25', description: 'Stock-in 50 units of "Alphonso Mango"', before: { stock: 0 }, after: { stock: 50 }, createdAt: '2026-07-28T08:00:00Z' },
  { _id: 'aud9', action: 'update', module: 'customers', targetId: 'c13', actorId: 'u1', actorName: 'Admin User', ip: '192.168.1.10', description: 'Blocked customer "Isha Banerjee" — suspicious activity', before: { isBlocked: false }, after: { isBlocked: true }, createdAt: '2026-07-27T15:45:00Z' },
  { _id: 'aud10', action: 'create', module: 'roles', targetId: 'role_warehouse', actorId: 'u1', actorName: 'Admin User', ip: '192.168.1.10', description: 'Created role "Warehouse Staff"', before: null, after: { name: 'Warehouse Staff' }, createdAt: '2026-07-27T10:00:00Z' },
  { _id: 'aud11', action: 'update', module: 'orders', targetId: 'ord5', actorId: 'u2', actorName: 'Warehouse Staff', ip: '192.168.1.25', description: 'Marked ORD-7838 as delivered', before: { status: 'outForDelivery' }, after: { status: 'delivered' }, createdAt: '2026-07-27T11:30:00Z' },
  { _id: 'aud12', action: 'delete', module: 'coupons', targetId: 'cpn_old', actorId: 'u1', actorName: 'Admin User', ip: '192.168.1.10', description: 'Deleted expired coupon "NEWYEAR10"', before: { code: 'NEWYEAR10' }, after: null, createdAt: '2026-07-26T09:00:00Z' },
  { _id: 'aud13', action: 'update', module: 'brands', targetId: 'br6', actorId: 'u1', actorName: 'Admin User', ip: '192.168.1.10', description: 'Deactivated brand "Dabur"', before: { isActive: true }, after: { isActive: false }, createdAt: '2026-07-25T14:20:00Z' },
  { _id: 'aud14', action: 'create', module: 'offers', targetId: 'off_1', actorId: 'u1', actorName: 'Admin User', ip: '192.168.1.10', description: 'Created offer "Monsoon Madness — Buy 2 Get 1 Free"', before: null, after: { title: 'Monsoon Madness', type: 'buy_x_get_y' }, createdAt: '2026-07-25T10:45:00Z' },
  { _id: 'aud15', action: 'update', module: 'products', targetId: 'p6', actorId: 'u1', actorName: 'Admin User', ip: '192.168.1.10', description: 'Updated images for "Maggi Noodles (Pack of 8)"', before: { images: [] }, after: { images: ['img_1.jpg'] }, createdAt: '2026-07-24T16:10:00Z' },
];

/* ──────────────────────────────────────────────────────────
   MOCK DATA: Settings
   ────────────────────────────────────────────────────────── */
export let MOCK_SETTINGS = {
  site: { storeName: 'GroceryHub', logo: '/favicon-copy.png', currency: 'INR', timezone: 'Asia/Kolkata' },
  deliveryCharge: 40,
  freeDeliveryThreshold: 499,
  minOrderAmount: 200,
  estimatedDeliveryTime: '45-60 mins',
  invoice: { gstNumber: '27AABCU9603R1ZM', invoicePrefix: 'GH-INV', invoiceFooter: 'Thank you for shopping with GroceryHub! For any queries, contact support@groceryhub.in' },
  contact: { email: 'support@groceryhub.in', phone: '+91 22 4567 8901', address: '402, Sea View Apartments, Bandra West, Mumbai 400050' },
  social: { facebook: 'https://facebook.com/groceryhub', instagram: 'https://instagram.com/groceryhub', twitter: 'https://twitter.com/groceryhub', youtube: '' },
  deliverySlots: [
    { _id: 'slot1', label: 'Morning (9 AM – 12 PM)', startTime: '09:00', endTime: '12:00', sortOrder: 1, isActive: true },
    { _id: 'slot2', label: 'Afternoon (12 PM – 3 PM)', startTime: '12:00', endTime: '15:00', sortOrder: 2, isActive: true },
    { _id: 'slot3', label: 'Evening (3 PM – 6 PM)', startTime: '15:00', endTime: '18:00', sortOrder: 3, isActive: true },
    { _id: 'slot4', label: 'Night (6 PM – 9 PM)', startTime: '18:00', endTime: '21:00', sortOrder: 4, isActive: false },
  ],
};

/**
 * ═══════════════════════════════════════════════════════════════
 * FULL DATABASE SEED SCRIPT — v2
 * Covers: roles, permissions, brands, categories (with subs),
 *         products (multi-variant, tags, images), users,
 *         admin profiles, drivers, customers, addresses,
 *         orders (ALL 9 statuses), inventory logs, batches,
 *         coupons, wishlists, restock alerts.
 *
 * Usage: node src/scripts/seed.js
 * ═══════════════════════════════════════════════════════════════
 */

'use strict';
const bcrypt = require('bcryptjs');
const pool = require('../common/config/db.config');

// ── Tiny helpers ─────────────────────────────────────────────────
const rnd = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const pickN = (arr, n) => [...arr].sort(() => Math.random() - 0.5).slice(0, n);
const ago = (days) => new Date(Date.now() - days * 86_400_000);
const future = (days) => new Date(Date.now() + days * 86_400_000);
const uid6 = () => Math.random().toString(36).substring(2, 8).toUpperCase();
const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

// ── 1. ROLES ────────────────────────────────────────────────────
const ROLES = [
  {
    name: 'Super Admin', description: 'Full unrestricted access to everything',
    is_super_admin: 1, is_system: 1,
    perms: [], // super admin → all implied
  },
  {
    name: 'Store Manager', description: 'Day-to-day store operations and management',
    is_super_admin: 0, is_system: 1,
    perms: [
      { module: 'orders', actions: ['create', 'read', 'update', 'delete'] },
      { module: 'products', actions: ['create', 'read', 'update', 'delete'] },
      { module: 'inventory', actions: ['create', 'read', 'update', 'delete'] },
      { module: 'categories', actions: ['create', 'read', 'update', 'delete'] },
      { module: 'brands', actions: ['create', 'read', 'update', 'delete'] },
      { module: 'customers', actions: ['read', 'update'] },
      { module: 'coupons', actions: ['create', 'read', 'update', 'delete'] },
      { module: 'reports', actions: ['read'] },
      { module: 'reviews', actions: ['read', 'update'] },
    ],
  },
  {
    name: 'Warehouse Staff', description: 'Inventory management, stock and packing',
    is_super_admin: 0, is_system: 1,
    perms: [
      { module: 'inventory', actions: ['create', 'read', 'update'] },
      { module: 'orders', actions: ['read', 'update'] },
      { module: 'products', actions: ['read'] },
    ],
  },
  {
    name: 'Customer Support', description: 'Handle customer queries and order issues',
    is_super_admin: 0, is_system: 1,
    perms: [
      { module: 'orders', actions: ['read', 'update'] },
      { module: 'customers', actions: ['read', 'update'] },
      { module: 'reviews', actions: ['read', 'update', 'delete'] },
      { module: 'coupons', actions: ['read'] },
    ],
  },
];

// ── 2. BRANDS ────────────────────────────────────────────────────
const BRANDS = [
  { name: 'Fresho', slug: 'fresho', description: 'Farm-fresh fruits, vegetables, and daily essentials.', country: 'India', website: 'https://www.bigbasket.com/fresho/', is_featured: 1 },
  { name: 'Amul', slug: 'amul', description: 'The taste of India. Dairy products trusted by millions.', country: 'India', website: 'https://amul.com', is_featured: 1 },
  { name: 'Mother Dairy', slug: 'mother-dairy', description: 'Fresh milk, curd, ice cream and more.', country: 'India', website: 'https://motherdairy.com', is_featured: 0 },
  { name: 'Aashirvaad', slug: 'aashirvaad', description: "India's most trusted atta brand by ITC.", country: 'India', website: 'https://aashirvaad.com', is_featured: 1 },
  { name: 'Fortune', slug: 'fortune', description: 'Cooking oils, rice, atta and kitchen essentials.', country: 'India', website: 'https://fortunefoods.com', is_featured: 0 },
  { name: 'India Gate', slug: 'india-gate', description: 'Premium basmati rice for every Indian kitchen.', country: 'India', website: 'https://indiagatefoods.com', is_featured: 1 },
  { name: 'Tata', slug: 'tata', description: 'Salt, pulses, tea and everyday staples.', country: 'India', website: 'https://tataconservesproducts.com', is_featured: 1 },
  { name: "Haldiram's", slug: 'haldirams', description: 'Namkeen, sweets and ready-to-eat snacks.', country: 'India', website: 'https://haldirams.com', is_featured: 1 },
  { name: 'Parle', slug: 'parle', description: 'Parle-G, Monaco, Krackjack and more.', country: 'India', website: 'https://parleproducts.com', is_featured: 0 },
  { name: 'Britannia', slug: 'britannia', description: 'Good Day, Marie Gold, 50-50 and biscuits.', country: 'India', website: 'https://britannia.co.in', is_featured: 1 },
  { name: 'Nescafé', slug: 'nescafe', description: 'It all starts with a Nescafé.', country: 'India', website: 'https://nescafe.com', is_featured: 0 },
  { name: 'Tata Tea', slug: 'tata-tea', description: "Jaago re! India's favourite tea.", country: 'India', website: 'https://tataconsumerproducts.com', is_featured: 0 },
  { name: 'Colgate', slug: 'colgate', description: "India's trusted oral care brand.", country: 'India', website: 'https://colgate.co.in', is_featured: 0 },
  { name: 'Surf Excel', slug: 'surf-excel', description: 'Daag achhe hain. Premium detergent.', country: 'India', website: 'https://surfexcel.in', is_featured: 0 },
  { name: 'Organic Tattva', slug: 'organic-tattva', description: 'Certified organic groceries and health foods.', country: 'India', website: 'https://organictattva.com', is_featured: 0 },
  { name: 'MDH', slug: 'mdh', description: "India's most loved masala brand.", country: 'India', website: 'https://mdhspices.com', is_featured: 1 },
  { name: 'Saffola', slug: 'saffola', description: 'Heart-healthy cooking oils and oats.', country: 'India', website: 'https://saffolalife.com', is_featured: 0 },
  { name: 'Pepsi', slug: 'pepsi', description: 'Yeh dil maange more.', country: 'USA', website: 'https://pepsi.co.in', is_featured: 0 },
  { name: 'Coca-Cola', slug: 'coca-cola', description: 'Thanda matlab Coca-Cola.', country: 'USA', website: 'https://coca-cola.in', is_featured: 0 },
  { name: 'Everest', slug: 'everest', description: 'Premium quality spices and masalas.', country: 'India', website: 'https://everestspices.com', is_featured: 0 },
];

// ── 3. CATEGORIES (Parent + Sub-categories) ──────────────────────
const CATEGORIES = [
  {
    name: 'Fruits & Vegetables', slug: 'fruits-vegetables', image: 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=800&q=80', sort_order: 1, is_featured: 1,
    subs: [
      { name: 'Fresh Fruits', slug: 'fresh-fruits', sort_order: 1 },
      { name: 'Fresh Vegetables', slug: 'fresh-vegetables', sort_order: 2 },
    ],
  },
  {
    name: 'Dairy & Breakfast', slug: 'dairy-breakfast', image: 'https://images.unsplash.com/photo-1628088062854-d1870b4553da?auto=format&fit=crop&w=800&q=80', sort_order: 2, is_featured: 1,
    subs: [
      { name: 'Milk & Curd', slug: 'milk-curd', sort_order: 1 },
      { name: 'Butter & Ghee', slug: 'butter-ghee', sort_order: 2 },
    ],
  },
  {
    name: 'Rice & Atta', slug: 'rice-atta', image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=800&q=80', sort_order: 3, is_featured: 0,
    subs: [
      { name: 'Basmati Rice', slug: 'basmati-rice', sort_order: 1 },
      { name: 'Wheat Flour & Atta', slug: 'wheat-flour-atta', sort_order: 2 },
    ],
  },
  {
    name: 'Pulses & Lentils', slug: 'pulses-lentils', image: 'https://images.unsplash.com/photo-1613758947307-f3b8f5d80711?auto=format&fit=crop&w=800&q=80', sort_order: 4, is_featured: 0,
    subs: [
      { name: 'Toor & Moong Dal', slug: 'toor-moong-dal', sort_order: 1 },
      { name: 'Chana & Rajma', slug: 'chana-rajma', sort_order: 2 },
    ],
  },
  {
    name: 'Oils & Ghee', slug: 'oils-ghee', image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=800&q=80', sort_order: 5, is_featured: 0,
    subs: [
      { name: 'Cooking Oils', slug: 'cooking-oils', sort_order: 1 },
      { name: 'Desi Ghee', slug: 'desi-ghee', sort_order: 2 },
    ],
  },
  {
    name: 'Spices & Masala', slug: 'spices-masala', image: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=800&q=80', sort_order: 6, is_featured: 1,
    subs: [
      { name: 'Whole Spices', slug: 'whole-spices', sort_order: 1 },
      { name: 'Ground Masala', slug: 'ground-masala', sort_order: 2 },
    ],
  },
  {
    name: 'Snacks & Namkeen', slug: 'snacks-namkeen', image: 'https://images.unsplash.com/photo-1599490659213-e2b9527bd087?auto=format&fit=crop&w=800&q=80', sort_order: 7, is_featured: 1,
    subs: [
      { name: 'Namkeen & Bhujia', slug: 'namkeen-bhujia', sort_order: 1 },
      { name: 'Chips & Crisps', slug: 'chips-crisps', sort_order: 2 },
    ],
  },
  {
    name: 'Biscuits & Cookies', slug: 'biscuits-cookies', image: 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?auto=format&fit=crop&w=800&q=80', sort_order: 8, is_featured: 0,
    subs: [
      { name: 'Glucose & Marie', slug: 'glucose-marie', sort_order: 1 },
      { name: 'Cream & Cookies', slug: 'cream-cookies', sort_order: 2 },
    ],
  },
  {
    name: 'Beverages', slug: 'beverages', image: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=800&q=80', sort_order: 9, is_featured: 0,
    subs: [
      { name: 'Soft Drinks', slug: 'soft-drinks', sort_order: 1 },
      { name: 'Juices', slug: 'juices', sort_order: 2 },
    ],
  },
  {
    name: 'Tea & Coffee', slug: 'tea-coffee', image: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=800&q=80', sort_order: 10, is_featured: 0,
    subs: [
      { name: 'Tea', slug: 'tea', sort_order: 1 },
      { name: 'Coffee', slug: 'coffee', sort_order: 2 },
    ],
  },
  {
    name: 'Cleaning & Household', slug: 'cleaning-household', image: 'https://images.unsplash.com/photo-1585421514284-efb74c2b69ba?auto=format&fit=crop&w=800&q=80', sort_order: 11, is_featured: 0,
    subs: [
      { name: 'Detergent & Wash', slug: 'detergent-wash', sort_order: 1 },
      { name: 'Floor & Toilet Cleaners', slug: 'floor-toilet-cleaners', sort_order: 2 },
    ],
  },
  {
    name: 'Personal Care', slug: 'personal-care', image: 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&w=800&q=80', sort_order: 12, is_featured: 0,
    subs: [
      { name: 'Oral Care', slug: 'oral-care', sort_order: 1 },
      { name: 'Hair & Skin Care', slug: 'hair-skin-care', sort_order: 2 },
    ],
  },
];

// ── 4. PRODUCTS (with rich multi-variant data) ────────────────────
const V = (name, sku, price, mrp, stock, weight, unit, isDefault, order, opts = {}) => ({
  name, pack_label: name, sku, price, mrp,
  discount_percent: mrp > 0 ? Math.round(((mrp - price) / mrp) * 100) : 0,
  gst: opts.gst ?? 5, stock, quantity: weight, weight, unit,
  delivery_eta: opts.delivery_eta || 'Today, 8–10 AM',
  shelf_life: opts.shelf_life || '3–5 Days',
  status: opts.status || 'active',
  is_default: isDefault ? 1 : 0,
  is_returnable: opts.is_returnable ?? 0,
  barcode: opts.barcode || null,
  display_order: order,
});

const PRODUCTS = [
  // ── Fruits & Vegetables ──────────────────────────────────
  {
    name: 'Banana', slug: 'banana', cat: 'fruits-vegetables', brand: 'fresho',
    thumb: 'https://images.unsplash.com/photo-1571501679680-de32f1e7aad4?auto=format&fit=crop&w=400&q=80',
    desc: 'Naturally ripened Cavendish bananas, rich in potassium and dietary fiber. Perfect for smoothies and snacks.',
    short_desc: 'Fresh Cavendish bananas, naturally ripened.',
    price: 30, mrp: 35, stock: 150, featured: 1, best_seller: 1, new_arrival: 0, seasonal: 0, organic: 0, vegetarian: 1,
    rating: 4.5, reviews: 234, threshold: 20,
    country_of_origin: 'India', fssai: '10720068000123', storage: 'Store in a cool dry place.',
    ingredients: 'Fresh bananas', nutritional: 'Calories: 89 per 100g, Protein: 1.1g, Carbs: 23g',
    search_keywords: 'banana kela fruit fresh yellow',
    tags: ['fresh', 'fruit', 'healthy', 'potassium'],
    variants: [
      V('4 pcs', 'BAN-4PC', 30, 35, 60, 0.40, 'pcs', true, 1),
      V('6 pcs', 'BAN-6PC', 42, 50, 50, 0.60, 'pcs', false, 2),
      V('12 pcs (Dozen)', 'BAN-12PC', 79, 95, 40, 1.20, 'pcs', false, 3),
    ],
  },
  {
    name: 'Mango (Alphonso)', slug: 'mango-alphonso', cat: 'fruits-vegetables', brand: 'fresho',
    thumb: 'https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=400&q=80',
    desc: 'Premium Ratnagiri Alphonso mangoes. Naturally ripened, chemical-free with rich aroma.',
    short_desc: 'Premium Ratnagiri Alphonso mangoes.',
    price: 199, mrp: 249, stock: 80, featured: 1, best_seller: 1, new_arrival: 0, seasonal: 1, organic: 0, vegetarian: 1,
    rating: 4.8, reviews: 312, threshold: 15,
    country_of_origin: 'India', fssai: '10720068000124', storage: 'Refrigerate after ripening.',
    ingredients: 'Fresh Alphonso mangoes', nutritional: 'Calories: 60 per 100g, Protein: 0.8g, Carbs: 15g, Vitamin C: 36mg',
    search_keywords: 'mango alphonso hapus aam ratnagiri devgad',
    tags: ['seasonal', 'premium', 'fruit', 'summer'],
    variants: [
      V('500g', 'MANGO-500G', 199, 249, 30, 0.5, 'g', true, 1),
      V('1 kg', 'MANGO-1KG', 379, 449, 30, 1.0, 'kg', false, 2),
      V('2 kg Gift Box', 'MANGO-2KG', 699, 849, 20, 2.0, 'kg', false, 3, { is_returnable: 1 }),
    ],
  },
  {
    name: 'Potato', slug: 'potato', cat: 'fruits-vegetables', brand: 'fresho',
    thumb: 'https://images.unsplash.com/photo-1518977676601-b53f82ber77?auto=format&fit=crop&w=400&q=80',
    desc: 'Clean, uniform-sized potatoes. Kitchen staple for curries, fries, and parathas.',
    short_desc: 'Fresh cleaned potatoes, uniform-sized.',
    price: 32, mrp: 38, stock: 5, featured: 0, best_seller: 1, new_arrival: 0, seasonal: 0, organic: 0, vegetarian: 1,
    rating: 4.4, reviews: 456, threshold: 25,
    country_of_origin: 'India', fssai: null, storage: 'Store in cool dark place.',
    ingredients: 'Fresh potatoes', nutritional: 'Calories: 77 per 100g, Protein: 2g, Carbs: 17g',
    search_keywords: 'potato aloo fresh vegetable sabzi',
    tags: ['vegetable', 'staple', 'everyday'],
    variants: [
      V('1 kg', 'POT-1KG', 32, 38, 2, 1.0, 'kg', true, 1),
      V('2 kg', 'POT-2KG', 59, 72, 2, 2.0, 'kg', false, 2),
      V('5 kg', 'POT-5KG', 135, 165, 1, 5.0, 'kg', false, 3),
    ],
  },
  {
    name: 'Onion', slug: 'onion', cat: 'fruits-vegetables', brand: 'fresho',
    thumb: 'https://images.unsplash.com/photo-1518977956812-cd3dbadaaf31?auto=format&fit=crop&w=400&q=80',
    desc: 'Medium-sized red onions, essential for every Indian kitchen.',
    short_desc: 'Medium-sized red onions, fresh from farm.',
    price: 29, mrp: 35, stock: 200, featured: 0, best_seller: 1, new_arrival: 0, seasonal: 0, organic: 0, vegetarian: 1,
    rating: 4.3, reviews: 389, threshold: 30,
    country_of_origin: 'India', fssai: null, storage: 'Store in cool dry place.',
    ingredients: 'Fresh red onions', nutritional: 'Calories: 40 per 100g, Protein: 1.1g',
    search_keywords: 'onion pyaaz kanda red',
    tags: ['vegetable', 'staple', 'everyday'],
    variants: [
      V('1 kg', 'ONI-1KG', 29, 35, 100, 1.0, 'kg', true, 1),
      V('2 kg', 'ONI-2KG', 55, 65, 70, 2.0, 'kg', false, 2),
      V('5 kg', 'ONI-5KG', 129, 155, 30, 5.0, 'kg', false, 3),
    ],
  },
  {
    name: 'Tomato', slug: 'tomato', cat: 'fruits-vegetables', brand: 'fresho',
    thumb: 'https://images.unsplash.com/photo-1546470427-0d4db154ceb8?auto=format&fit=crop&w=400&q=80',
    desc: 'Farm-fresh hybrid tomatoes. Firm, uniformly red, perfect for gravies and salads.',
    short_desc: 'Farm-fresh hybrid tomatoes.',
    price: 26, mrp: 30, stock: 0, featured: 0, best_seller: 0, new_arrival: 0, seasonal: 0, organic: 0, vegetarian: 1,
    rating: 4.1, reviews: 312, threshold: 20,
    country_of_origin: 'India', fssai: null, storage: 'Refrigerate for longer freshness.',
    ingredients: 'Fresh tomatoes', nutritional: 'Calories: 18 per 100g, Vitamin C: 14mg',
    search_keywords: 'tomato tamatar red fresh',
    tags: ['vegetable', 'fresh', 'out-of-stock'],
    variants: [
      V('500g', 'TOM-500G', 26, 30, 0, 0.5, 'g', true, 1),
      V('1 kg', 'TOM-1KG', 48, 58, 0, 1.0, 'kg', false, 2),
    ],
  },
  {
    name: 'Spinach (Palak)', slug: 'spinach', cat: 'fruits-vegetables', brand: 'fresho',
    thumb: 'https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=400&q=80',
    desc: 'Farm-fresh spinach leaves, rich in iron, calcium, and vitamins.',
    short_desc: 'Fresh organic spinach leaves.',
    price: 20, mrp: 25, stock: 8, featured: 0, best_seller: 0, new_arrival: 1, seasonal: 0, organic: 1, vegetarian: 1,
    rating: 4.2, reviews: 145, threshold: 10,
    country_of_origin: 'India', fssai: null, storage: 'Refrigerate, use within 2 days.',
    ingredients: 'Fresh spinach leaves', nutritional: 'Calories: 23 per 100g, Iron: 2.7mg',
    search_keywords: 'spinach palak green leafy iron',
    tags: ['organic', 'leafy-green', 'iron-rich', 'new'],
    variants: [
      V('250g', 'PALAK-250G', 20, 25, 8, 0.25, 'g', true, 1),
    ],
  },
  {
    name: 'Capsicum Mix', slug: 'capsicum-mix', cat: 'fruits-vegetables', brand: 'fresho',
    thumb: 'https://images.unsplash.com/photo-1563565375-f3fdfdbefa83?auto=format&fit=crop&w=400&q=80',
    desc: 'Colourful capsicum trio — green, yellow, and red. Great for stir-fry and pizza.',
    short_desc: 'Tri-colour capsicum pack.',
    price: 65, mrp: 75, stock: 45, featured: 1, best_seller: 0, new_arrival: 1, seasonal: 0, organic: 0, vegetarian: 1,
    rating: 4.2, reviews: 93, threshold: 10,
    country_of_origin: 'India', fssai: null, storage: 'Refrigerate in crisper.',
    ingredients: 'Green, yellow, red capsicum', nutritional: 'Calories: 20 per 100g, Vitamin C: 80mg',
    search_keywords: 'capsicum shimla mirch bell pepper colour',
    tags: ['vegetable', 'colorful', 'salad', 'new'],
    variants: [
      V('3 pcs (250g)', 'CAP-3PC', 65, 75, 25, 0.25, 'g', true, 1),
      V('6 pcs (500g)', 'CAP-6PC', 120, 140, 20, 0.50, 'g', false, 2),
    ],
  },

  // ── Dairy & Breakfast ────────────────────────────────────
  {
    name: 'Amul Butter', slug: 'amul-butter', cat: 'dairy-breakfast', brand: 'amul',
    thumb: 'https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?auto=format&fit=crop&w=400&q=80',
    desc: "Utterly butterly delicious Amul Butter. Creamy salted pasteurised butter for parathas and toast.",
    short_desc: 'Amul salted pasteurised butter.',
    price: 52, mrp: 60, stock: 100, featured: 1, best_seller: 1, new_arrival: 0, seasonal: 0, organic: 0, vegetarian: 1,
    rating: 4.6, reviews: 678, threshold: 20,
    country_of_origin: 'India', fssai: '10720068000201', storage: 'Keep refrigerated below 8°C.',
    ingredients: 'Pasteurised cream, common salt, annatto (colour)', nutritional: 'Calories: 717 per 100g, Fat: 81g',
    search_keywords: 'amul butter makhan salted',
    tags: ['dairy', 'breakfast', 'bestseller', 'butter'],
    variants: [
      V('100g', 'AMUL-BTR-100', 52, 60, 50, 0.10, 'g', true, 1, { is_returnable: 1, shelf_life: '6 Months' }),
      V('500g', 'AMUL-BTR-500', 240, 275, 30, 0.50, 'g', false, 2, { is_returnable: 1, shelf_life: '6 Months' }),
      V('1 kg Tub', 'AMUL-BTR-1KG', 469, 540, 20, 1.00, 'kg', false, 3, { is_returnable: 1, shelf_life: '6 Months' }),
    ],
  },
  {
    name: 'Amul Pure Ghee', slug: 'amul-ghee', cat: 'dairy-breakfast', brand: 'amul',
    thumb: 'https://images.unsplash.com/photo-1631452180775-98ab1caabe97?auto=format&fit=crop&w=400&q=80',
    desc: 'Amul Pure Ghee, made from fresh cream. Rich aroma, granular texture. Essential for dal tadka.',
    short_desc: 'Amul pure cow ghee, granular texture.',
    price: 179, mrp: 199, stock: 85, featured: 1, best_seller: 1, new_arrival: 0, seasonal: 0, organic: 0, vegetarian: 1,
    rating: 4.5, reviews: 456, threshold: 15,
    country_of_origin: 'India', fssai: '10720068000202', storage: 'Store in cool dry place.',
    ingredients: 'Pure cow milk ghee', nutritional: 'Calories: 897 per 100g, Fat: 99.7g',
    search_keywords: 'amul ghee desi pure cow clarified butter',
    tags: ['dairy', 'ghee', 'premium', 'cooking'],
    variants: [
      V('200ml Jar', 'AMUL-GH-200', 179, 199, 40, 0.20, 'ml', true, 1, { shelf_life: '9 Months' }),
      V('500ml Jar', 'AMUL-GH-500', 409, 449, 30, 0.50, 'ml', false, 2, { shelf_life: '9 Months' }),
      V('1L Tin', 'AMUL-GH-1L', 789, 870, 15, 1.00, 'L', false, 3, { shelf_life: '12 Months' }),
    ],
  },
  {
    name: 'Amul Fresh Paneer', slug: 'amul-paneer', cat: 'dairy-breakfast', brand: 'amul',
    thumb: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=400&q=80',
    desc: "Amul fresh paneer, soft and spongy. Made from 100% pure cow's milk.",
    short_desc: 'Amul fresh soft paneer block.',
    price: 75, mrp: 85, stock: 60, featured: 0, best_seller: 1, new_arrival: 0, seasonal: 0, organic: 0, vegetarian: 1,
    rating: 4.3, reviews: 345, threshold: 15,
    country_of_origin: 'India', fssai: '10720068000203', storage: 'Keep refrigerated, consume within 3 days of opening.',
    ingredients: "Cow's milk, citric acid", nutritional: 'Calories: 265 per 100g, Protein: 18.3g, Fat: 20.8g',
    search_keywords: 'paneer cottage cheese amul fresh',
    tags: ['dairy', 'protein', 'vegetarian', 'cooking'],
    variants: [
      V('200g', 'AMUL-PAN-200', 75, 85, 30, 0.20, 'g', true, 1, { shelf_life: '7 Days' }),
      V('400g', 'AMUL-PAN-400', 140, 160, 20, 0.40, 'g', false, 2, { shelf_life: '7 Days' }),
      V('1 kg', 'AMUL-PAN-1KG', 330, 380, 10, 1.00, 'kg', false, 3, { shelf_life: '7 Days' }),
    ],
  },
  {
    name: 'Farm Fresh Eggs', slug: 'farm-fresh-eggs', cat: 'dairy-breakfast', brand: 'fresho',
    thumb: 'https://images.unsplash.com/photo-1582169505937-b9992bd01ed9?auto=format&fit=crop&w=400&q=80',
    desc: 'Farm fresh white shell eggs from healthy hens. Rich in protein, Vitamin D.',
    short_desc: 'White shell eggs, farm fresh.',
    price: 85, mrp: 95, stock: 120, featured: 0, best_seller: 1, new_arrival: 0, seasonal: 0, organic: 0, vegetarian: 0,
    rating: 4.4, reviews: 534, threshold: 24,
    country_of_origin: 'India', fssai: '10720068000204', storage: 'Refrigerate at 4°C.',
    ingredients: 'Fresh white eggs', nutritional: 'Calories: 155 per 100g, Protein: 13g, Fat: 11g',
    search_keywords: 'eggs anda farm fresh white protein',
    tags: ['protein', 'breakfast', 'non-veg', 'fresh'],
    variants: [
      V('6 pcs', 'EGG-6PC', 52, 60, 50, 0.36, 'pcs', false, 1, { shelf_life: '10 Days' }),
      V('12 pcs (Dozen)', 'EGG-12PC', 85, 95, 50, 0.72, 'pcs', true, 2, { shelf_life: '10 Days' }),
      V('30 pcs (Tray)', 'EGG-30PC', 199, 225, 20, 1.80, 'pcs', false, 3, { shelf_life: '10 Days' }),
    ],
  },
  {
    name: 'Amul Masti Dahi', slug: 'amul-curd', cat: 'dairy-breakfast', brand: 'amul',
    thumb: 'https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=400&q=80',
    desc: 'Amul Masti Dahi — thick, creamy, naturally set. Perfect for raita and lassi.',
    short_desc: 'Thick creamy set curd by Amul.',
    price: 45, mrp: 50, stock: 75, featured: 0, best_seller: 1, new_arrival: 0, seasonal: 0, organic: 0, vegetarian: 1,
    rating: 4.2, reviews: 234, threshold: 15,
    country_of_origin: 'India', fssai: '10720068000205', storage: 'Refrigerate below 8°C.',
    ingredients: 'Toned milk, lactic culture', nutritional: 'Calories: 60 per 100g, Protein: 3g',
    search_keywords: 'curd dahi yogurt amul masti raita',
    tags: ['dairy', 'probiotic', 'breakfast'],
    variants: [
      V('400g', 'AMUL-DAHI-400', 45, 50, 40, 0.40, 'g', true, 1, { shelf_life: '5 Days' }),
      V('1 kg', 'AMUL-DAHI-1KG', 95, 105, 35, 1.00, 'kg', false, 2, { shelf_life: '5 Days' }),
    ],
  },

  // ── Rice & Atta ──────────────────────────────────────────
  {
    name: 'India Gate Classic Basmati', slug: 'india-gate-basmati', cat: 'rice-atta', brand: 'india-gate',
    thumb: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=400&q=80',
    desc: 'Premium aged basmati rice for biryani and pulao. Extra-long, fluffy grains.',
    short_desc: 'Premium aged basmati, extra-long grain.',
    price: 149, mrp: 175, stock: 200, featured: 1, best_seller: 1, new_arrival: 0, seasonal: 0, organic: 0, vegetarian: 1,
    rating: 4.6, reviews: 567, threshold: 20,
    country_of_origin: 'India', fssai: '10720068000301', storage: 'Store in airtight container.',
    ingredients: 'Basmati rice', nutritional: 'Calories: 347 per 100g, Carbs: 77g, Protein: 8.5g',
    search_keywords: 'basmati rice chawal india gate biryani pulao',
    tags: ['rice', 'premium', 'basmati', 'bestseller'],
    variants: [
      V('1 kg', 'IGRICE-1KG', 149, 175, 80, 1.0, 'kg', true, 1, { shelf_life: '18 Months', is_returnable: 1 }),
      V('5 kg', 'IGRICE-5KG', 689, 799, 80, 5.0, 'kg', false, 2, { shelf_life: '18 Months', is_returnable: 1 }),
      V('10 kg', 'IGRICE-10KG', 1299, 1499, 40, 10.0, 'kg', false, 3, { shelf_life: '18 Months', is_returnable: 1 }),
    ],
  },
  {
    name: 'Aashirvaad Whole Wheat Atta', slug: 'aashirvaad-atta', cat: 'rice-atta', brand: 'aashirvaad',
    thumb: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=400&q=80',
    desc: 'Made from the finest whole wheat. Superior atta for soft, round rotis every time.',
    short_desc: 'ITC Aashirvaad whole wheat atta for rotis.',
    price: 89, mrp: 99, stock: 180, featured: 1, best_seller: 1, new_arrival: 0, seasonal: 0, organic: 0, vegetarian: 1,
    rating: 4.5, reviews: 892, threshold: 20,
    country_of_origin: 'India', fssai: '10720068000302', storage: 'Store in airtight container in cool, dry place.',
    ingredients: 'Whole wheat flour', nutritional: 'Calories: 341 per 100g, Protein: 12g, Fiber: 11g',
    search_keywords: 'atta wheat flour aashirvaad roti chapati',
    tags: ['atta', 'staple', 'wheat', 'bestseller'],
    variants: [
      V('1 kg', 'ASATTA-1KG', 89, 99, 80, 1.0, 'kg', false, 1, { shelf_life: '6 Months', is_returnable: 1 }),
      V('5 kg', 'ASATTA-5KG', 379, 439, 70, 5.0, 'kg', true, 2, { shelf_life: '6 Months', is_returnable: 1 }),
      V('10 kg', 'ASATTA-10KG', 699, 820, 30, 10.0, 'kg', false, 3, { shelf_life: '6 Months', is_returnable: 1 }),
    ],
  },
  {
    name: 'Tata Toor Dal', slug: 'tata-toor-dal', cat: 'pulses-lentils', brand: 'tata',
    thumb: 'https://images.unsplash.com/photo-1613758947307-f3b8f5d80711?auto=format&fit=crop&w=400&q=80',
    desc: 'Tata Sampann unpolished toor dal. Rich in protein and fiber, cooks faster.',
    short_desc: 'Unpolished toor dal by Tata Sampann.',
    price: 135, mrp: 155, stock: 100, featured: 0, best_seller: 0, new_arrival: 1, seasonal: 0, organic: 0, vegetarian: 1,
    rating: 4.3, reviews: 234, threshold: 15,
    country_of_origin: 'India', fssai: '10720068000401', storage: 'Store in airtight container.',
    ingredients: 'Toor dal (unpolished)', nutritional: 'Calories: 343 per 100g, Protein: 22g, Fiber: 5g',
    search_keywords: 'toor dal arhar protein lentil pulse',
    tags: ['dal', 'protein', 'lentil', 'new'],
    variants: [
      V('500g', 'TOOR-500G', 73, 80, 50, 0.5, 'g', true, 1, { shelf_life: '12 Months', is_returnable: 1 }),
      V('1 kg', 'TOOR-1KG', 135, 155, 40, 1.0, 'kg', false, 2, { shelf_life: '12 Months', is_returnable: 1 }),
      V('2 kg', 'TOOR-2KG', 259, 299, 10, 2.0, 'kg', false, 3, { shelf_life: '12 Months', is_returnable: 1 }),
    ],
  },

  // ── Oils & Ghee ──────────────────────────────────────────
  {
    name: 'Saffola Gold Refined Oil', slug: 'saffola-gold-oil', cat: 'oils-ghee', brand: 'saffola',
    thumb: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=400&q=80',
    desc: 'Saffola Gold — blend of rice bran & soybean oil. Heart-healthy cooking.',
    short_desc: 'Heart-healthy blended cooking oil.',
    price: 159, mrp: 180, stock: 75, featured: 0, best_seller: 1, new_arrival: 0, seasonal: 0, organic: 0, vegetarian: 1,
    rating: 4.3, reviews: 345, threshold: 15,
    country_of_origin: 'India', fssai: '10720068000501', storage: 'Store in cool, dry place away from sunlight.',
    ingredients: 'Refined rice bran oil, refined soybean oil', nutritional: 'Calories: 900 per 100ml, Fat: 100g',
    search_keywords: 'saffola gold oil cooking refined heart healthy',
    tags: ['oil', 'cooking', 'heart-healthy'],
    variants: [
      V('500ml', 'SAF-500ML', 159, 180, 35, 0.5, 'ml', true, 1, { shelf_life: '12 Months', is_returnable: 1 }),
      V('1 Litre', 'SAF-1L', 299, 340, 25, 1.0, 'L', false, 2, { shelf_life: '12 Months', is_returnable: 1 }),
      V('5 Litre', 'SAF-5L', 1399, 1599, 15, 5.0, 'L', false, 3, { shelf_life: '12 Months', is_returnable: 1 }),
    ],
  },
  {
    name: 'Fortune Sunflower Oil', slug: 'fortune-sunflower', cat: 'oils-ghee', brand: 'fortune',
    thumb: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=400&q=80',
    desc: 'Fortune Sunlite refined sunflower oil. Light taste, ideal for everyday cooking.',
    short_desc: 'Light refined sunflower oil.',
    price: 139, mrp: 155, stock: 90, featured: 0, best_seller: 0, new_arrival: 0, seasonal: 0, organic: 0, vegetarian: 1,
    rating: 4.2, reviews: 289, threshold: 15,
    country_of_origin: 'India', fssai: '10720068000502', storage: 'Store in cool, dry place.',
    ingredients: 'Refined sunflower oil', nutritional: 'Calories: 884 per 100ml, Fat: 100g, Vitamin E: 41mg',
    search_keywords: 'fortune sunflower oil cooking sunlite light',
    tags: ['oil', 'cooking', 'sunflower', 'light'],
    variants: [
      V('1 Litre', 'FORT-1L', 139, 155, 50, 1.0, 'L', true, 1, { shelf_life: '12 Months', is_returnable: 1 }),
      V('5 Litre', 'FORT-5L', 649, 729, 40, 5.0, 'L', false, 2, { shelf_life: '12 Months', is_returnable: 1 }),
    ],
  },

  // ── Spices & Masala ──────────────────────────────────────
  {
    name: 'MDH Garam Masala', slug: 'mdh-garam-masala', cat: 'spices-masala', brand: 'mdh',
    thumb: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=400&q=80',
    desc: "India's most loved garam masala blend by MDH. Authentic aromatic whole-spice mix.",
    short_desc: 'MDH aromatic garam masala powder.',
    price: 60, mrp: 70, stock: 90, featured: 0, best_seller: 1, new_arrival: 0, seasonal: 0, organic: 0, vegetarian: 1,
    rating: 4.4, reviews: 421, threshold: 20,
    country_of_origin: 'India', fssai: '10720068000601', storage: 'Store in cool, dry place in airtight container.',
    ingredients: 'Coriander, cumin, black pepper, cardamom, cloves, cinnamon, bay leaves, nutmeg', nutritional: 'Calories: 260 per 100g',
    search_keywords: 'mdh garam masala spice mix powder aromatic',
    tags: ['spice', 'masala', 'bestseller', 'cooking'],
    variants: [
      V('50g', 'MDH-GM-50', 60, 70, 50, 0.05, 'g', true, 1, { shelf_life: '12 Months' }),
      V('100g', 'MDH-GM-100', 110, 130, 30, 0.10, 'g', false, 2, { shelf_life: '12 Months' }),
      V('500g Economy', 'MDH-GM-500', 495, 580, 10, 0.50, 'g', false, 3, { shelf_life: '12 Months' }),
    ],
  },
  {
    name: 'Tata Salt', slug: 'tata-salt', cat: 'spices-masala', brand: 'tata',
    thumb: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=400&q=80',
    desc: "Tata Salt — India's most trusted iodised salt. Desh ka namak.",
    short_desc: 'Iodised table salt by Tata.',
    price: 22, mrp: 24, stock: 300, featured: 0, best_seller: 1, new_arrival: 0, seasonal: 0, organic: 0, vegetarian: 1,
    rating: 4.5, reviews: 789, threshold: 50,
    country_of_origin: 'India', fssai: '10720068000602', storage: 'Store in dry place.',
    ingredients: 'Salt, potassium iodate', nutritional: 'Iodine: 30ppm',
    search_keywords: 'tata salt namak iodised desh ka',
    tags: ['salt', 'staple', 'everyday', 'iodised'],
    variants: [
      V('1 kg', 'TATA-SALT-1KG', 22, 24, 200, 1.0, 'kg', true, 1, { shelf_life: '24 Months' }),
      V('2 kg', 'TATA-SALT-2KG', 40, 46, 100, 2.0, 'kg', false, 2, { shelf_life: '24 Months' }),
    ],
  },
  {
    name: 'Everest Turmeric Powder', slug: 'everest-turmeric', cat: 'spices-masala', brand: 'everest',
    thumb: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=400&q=80',
    desc: 'Everest premium turmeric powder. Pure haldi for golden curries.',
    short_desc: 'Pure turmeric powder by Everest.',
    price: 45, mrp: 52, stock: 110, featured: 0, best_seller: 0, new_arrival: 0, seasonal: 0, organic: 0, vegetarian: 1,
    rating: 4.3, reviews: 178, threshold: 15,
    country_of_origin: 'India', fssai: '10720068000603', storage: 'Store in airtight container away from moisture.',
    ingredients: 'Turmeric (Curcuma longa)', nutritional: 'Curcumin content: 3%',
    search_keywords: 'haldi turmeric powder everest yellow spice',
    tags: ['spice', 'turmeric', 'haldi', 'immunity'],
    variants: [
      V('100g', 'EVR-HLD-100', 45, 52, 60, 0.10, 'g', true, 1, { shelf_life: '18 Months' }),
      V('200g', 'EVR-HLD-200', 82, 98, 30, 0.20, 'g', false, 2, { shelf_life: '18 Months' }),
      V('500g', 'EVR-HLD-500', 195, 230, 20, 0.50, 'g', false, 3, { shelf_life: '18 Months' }),
    ],
  },

  // ── Snacks ───────────────────────────────────────────────
  {
    name: "Haldiram's Bhujia", slug: 'haldirams-bhujia', cat: 'snacks-namkeen', brand: 'haldirams',
    thumb: 'https://images.unsplash.com/photo-1599490659213-e2b9527bd087?auto=format&fit=crop&w=400&q=80',
    desc: "Haldiram's iconic bhujia namkeen. Crispy sev made with besan and signature spices.",
    short_desc: 'Crispy besan bhujia by Haldiram\'s.',
    price: 55, mrp: 60, stock: 120, featured: 1, best_seller: 1, new_arrival: 0, seasonal: 0, organic: 0, vegetarian: 1,
    rating: 4.3, reviews: 567, threshold: 20,
    country_of_origin: 'India', fssai: '10720068000701', storage: 'Store in cool, dry place. Consume within 7 days of opening.',
    ingredients: 'Besan, edible oil, salt, spices, black pepper', nutritional: 'Calories: 534 per 100g, Fat: 35g',
    search_keywords: 'haldirams bhujia namkeen sev crispy snack',
    tags: ['snack', 'namkeen', 'crispy', 'bestseller'],
    variants: [
      V('200g', 'HALD-BH-200', 55, 60, 60, 0.2, 'g', true, 1, { shelf_life: '6 Months' }),
      V('400g', 'HALD-BH-400', 99, 115, 40, 0.4, 'g', false, 2, { shelf_life: '6 Months' }),
      V('1 kg Family', 'HALD-BH-1KG', 229, 269, 20, 1.0, 'kg', false, 3, { shelf_life: '6 Months' }),
    ],
  },
  {
    name: "Lay's Classic Salted", slug: 'lays-classic', cat: 'snacks-namkeen', brand: 'pepsi',
    thumb: 'https://images.unsplash.com/photo-1599490659213-e2b9527bd087?auto=format&fit=crop&w=400&q=80',
    desc: "Lay's classic salted potato chips. Light, crispy, and irresistible.",
    short_desc: 'Classic salted potato chips.',
    price: 20, mrp: 20, stock: 200, featured: 0, best_seller: 1, new_arrival: 0, seasonal: 0, organic: 0, vegetarian: 1,
    rating: 4.1, reviews: 312, threshold: 30,
    country_of_origin: 'India', fssai: '10720068000702', storage: 'Store in dry place.',
    ingredients: 'Potato, edible vegetable oil, salt', nutritional: 'Calories: 536 per 100g, Fat: 35g',
    search_keywords: 'lays chips potato classic salted crispy',
    tags: ['chips', 'snack', 'crispy', 'classic'],
    variants: [
      V('26g', 'LAYS-26G', 20, 20, 100, 0.026, 'g', true, 1, { shelf_life: '3 Months' }),
      V('52g', 'LAYS-52G', 40, 40, 70, 0.052, 'g', false, 2, { shelf_life: '3 Months' }),
      V('160g Party Pack', 'LAYS-160G', 110, 110, 30, 0.160, 'g', false, 3, { shelf_life: '3 Months' }),
    ],
  },

  // ── Biscuits ─────────────────────────────────────────────
  {
    name: 'Parle-G Biscuits', slug: 'parle-g', cat: 'biscuits-cookies', brand: 'parle',
    thumb: 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?auto=format&fit=crop&w=400&q=80',
    desc: "Parle-G — the world's largest selling biscuit. G for Genius!",
    short_desc: 'India\'s favourite glucose biscuit.',
    price: 10, mrp: 10, stock: 500, featured: 1, best_seller: 1, new_arrival: 0, seasonal: 0, organic: 0, vegetarian: 1,
    rating: 4.6, reviews: 1234, threshold: 100,
    country_of_origin: 'India', fssai: '10720068000801', storage: 'Store in cool, dry place.',
    ingredients: 'Wheat flour, sugar, edible oil, milk solids, leavening agents', nutritional: 'Calories: 462 per 100g',
    search_keywords: 'parle g biscuit glucose chai snack',
    tags: ['biscuit', 'glucose', 'chai-time', 'value'],
    variants: [
      V('100g', 'PARLG-100', 10, 10, 200, 0.10, 'g', true, 1, { shelf_life: '9 Months' }),
      V('250g Family', 'PARLG-250', 25, 25, 200, 0.25, 'g', false, 2, { shelf_life: '9 Months' }),
      V('800g Economy', 'PARLG-800', 70, 70, 100, 0.80, 'g', false, 3, { shelf_life: '9 Months' }),
    ],
  },
  {
    name: 'Britannia Good Day', slug: 'britannia-good-day', cat: 'biscuits-cookies', brand: 'britannia',
    thumb: 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?auto=format&fit=crop&w=400&q=80',
    desc: 'Britannia Good Day cashew cookies. Rich butter taste in every bite.',
    short_desc: 'Butter cashew cookies by Britannia.',
    price: 30, mrp: 35, stock: 180, featured: 0, best_seller: 1, new_arrival: 0, seasonal: 0, organic: 0, vegetarian: 1,
    rating: 4.4, reviews: 456, threshold: 30,
    country_of_origin: 'India', fssai: '10720068000802', storage: 'Store in cool, dry place.',
    ingredients: 'Wheat flour, sugar, butter, cashew nut pieces, edible oil', nutritional: 'Calories: 478 per 100g',
    search_keywords: 'britannia good day cookies cashew butter',
    tags: ['biscuit', 'cookies', 'cashew', 'tea-time'],
    variants: [
      V('100g', 'BRIT-GD-100', 30, 35, 90, 0.10, 'g', true, 1, { shelf_life: '9 Months' }),
      V('250g', 'BRIT-GD-250', 65, 75, 90, 0.25, 'g', false, 2, { shelf_life: '9 Months' }),
    ],
  },

  // ── Tea & Coffee ─────────────────────────────────────────
  {
    name: 'Tata Tea Premium', slug: 'tata-tea-premium', cat: 'tea-coffee', brand: 'tata-tea',
    thumb: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=400&q=80',
    desc: 'Tata Tea Premium — strong CTC tea for a refreshing cup every morning.',
    short_desc: 'Premium CTC leaf tea.',
    price: 145, mrp: 160, stock: 95, featured: 1, best_seller: 1, new_arrival: 0, seasonal: 0, organic: 0, vegetarian: 1,
    rating: 4.4, reviews: 678, threshold: 20,
    country_of_origin: 'India', fssai: '10720068001001', storage: 'Store in airtight container.',
    ingredients: 'Black tea leaves', nutritional: 'Antioxidants present',
    search_keywords: 'tata tea premium chai CTC strong morning',
    tags: ['tea', 'chai', 'premium', 'CTC'],
    variants: [
      V('250g', 'TATA-TEA-250', 145, 160, 50, 0.25, 'g', true, 1, { shelf_life: '18 Months' }),
      V('500g', 'TATA-TEA-500', 269, 299, 30, 0.50, 'g', false, 2, { shelf_life: '18 Months' }),
      V('1 kg', 'TATA-TEA-1KG', 499, 569, 15, 1.00, 'kg', false, 3, { shelf_life: '18 Months' }),
    ],
  },
  {
    name: 'Nescafé Classic', slug: 'nescafe-classic', cat: 'tea-coffee', brand: 'nescafe',
    thumb: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=400&q=80',
    desc: "India's favourite instant coffee. Rich aroma and bold taste in every cup.",
    short_desc: 'Instant coffee powder.',
    price: 120, mrp: 135, stock: 80, featured: 1, best_seller: 0, new_arrival: 1, seasonal: 0, organic: 0, vegetarian: 1,
    rating: 4.3, reviews: 512, threshold: 15,
    country_of_origin: 'India', fssai: '10720068001002', storage: 'Store in cool, dry place.',
    ingredients: '100% pure coffee', nutritional: 'Calories: 2 per cup (without milk/sugar)',
    search_keywords: 'nescafe coffee instant classic strong',
    tags: ['coffee', 'instant', 'new', 'morning'],
    variants: [
      V('50g Jar', 'NES-50G', 120, 135, 40, 0.05, 'g', true, 1, { shelf_life: '18 Months' }),
      V('100g Jar', 'NES-100G', 220, 250, 25, 0.10, 'g', false, 2, { shelf_life: '18 Months' }),
      V('200g Jar', 'NES-200G', 420, 479, 15, 0.20, 'g', false, 3, { shelf_life: '18 Months' }),
    ],
  },

  // ── Cleaning ─────────────────────────────────────────────
  {
    name: 'Surf Excel Easy Wash', slug: 'surf-excel-easy-wash', cat: 'cleaning-household', brand: 'surf-excel',
    thumb: 'https://images.unsplash.com/photo-1585421514284-efb74c2b69ba?auto=format&fit=crop&w=400&q=80',
    desc: 'Surf Excel Easy Wash — tough on stains, gentle on hands.',
    short_desc: 'Detergent powder for easy hand wash.',
    price: 99, mrp: 115, stock: 120, featured: 0, best_seller: 1, new_arrival: 0, seasonal: 0, organic: 0, vegetarian: 1,
    rating: 4.3, reviews: 389, threshold: 20,
    country_of_origin: 'India', fssai: null, storage: 'Store in dry place.',
    ingredients: 'Sodium carbonate, surfactants, enzymes, fragrance', nutritional: null,
    search_keywords: 'surf excel detergent wash powder cleaning stain',
    tags: ['cleaning', 'detergent', 'laundry'],
    variants: [
      V('500g', 'SURF-500G', 99, 115, 60, 0.5, 'g', true, 1, { shelf_life: '24 Months', is_returnable: 1 }),
      V('1 kg', 'SURF-1KG', 179, 210, 40, 1.0, 'kg', false, 2, { shelf_life: '24 Months', is_returnable: 1 }),
      V('3 kg', 'SURF-3KG', 489, 580, 20, 3.0, 'kg', false, 3, { shelf_life: '24 Months', is_returnable: 1 }),
    ],
  },

  // ── Personal Care ────────────────────────────────────────
  {
    name: 'Colgate Strong Teeth', slug: 'colgate-strong-teeth', cat: 'personal-care', brand: 'colgate',
    thumb: 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&w=400&q=80',
    desc: 'Colgate Strong Teeth toothpaste with calcium and antibacterial protection.',
    short_desc: 'Calcium-fortified toothpaste.',
    price: 75, mrp: 82, stock: 150, featured: 0, best_seller: 1, new_arrival: 0, seasonal: 0, organic: 0, vegetarian: 1,
    rating: 4.4, reviews: 456, threshold: 25,
    country_of_origin: 'India', fssai: null, storage: 'Store below 30°C.',
    ingredients: 'Calcium carbonate, sorbitol, sodium lauryl sulfate, sodium fluoride', nutritional: null,
    search_keywords: 'colgate toothpaste strong teeth calcium oral care',
    tags: ['oral-care', 'toothpaste', 'daily'],
    variants: [
      V('100g', 'COL-100G', 45, 50, 70, 0.10, 'g', false, 1, { shelf_life: '24 Months', is_returnable: 1 }),
      V('200g', 'COL-200G', 75, 82, 50, 0.20, 'g', true, 2, { shelf_life: '24 Months', is_returnable: 1 }),
      V('500g Family', 'COL-500G', 175, 195, 30, 0.50, 'g', false, 3, { shelf_life: '24 Months', is_returnable: 1 }),
    ],
  },

  // ── Beverages ────────────────────────────────────────────
  {
    name: 'Pepsi', slug: 'pepsi', cat: 'beverages', brand: 'pepsi',
    thumb: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=400&q=80',
    desc: 'Refreshing Pepsi cola. Yeh dil maange more.',
    short_desc: 'Refreshing cola drink.',
    price: 45, mrp: 50, stock: 200, featured: 0, best_seller: 1, new_arrival: 0, seasonal: 0, organic: 0, vegetarian: 1,
    rating: 4.1, reviews: 234, threshold: 30,
    country_of_origin: 'India', fssai: '10720068000901', storage: 'Serve chilled. Refrigerate after opening.',
    ingredients: 'Carbonated water, sugar, caramel colour, phosphoric acid, caffeine', nutritional: 'Calories: 44 per 100ml, Sugar: 10.6g',
    search_keywords: 'pepsi cola cold drink beverage soda',
    tags: ['beverage', 'cold-drink', 'cola'],
    variants: [
      V('250ml Can', 'PEP-250CAN', 35, 40, 100, 0.25, 'ml', false, 1, { shelf_life: '6 Months' }),
      V('500ml Bottle', 'PEP-500ML', 45, 50, 70, 0.50, 'ml', true, 2, { shelf_life: '6 Months' }),
      V('2 Litre', 'PEP-2L', 99, 110, 30, 2.00, 'L', false, 3, { shelf_life: '6 Months' }),
    ],
  },
  {
    name: 'Coca-Cola', slug: 'coca-cola', cat: 'beverages', brand: 'coca-cola',
    thumb: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=400&q=80',
    desc: 'Thanda matlab Coca-Cola. Refreshing carbonated cola drink.',
    short_desc: 'Classic Coca-Cola cola.',
    price: 40, mrp: 45, stock: 180, featured: 0, best_seller: 1, new_arrival: 0, seasonal: 0, organic: 0, vegetarian: 1,
    rating: 4.2, reviews: 198, threshold: 30,
    country_of_origin: 'India', fssai: '10720068000902', storage: 'Serve chilled.',
    ingredients: 'Carbonated water, sugar, caramel colour, phosphoric acid, natural flavouring', nutritional: 'Calories: 42 per 100ml, Sugar: 10.6g',
    search_keywords: 'coca cola coke cold drink beverage',
    tags: ['beverage', 'cold-drink', 'cola', 'classic'],
    variants: [
      V('300ml Can', 'COKE-300CAN', 40, 45, 90, 0.30, 'ml', true, 1, { shelf_life: '6 Months' }),
      V('600ml Bottle', 'COKE-600ML', 65, 75, 60, 0.60, 'ml', false, 2, { shelf_life: '6 Months' }),
      V('2.25 Litre', 'COKE-225L', 119, 135, 30, 2.25, 'L', false, 3, { shelf_life: '6 Months' }),
    ],
  },
  // ── Extra products for fuller coverage ───────────────────
  {
    name: 'Organic Tattva Quinoa', slug: 'organic-quinoa', cat: 'pulses-lentils', brand: 'organic-tattva',
    thumb: 'https://images.unsplash.com/photo-1613758947307-f3b8f5d80711?auto=format&fit=crop&w=400&q=80',
    desc: 'Certified organic quinoa. Superfood packed with protein, fiber, and essential amino acids.',
    short_desc: 'Organic quinoa, high protein superfood.',
    price: 249, mrp: 299, stock: 35, featured: 1, best_seller: 0, new_arrival: 1, seasonal: 0, organic: 1, vegetarian: 1,
    rating: 4.5, reviews: 89, threshold: 8,
    country_of_origin: 'India', fssai: '10720068001101', storage: 'Store in airtight container.',
    ingredients: 'Organic quinoa seeds', nutritional: 'Calories: 368 per 100g, Protein: 14g, Fiber: 7g',
    search_keywords: 'quinoa organic superfood protein gluten free healthy',
    tags: ['organic', 'superfood', 'protein', 'gluten-free', 'new'],
    variants: [
      V('500g', 'OT-QIN-500', 249, 299, 20, 0.5, 'g', true, 1, { shelf_life: '12 Months', is_returnable: 1 }),
      V('1 kg', 'OT-QIN-1KG', 449, 549, 15, 1.0, 'kg', false, 2, { shelf_life: '12 Months', is_returnable: 1 }),
    ],
  },
  {
    name: 'Mother Dairy Classic Curd', slug: 'mother-dairy-curd', cat: 'dairy-breakfast', brand: 'mother-dairy',
    thumb: 'https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=400&q=80',
    desc: 'Mother Dairy classic set curd. Creamy, thick, and fresh daily.',
    short_desc: 'Fresh set curd by Mother Dairy.',
    price: 38, mrp: 42, stock: 65, featured: 0, best_seller: 0, new_arrival: 0, seasonal: 0, organic: 0, vegetarian: 1,
    rating: 4.1, reviews: 167, threshold: 15,
    country_of_origin: 'India', fssai: '10720068001201', storage: 'Keep refrigerated.',
    ingredients: 'Toned milk, lactic culture', nutritional: 'Calories: 58 per 100g, Protein: 3g',
    search_keywords: 'curd dahi mother dairy set fresh yogurt',
    tags: ['dairy', 'curd', 'fresh', 'probiotic'],
    variants: [
      V('400g Cup', 'MD-CURD-400', 38, 42, 35, 0.40, 'g', true, 1, { shelf_life: '5 Days' }),
      V('1 kg Bucket', 'MD-CURD-1KG', 85, 95, 30, 1.00, 'kg', false, 2, { shelf_life: '5 Days' }),
    ],
  },
];

// ── 5. CUSTOMER DATA ─────────────────────────────────────────────
const CUSTOMERS = [
  { name: 'Priya Sharma', email: 'priya@example.com', mobile: '8800000001',
    addresses: [
      { type: 'home', addr: '12-A, Marine Drive Apartments', addr2: 'Near Churchgate Station', city: 'Mumbai', state: 'Maharashtra', pin: '400020', landmark: 'Next to Wankhede Stadium', lat: 18.9339, lng: 72.8239 },
      { type: 'work', addr: '5th Floor, BKC Tower', addr2: 'Bandra Kurla Complex', city: 'Mumbai', state: 'Maharashtra', pin: '400051', landmark: 'Opposite Jio World Centre', lat: 19.0596, lng: 72.8656 },
    ],
  },
  { name: 'Rahul Mehta', email: 'rahul@example.com', mobile: '8800000002',
    addresses: [
      { type: 'home', addr: '45, MG Road, Koramangala 4th Block', addr2: null, city: 'Bangalore', state: 'Karnataka', pin: '560034', landmark: 'Near Forum Mall', lat: 12.9351, lng: 77.6245 },
    ],
  },
  { name: 'Ananya Singh', email: 'ananya@example.com', mobile: '8800000003',
    addresses: [
      { type: 'home', addr: '7/C, Connaught Place', addr2: 'Block F', city: 'Delhi', state: 'Delhi', pin: '110001', landmark: 'Near Palika Bazaar', lat: 28.6315, lng: 77.2167 },
      { type: 'work', addr: '202, Cyber Hub', addr2: 'DLF Phase 2', city: 'Gurugram', state: 'Haryana', pin: '122002', landmark: 'Beside Ambience Mall', lat: 28.4957, lng: 77.0887 },
    ],
  },
  { name: 'Vikram Patel', email: 'vikram@example.com', mobile: '8800000004',
    addresses: [
      { type: 'home', addr: '88, FC Road, Shivajinagar', addr2: null, city: 'Pune', state: 'Maharashtra', pin: '411004', landmark: 'Near Goodluck Chowk', lat: 18.5266, lng: 73.8431 },
    ],
  },
  { name: 'Sneha Nair', email: 'sneha@example.com', mobile: '8800000005',
    addresses: [
      { type: 'home', addr: '23, Anna Salai, T Nagar', addr2: 'Above Saravana Stores', city: 'Chennai', state: 'Tamil Nadu', pin: '600017', landmark: 'Near T Nagar Bus Stand', lat: 13.0404, lng: 80.2337 },
    ],
  },
  { name: 'Arjun Reddy', email: 'arjun@example.com', mobile: '8800000006',
    addresses: [
      { type: 'home', addr: '56, Banjara Hills, Road No. 12', addr2: 'Lane 3', city: 'Hyderabad', state: 'Telangana', pin: '500034', landmark: 'Near GVK One Mall', lat: 17.4156, lng: 78.4347 },
    ],
  },
  { name: 'Kavita Desai', email: 'kavita@example.com', mobile: '8800000007',
    addresses: [
      { type: 'home', addr: '14, Satellite Road, Jodhpur', addr2: 'Prahlad Nagar Extension', city: 'Ahmedabad', state: 'Gujarat', pin: '380015', landmark: 'Near Iscon Temple', lat: 23.0117, lng: 72.5255 },
      { type: 'work', addr: '601, Gift City Tower-1', addr2: 'GIFT SEZ', city: 'Gandhinagar', state: 'Gujarat', pin: '382355', landmark: 'GIFT City Main Gate', lat: 23.1592, lng: 72.6828 },
    ],
  },
  { name: 'Rohan Kapoor', email: 'rohan@example.com', mobile: '8800000008',
    addresses: [
      { type: 'home', addr: '22-B, Sector 18, Market Complex', addr2: null, city: 'Noida', state: 'Uttar Pradesh', pin: '201301', landmark: 'Near Atta Market', lat: 28.5700, lng: 77.3218 },
    ],
  },
  { name: 'Meera Joshi', email: 'meera@example.com', mobile: '8800000009',
    addresses: [
      { type: 'home', addr: '9, Jubilee Hills, Check Post', addr2: 'Near KBR Park', city: 'Hyderabad', state: 'Telangana', pin: '500033', landmark: 'KBR Park Main Gate', lat: 17.4264, lng: 78.4134 },
    ],
  },
  { name: 'Aditya Verma', email: 'aditya@example.com', mobile: '8800000010',
    addresses: [
      { type: 'home', addr: '31, Civil Lines, Hazratganj', addr2: null, city: 'Lucknow', state: 'Uttar Pradesh', pin: '226001', landmark: 'Near Sahara Ganj Mall', lat: 26.8520, lng: 80.9383 },
      { type: 'other', addr: '4, Gomti Nagar Extension', addr2: 'Shaheed Path', city: 'Lucknow', state: 'Uttar Pradesh', pin: '226010', landmark: 'Near Lulu Mall', lat: 26.8362, lng: 81.0059 },
    ],
  },
];

// ── 6. DELIVERY PARTNERS ─────────────────────────────────────────
const DELIVERY_PARTNERS = [
  { name: 'Ravi Kumar', email: 'ravi.delivery@example.com', mobile: '9900000001', vehicle: 'bike', reg: 'DL-12-AB-1234', license: 'DL-20210012345', lat: 28.6139, lng: 77.2090, available: 1 },
  { name: 'Suresh Yadav', email: 'suresh.delivery@example.com', mobile: '9900000002', vehicle: 'bike', reg: 'MH-02-CD-5678', license: 'MH-20200067890', lat: 19.0760, lng: 72.8777, available: 1 },
  { name: 'Mohammed Altaf', email: 'altaf.delivery@example.com', mobile: '9900000003', vehicle: 'van', reg: 'KA-01-EF-9012', license: 'KA-20190034567', lat: 12.9716, lng: 77.5946, available: 0 },
  { name: 'Deepak Tiwari', email: 'deepak.delivery@example.com', mobile: '9900000004', vehicle: 'bike', reg: 'UP-32-GH-3456', license: 'UP-20220056789', lat: 26.8467, lng: 80.9462, available: 1 },
];

// ── 7. COUPONS ────────────────────────────────────────────────────


// ─────────────────────────────────────────────────────────────────
// MAIN SEED
// ─────────────────────────────────────────────────────────────────
async function seed() {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    console.log('\n🌱 Starting full seed (v2)...\n');

    // ═══════════════════════════════════════════════════════════
    // PHASE 0 — Nuclear Clean
    // ═══════════════════════════════════════════════════════════
    console.log('0. Cleaning all tables...');
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');
    const TABLES = [
      'restock_alerts', 'wishlists', 'order_timeline', 'order_items', 'orders',
      'cart_items', 'carts', 'inventory_logs', 'batches',
      'product_tags', 'product_images', 'product_variants', 'products',
      'categories', 'brands', 'coupons', 'coupon_usage',
      'customer_saved_payments', 'customer_addresses', 'customers',
      'drivers', 'admin_profiles',
      'role_permissions', 'roles',
      'users',
      'settings', 'delivery_slots', 'serviceable_pincodes', 'audit_logs',
      'banners', 'reviews', 'review_images', 'review_helpful_votes',
      'product_questions', 'question_answers', 'answer_helpful_votes',
      'cms_pages', 'offers'
    ];
    for (const t of TABLES) {
      try { await conn.query(`TRUNCATE TABLE \`${t}\``); } catch { /* table may not exist yet */ }
    }
    await conn.query('SET FOREIGN_KEY_CHECKS = 1');
    console.log(`   ✅ Truncated ${TABLES.length} tables`);

    // ═══════════════════════════════════════════════════════════
    // PHASE 1 — Roles & Permissions
    // ═══════════════════════════════════════════════════════════
    console.log('1. Seeding roles & permissions...');
    const roleId = {};
    for (const r of ROLES) {
      const [res] = await conn.query(
        `INSERT INTO roles (name, description, is_super_admin, is_system) VALUES (?,?,?,?)`,
        [r.name, r.description, r.is_super_admin, r.is_system]
      );
      roleId[r.name] = res.insertId;
      for (const p of r.perms) {
        await conn.query(
          `INSERT INTO role_permissions (role_id, module, actions) VALUES (?,?,?)`,
          [res.insertId, p.module, JSON.stringify(p.actions)]
        );
      }
    }
    console.log(`   ✅ ${ROLES.length} roles with permissions`);

    // ═══════════════════════════════════════════════════════════
    // PHASE 2 — Users (Admin + Customers + Delivery Partners)
    // ═══════════════════════════════════════════════════════════
    console.log('2. Seeding users...');
    const adminHash = await bcrypt.hash('Admin@1234', 10);
    const custHash = await bcrypt.hash('Test@1234', 10);
    const driverHash = await bcrypt.hash('Driver@1234', 10);

    // ── Super Admin ──
    const [saRes] = await conn.query(
      `INSERT INTO users (name, email, password, role, status, admin_role_id) VALUES (?,?,?,?,?,?)`,
      ['Super Admin', 'admin@groceryhub.com', adminHash, 'super_admin', 'active', roleId['Super Admin']]
    );
    const superAdminId = saRes.insertId;
    await conn.query(
      `INSERT INTO admin_profiles (user_id, name, email, admin_role_id, email_verified, mobile, last_login) VALUES (?,?,?,?,1,?,NOW())`,
      [superAdminId, 'Super Admin', 'admin@groceryhub.com', roleId['Super Admin'], '9999000001']
    );

    // ── Store Manager ──
    const [smRes] = await conn.query(
      `INSERT INTO users (name, email, password, role, status, mobile, admin_role_id) VALUES (?,?,?,?,?,?,?)`,
      ['Rajesh Gupta', 'manager@groceryhub.com', adminHash, 'admin', 'active', '9999000002', roleId['Store Manager']]
    );
    await conn.query(
      `INSERT INTO admin_profiles (user_id, name, email, admin_role_id, email_verified, mobile, last_login) VALUES (?,?,?,?,1,?,NOW())`,
      [smRes.insertId, 'Rajesh Gupta', 'manager@groceryhub.com', roleId['Store Manager'], '9999000002']
    );

    // ── Warehouse Staff ──
    const [wsRes] = await conn.query(
      `INSERT INTO users (name, email, password, role, status, mobile, admin_role_id) VALUES (?,?,?,?,?,?,?)`,
      ['Amit Warehouse', 'warehouse@groceryhub.com', adminHash, 'admin', 'active', '9999000003', roleId['Warehouse Staff']]
    );
    await conn.query(
      `INSERT INTO admin_profiles (user_id, name, email, admin_role_id, email_verified, mobile, last_login) VALUES (?,?,?,?,1,?,NOW())`,
      [wsRes.insertId, 'Amit Warehouse', 'warehouse@groceryhub.com', roleId['Warehouse Staff'], '9999000003']
    );

    // ── Customer Support ──
    const [csRes] = await conn.query(
      `INSERT INTO users (name, email, password, role, status, mobile, admin_role_id) VALUES (?,?,?,?,?,?,?)`,
      ['Customer Support', 'support@groceryhub.com', adminHash, 'admin', 'active', '9999000004', roleId['Customer Support']]
    );
    await conn.query(
      `INSERT INTO admin_profiles (user_id, name, email, admin_role_id, email_verified, mobile, last_login) VALUES (?,?,?,?,1,?,NOW())`,
      [csRes.insertId, 'Customer Support', 'support@groceryhub.com', roleId['Customer Support'], '9999000004']
    );

    console.log('   ✅ 4 admin/staff users + profiles');

    // ── Customers ──
    const custUserId = [];
    const custAddrId = [];
    for (const c of CUSTOMERS) {
      const userJoined = ago(rnd(1, 180));
      const [uRes] = await conn.query(
        `INSERT INTO users (name, email, password, mobile, role, status, created_at) VALUES (?,?,?,?,?,?,?)`,
        [c.name, c.email, custHash, c.mobile, 'customer', 'active', userJoined]
      );
      const uid = uRes.insertId;
      custUserId.push(uid);

      // Customer profile
      await conn.query(
        `INSERT INTO customers (user_id, name, email, mobile, email_verified, created_at, last_login) VALUES (?,?,?,?,1,?,?)`,
        [uid, c.name, c.email, c.mobile, userJoined, ago(rnd(0, 10))]
      );
      const [[custRow]] = await conn.query('SELECT id FROM customers WHERE user_id=?', [uid]);
      const cid = custRow.id;

      // Addresses
      let firstAddrId = null;
      for (let ai = 0; ai < c.addresses.length; ai++) {
        const a = c.addresses[ai];
        const [aRes] = await conn.query(
          `INSERT INTO customer_addresses (customer_id, type, name, mobile, address_line1, address_line2, city, state, pincode, landmark, is_default, lat, lng)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
          [cid, a.type, c.name, c.mobile, a.addr, a.addr2, a.city, a.state, a.pin, a.landmark, ai === 0 ? 1 : 0, a.lat, a.lng]
        );
        if (ai === 0) firstAddrId = aRes.insertId;
      }
      custAddrId.push(firstAddrId);
    }
    console.log(`   ✅ ${CUSTOMERS.length} customers + ${CUSTOMERS.reduce((s, c) => s + c.addresses.length, 0)} addresses`);

    // ── Delivery Partners ──
    for (const dp of DELIVERY_PARTNERS) {
      const [dpRes] = await conn.query(
        `INSERT INTO users (name, email, password, mobile, role, status) VALUES (?,?,?,?,?,?)`,
        [dp.name, dp.email, driverHash, dp.mobile, 'deliveryPartner', 'active']
      );
      await conn.query(
        `INSERT INTO drivers (user_id, name, email, mobile, vehicle_type, registration_number, license_number, current_lat, current_lng, is_available, location_updated_at, last_login)
         VALUES (?,?,?,?,?,?,?,?,?,?,NOW(),?)`,
        [dpRes.insertId, dp.name, dp.email, dp.mobile, dp.vehicle, dp.reg, dp.license, dp.lat, dp.lng, dp.available, ago(rnd(0, 3))]
      );
    }
    console.log(`   ✅ ${DELIVERY_PARTNERS.length} delivery partners`);

    // ═══════════════════════════════════════════════════════════
    // PHASE 3 — Brands
    // ═══════════════════════════════════════════════════════════
    console.log('3. Seeding brands...');
    const brandId = {};
    for (const b of BRANDS) {
      const [res] = await conn.query(
        `INSERT INTO brands (name, slug, description, country, website, is_active, is_featured) VALUES (?,?,?,?,?,1,?)`,
        [b.name, b.slug, b.description, b.country, b.website, b.is_featured]
      );
      brandId[b.slug] = res.insertId;
    }
    console.log(`   ✅ ${BRANDS.length} brands`);

    // ═══════════════════════════════════════════════════════════
    // PHASE 4 — Categories
    // ═══════════════════════════════════════════════════════════
    console.log('4. Seeding categories (parents + subs)...');
    const catId = {};
    let subCount = 0;
    for (const c of CATEGORIES) {
      const [res] = await conn.query(
        `INSERT INTO categories (name, slug, image, sort_order, is_active, is_featured) VALUES (?,?,?,?,1,?)`,
        [c.name, c.slug, c.image, c.sort_order, c.is_featured]
      );
      catId[c.slug] = res.insertId;

      // Sub-categories
      for (const sub of (c.subs || [])) {
        const [sRes] = await conn.query(
          `INSERT INTO categories (name, slug, parent_id, sort_order, is_active, is_featured) VALUES (?,?,?,?,1,0)`,
          [sub.name, sub.slug, res.insertId, sub.sort_order]
        );
        catId[sub.slug] = sRes.insertId;
        subCount++;
      }
    }
    console.log(`   ✅ ${CATEGORIES.length} parent categories + ${subCount} sub-categories`);

    // ═══════════════════════════════════════════════════════════
    // PHASE 5 — Products + Variants + Tags + Images
    // ═══════════════════════════════════════════════════════════
    console.log('5. Seeding products + variants + tags + images...');
    const prodId = {};
    const varId = {};
    let vTotal = 0, tagTotal = 0;

    for (const p of PRODUCTS) {
      const cid = catId[p.cat] || 1;
      const bid = brandId[p.brand] || 1;
      const discPct = p.mrp > 0 ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0;

      const [pRes] = await conn.query(`
        INSERT INTO products
          (name, slug, description, short_description, category_id, brand_id, thumbnail,
           price, mrp, discount_percent, has_variants, stock, low_stock_threshold,
           track_inventory, is_active, is_featured, is_best_seller, is_new_arrival,
           is_seasonal, is_organic, is_vegetarian, average_rating, total_reviews, status,
           country_of_origin, fssai_number, storage_instructions, ingredients,
           nutritional_info, search_keywords, created_by)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,1,1,?,?,?,?,?,?,?,?,'active',?,?,?,?,?,?,?)`,
        [p.name, p.slug, p.desc, p.short_desc, cid, bid, p.thumb,
          p.price, p.mrp, discPct, p.variants.length > 0 ? 1 : 0,
          p.stock, p.threshold,
          p.featured, p.best_seller, p.new_arrival, p.seasonal, p.organic, p.vegetarian ?? 1,
          p.rating, p.reviews,
          p.country_of_origin, p.fssai, p.storage, p.ingredients, p.nutritional, p.search_keywords,
          superAdminId]
      );
      prodId[p.slug] = pRes.insertId;

      // Product images (2-3 images per product)
      await conn.query('INSERT INTO product_images (product_id, url, sort_order) VALUES (?,?,0)', [pRes.insertId, p.thumb]);
      await conn.query('INSERT INTO product_images (product_id, url, sort_order) VALUES (?,?,1)',
        [pRes.insertId, p.thumb.replace('w=400', 'w=800')]);

      // Product tags
      for (const tag of (p.tags || [])) {
        await conn.query('INSERT INTO product_tags (product_id, tag) VALUES (?,?)', [pRes.insertId, tag]);
        tagTotal++;
      }

      // Variants
      for (const v of p.variants) {
        const [vRes] = await conn.query(`
          INSERT INTO product_variants
            (product_id, name, pack_label, sku, price, mrp, discount_percent, gst, stock,
             quantity, weight, unit, delivery_eta, shelf_life, status,
             is_default, is_returnable, barcode, display_order)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
          [pRes.insertId, v.name, v.pack_label, v.sku, v.price, v.mrp,
            v.discount_percent, v.gst, v.stock,
            v.quantity, v.weight, v.unit,
            v.delivery_eta, v.shelf_life, v.status,
            v.is_default, v.is_returnable, v.barcode, v.display_order]
        );
        varId[v.sku] = vRes.insertId;
        vTotal++;
      }
    }
    console.log(`   ✅ ${PRODUCTS.length} products, ${vTotal} variants, ${tagTotal} tags`);

    // ═══════════════════════════════════════════════════════════
    // PHASE 6 — Orders (ALL 9 statuses, 60-day spread)
    // ═══════════════════════════════════════════════════════════
    console.log('6. Seeding orders (all 9 statuses)...');
    const DELIVERY_AGENTS = DELIVERY_PARTNERS.map(d => d.name);
    const CANCEL_REASONS = ['Changed my mind', 'Found better price elsewhere', 'Ordered by mistake', 'Delivery taking too long', 'Item no longer needed'];
    const RETURN_REASONS = ['Received damaged product', 'Wrong item delivered', 'Quality not as expected'];
    const CUSTOMER_NOTES = ['Please deliver before 10 AM', 'Ring doorbell twice', 'Leave at door if not home', 'Call before delivery', null, null, null, null];
    const ADMIN_NOTES = ['VIP customer — priority delivery', 'Fragile items, handle with care', null, null, null, null];
    const COUPON_POOL = ['SAVE10', 'FLAT50', 'FLAT100', 'MEGA20', 'DIWALI30', 'HOLI25'];

    const STATUS_COMBOS = [
      // 60 delivered (revenue backbone — 1 per day for 60 days)
      ...Array.from({ length: 60 }, (_, i) => ({ daysBack: i + 1, status: 'delivered', payStatus: 'paid', payMethod: pick(['cod', 'upi', 'creditCard', 'netBanking']), custIdx: i % CUSTOMERS.length })),
      // sprinkle 40 random delivered
      ...Array.from({ length: 40 }, (_, i) => ({ daysBack: rnd(1, 40), status: 'delivered', payStatus: 'paid', payMethod: pick(['cod', 'upi']), custIdx: rnd(0, CUSTOMERS.length - 1) })),
      // 10 pending
      ...Array.from({ length: 10 }, (_, i) => ({ daysBack: rnd(0, 2), status: 'pending', payStatus: 'pending', payMethod: pick(['cod', 'upi']), custIdx: rnd(0, CUSTOMERS.length - 1) })),
      // 8 confirmed
      ...Array.from({ length: 8 }, (_, i) => ({ daysBack: rnd(0, 3), status: 'confirmed', payStatus: pick(['pending', 'paid']), payMethod: pick(['cod', 'upi', 'creditCard']), custIdx: rnd(0, CUSTOMERS.length - 1) })),
      // 6 packed
      ...Array.from({ length: 6 }, (_, i) => ({ daysBack: rnd(0, 2), status: 'packed', payStatus: 'paid', payMethod: pick(['upi', 'creditCard']), custIdx: rnd(0, CUSTOMERS.length - 1) })),
      // 4 readyForDispatch
      ...Array.from({ length: 4 }, (_, i) => ({ daysBack: rnd(0, 1), status: 'readyForDispatch', payStatus: 'paid', payMethod: 'upi', custIdx: rnd(0, CUSTOMERS.length - 1) })),
      // 5 outForDelivery
      ...Array.from({ length: 5 }, (_, i) => ({ daysBack: 0, status: 'outForDelivery', payStatus: 'paid', payMethod: pick(['cod', 'upi']), custIdx: rnd(0, CUSTOMERS.length - 1) })),
      // 10 cancelled
      ...Array.from({ length: 10 }, (_, i) => ({ daysBack: rnd(2, 60), status: 'cancelled', payStatus: pick(['refunded', 'pending']), payMethod: pick(['upi', 'creditCard', 'cod']), custIdx: rnd(0, CUSTOMERS.length - 1) })),
      // 5 returned
      ...Array.from({ length: 5 }, (_, i) => ({ daysBack: rnd(5, 60), status: 'returned', payStatus: 'paid', payMethod: 'upi', custIdx: rnd(0, CUSTOMERS.length - 1) })),
      // 8 refunded
      ...Array.from({ length: 8 }, (_, i) => ({ daysBack: rnd(3, 60), status: 'refunded', payStatus: 'refunded', payMethod: pick(['upi', 'creditCard']), custIdx: rnd(0, CUSTOMERS.length - 1) })),
    ];

    let ordersSeeded = 0;
    const productList = PRODUCTS.map(p => ({ ...p, dbId: prodId[p.slug] }));
    const SLOTS = [
      { label: 'Morning (8 AM – 12 PM)', startTime: '08:00', endTime: '12:00' },
      { label: 'Afternoon (12 PM – 4 PM)', startTime: '12:00', endTime: '16:00' },
      { label: 'Evening (4 PM – 8 PM)', startTime: '16:00', endTime: '20:00' },
    ];

    for (const sc of STATUS_COMBOS) {
      const uid = custUserId[sc.custIdx];
      const cust = CUSTOMERS[sc.custIdx];
      const addr = cust.addresses[0]; // Use primary address

      // Pick 1–4 random products
      const shuffled = pickN(productList, rnd(1, 4));
      const items = [];
      for (const p of shuffled) {
        const v = p.variants && p.variants.length > 0 ? pick(p.variants) : null;
        const price = v ? v.price : p.price;
        const mrp = v ? v.mrp : p.mrp;
        const qty = rnd(1, 3);
        const vid = v ? varId[v.sku] : null;
        items.push({
          product_id: p.dbId, variant_id: vid,
          name: p.name + (v ? ` - ${v.name}` : ''), image: p.thumb,
          variant_name: v?.name || null, sku: v?.sku || null,
          quantity: qty, price, mrp,
        });
      }

      const subtotal = round2(items.reduce((s, i) => s + i.price * i.quantity, 0));
      const mrpTotal = round2(items.reduce((s, i) => s + i.mrp * i.quantity, 0));
      const discount = round2(mrpTotal - subtotal);

      // Coupon (~30% of orders)
      const useCoupon = Math.random() < 0.3;
      const couponCode = useCoupon ? pick(COUPON_POOL) : null;
      const couponDiscount = useCoupon ? round2(Math.min(subtotal * 0.1, rnd(20, 80))) : 0;

      const afterDiscount = Math.max(0, subtotal - couponDiscount);
      const deliveryCharge = afterDiscount >= 499 ? 0 : 40;
      const total = round2(afterDiscount + deliveryCharge);
      const createdAt = ago(sc.daysBack);
      const orderIdStr = `GH${createdAt.getFullYear()}${String(createdAt.getMonth() + 1).padStart(2, '0')}${String(createdAt.getDate()).padStart(2, '0')}${uid6()}`;

      const slot = pick(SLOTS);
      const paidAt = sc.payStatus === 'paid' || sc.payStatus === 'refunded' ? new Date(createdAt.getTime() + rnd(5, 30) * 60_000) : null;
      const deliveredAt = sc.status === 'delivered' ? new Date(createdAt.getTime() + rnd(24, 72) * 3600_000) : null;
      const cancelledAt = sc.status === 'cancelled' ? new Date(createdAt.getTime() + rnd(10, 60) * 60_000) : null;
      const refundAmt = ['refunded', 'cancelled'].includes(sc.status) && sc.payStatus === 'refunded' ? total : 0;
      const agent = ['outForDelivery', 'delivered'].includes(sc.status) ? pick(DELIVERY_AGENTS) : null;
      const cancelReason = sc.status === 'cancelled' ? pick(CANCEL_REASONS) : null;
      const returnReason = sc.status === 'returned' ? pick(RETURN_REASONS) : null;
      const customerNote = pick(CUSTOMER_NOTES);
      const adminNote = pick(ADMIN_NOTES);

      const [or] = await conn.query(`
        INSERT INTO orders
          (order_id, user_id, subtotal, mrp_total, discount, offer_discount,
           delivery_charge, total, coupon_code, coupon_discount,
           address_name, address_mobile, address_line1, address_line2,
           address_city, address_state, address_pincode, address_landmark,
           slot_label, slot_start_time, slot_end_time,
           status, payment_method, payment_status,
           created_at, updated_at, expected_delivery_date,
           paid_at, delivered_at, delivery_agent,
           cancellation_reason, cancelled_by, cancelled_at,
           refund_amount, customer_note, admin_note)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [orderIdStr, uid, subtotal, mrpTotal, discount, 0,
          deliveryCharge, total, couponCode, couponDiscount,
          cust.name, cust.mobile, addr.addr, addr.addr2 || null,
          addr.city, addr.state, addr.pin, addr.landmark || null,
          slot.label, slot.startTime, slot.endTime,
          sc.status, sc.payMethod, sc.payStatus,
          createdAt, createdAt, future(rnd(1, 3)),
          paidAt, deliveredAt, agent,
          cancelReason, sc.status === 'cancelled' ? pick(['customer', 'admin']) : null, cancelledAt,
          refundAmt, customerNote, adminNote]
      );
      const dbOId = or.insertId;

      // Order items
      for (const item of items) {
        await conn.query(
          `INSERT INTO order_items
             (order_id, product_id, variant_id, name, image, variant_name, sku, quantity, price, mrp)
           VALUES (?,?,?,?,?,?,?,?,?,?)`,
          [dbOId, item.product_id, item.variant_id, item.name, item.image,
            item.variant_name, item.sku, item.quantity, item.price, item.mrp]
        );
      }

      // Timeline events
      const tl = [['pending', 'Order placed successfully', createdAt]];
      const addTL = (status, msg, offsetMs) =>
        tl.push([status, msg, new Date(createdAt.getTime() + offsetMs)]);

      if (['confirmed', 'packed', 'readyForDispatch', 'outForDelivery', 'delivered'].includes(sc.status))
        addTL('confirmed', 'Order confirmed by store', 15 * 60_000);
      if (['packed', 'readyForDispatch', 'outForDelivery', 'delivered'].includes(sc.status))
        addTL('packed', 'Items packed and ready for dispatch', 2 * 3600_000);
      if (['readyForDispatch', 'outForDelivery', 'delivered'].includes(sc.status))
        addTL('readyForDispatch', 'Ready for dispatch — awaiting pickup', 4 * 3600_000);
      if (['outForDelivery', 'delivered'].includes(sc.status))
        addTL('outForDelivery', `Out for delivery with ${agent || 'delivery partner'}`, 24 * 3600_000);
      if (sc.status === 'delivered')
        addTL('delivered', 'Delivered successfully', rnd(36, 72) * 3600_000);
      if (sc.status === 'cancelled')
        addTL('cancelled', cancelReason || 'Order cancelled', rnd(10, 60) * 60_000);
      if (sc.status === 'returned') {
        addTL('confirmed', 'Order confirmed', 15 * 60_000);
        addTL('packed', 'Items packed', 2 * 3600_000);
        addTL('outForDelivery', 'Out for delivery', 24 * 3600_000);
        addTL('delivered', 'Delivered', 48 * 3600_000);
        addTL('returned', returnReason || 'Return initiated by customer', rnd(3, 7) * 86_400_000);
      }
      if (sc.status === 'refunded')
        addTL('refunded', 'Refund processed to original payment method', rnd(3, 10) * 86_400_000);

      for (const [st, msg, dt] of tl) {
        await conn.query(
          'INSERT INTO order_timeline (order_id, status, message, created_at) VALUES (?,?,?,?)',
          [dbOId, st, msg, dt]
        );
      }
      ordersSeeded++;
    }
    console.log(`   ✅ ${ordersSeeded} orders (all 9 statuses)`);

    // ═══════════════════════════════════════════════════════════
    // PHASE 7 — Inventory Logs + Batches
    // ═══════════════════════════════════════════════════════════
    console.log('7. Seeding inventory logs + batches...');
    let logs = 0, batchCount = 0;
    const LOG_TYPES = ['stockIn', 'purchase', 'stockOut', 'adjustment', 'damage'];
    const LOG_REASONS = {
      stockIn: 'Initial stock received from vendor',
      purchase: 'Purchased from wholesale market',
      stockOut: 'Order dispatch',
      adjustment: 'Physical stock count — corrected',
      damage: 'Damaged goods written off',
    };

    for (const p of PRODUCTS) {
      const pid = prodId[p.slug];
      if (!pid) continue;

      const isFresh = p.cat === 'fruits-vegetables' || p.cat === 'dairy-breakfast';
      const expiryDays = isFresh ? rnd(3, 14) : rnd(90, 365);

      // Initial stock-in log
      const initQty = p.stock + rnd(20, 80);
      const batchNo = `BATCH-${uid6()}`;
      await conn.query(
        `INSERT INTO inventory_logs
           (product_id, type, quantity, previous_stock, new_stock, reason, batch_number, expiry_date, created_by, created_at)
         VALUES (?, 'stockIn', ?, 0, ?, ?, ?, ?, ?, ?)`,
        [pid, initQty, initQty, LOG_REASONS.stockIn, batchNo, future(expiryDays), superAdminId, ago(rnd(25, 55))]
      );
      logs++;

      // Batch record
      await conn.query(
        `INSERT INTO batches
           (product_id, batch_number, received_quantity, available_quantity, expiry_date, created_by, created_at)
         VALUES (?,?,?,?,?,?,?)`,
        [pid, batchNo, initQty, p.stock, future(expiryDays), superAdminId, ago(rnd(25, 55))]
      );
      batchCount++;

      // 2–4 more movement logs
      for (let i = 0; i < rnd(2, 4); i++) {
        const type = pick(LOG_TYPES);
        const qty = rnd(5, 30);
        const isIn = type === 'stockIn' || type === 'purchase';
        await conn.query(
          `INSERT INTO inventory_logs
             (product_id, type, quantity, previous_stock, new_stock, reason, created_by, created_at)
           VALUES (?,?,?,?,?,?,?,?)`,
          [pid, type, qty, p.stock, Math.max(0, p.stock + (isIn ? qty : -qty)),
            LOG_REASONS[type], superAdminId, ago(rnd(1, 24))]
        );
        logs++;
      }

      // Variant-level logs
      for (const v of (p.variants || [])) {
        const vid = varId[v.sku];
        if (!vid) continue;
        await conn.query(
          `INSERT INTO inventory_logs
             (product_id, variant_id, type, quantity, previous_stock, new_stock, reason, created_by, created_at)
           VALUES (?, ?, 'stockIn', ?, 0, ?, 'Initial variant stock received', ?, ?)`,
          [pid, vid, v.stock, v.stock, superAdminId, ago(rnd(15, 40))]
        );
        logs++;
      }
    }

    // Near-expiry batches for "Expiring Soon" tab
    const freshProds = PRODUCTS.filter(p => ['fruits-vegetables', 'dairy-breakfast'].includes(p.cat));
    for (let i = 0; i < 8; i++) {
      const p = pick(freshProds);
      const pid = prodId[p.slug];
      if (!pid) continue;
      await conn.query(
        `INSERT INTO batches
           (product_id, batch_number, received_quantity, available_quantity, expiry_date, created_by, created_at)
         VALUES (?,?,?,?,?,?,NOW())`,
        [pid, `EXPIRY-${uid6()}`, rnd(10, 40), rnd(2, 12), future(rnd(1, 7)), superAdminId]
      );
      batchCount++;
    }
    console.log(`   ✅ ${logs} inventory logs, ${batchCount} batches`);



    // ═══════════════════════════════════════════════════════════
    // PHASE 9 — Wishlists
    // ═══════════════════════════════════════════════════════════
    console.log('9. Seeding wishlists...');
    let wCount = 0;
    for (let ci = 0; ci < custUserId.length; ci++) {
      const uid = custUserId[ci];
      const wishItems = pickN(PRODUCTS, rnd(3, 6));
      for (const p of wishItems) {
        const pid = prodId[p.slug];
        if (pid) {
          await conn.query(
            'INSERT IGNORE INTO wishlists (user_id, product_id) VALUES (?,?)',
            [uid, pid]
          );
          wCount++;
        }
      }
    }
    console.log(`   ✅ ${wCount} wishlist entries`);

    // ═══════════════════════════════════════════════════════════
    // PHASE 10 — Restock Alerts
    // ═══════════════════════════════════════════════════════════
    console.log('10. Seeding restock alerts...');
    let alertCount = 0;
    // Find out-of-stock or low-stock products
    const lowStockProds = PRODUCTS.filter(p => p.stock <= p.threshold);
    for (const p of lowStockProds) {
      const pid = prodId[p.slug];
      if (!pid) continue;
      // 2-3 customers request restock alert
      const alertCusts = pickN(custUserId, rnd(2, 3));
      for (const uid of alertCusts) {
        await conn.query(
          `INSERT INTO restock_alerts (product_id, variant_id, user_id, status) VALUES (?,NULL,?,?)`,
          [pid, uid, pick(['pending', 'pending', 'notified'])]
        );
        alertCount++;
      }
    }
    console.log(`   ✅ ${alertCount} restock alerts`);

    // ═══════════════════════════════════════════════════════════
    // COMMIT
    // ═══════════════════════════════════════════════════════════
    await conn.commit();

    // Final counts
    const [[pC]] = await conn.query('SELECT COUNT(*) c FROM products');
    const [[oC]] = await conn.query('SELECT COUNT(*) c FROM orders');
    const [[vC]] = await conn.query('SELECT COUNT(*) c FROM product_variants');
    const [[lC]] = await conn.query('SELECT COUNT(*) c FROM inventory_logs');
    const [[bC]] = await conn.query('SELECT COUNT(*) c FROM batches');
    const [[rC]] = await conn.query('SELECT COUNT(*) c FROM roles');
    const [[dC]] = await conn.query('SELECT COUNT(*) c FROM drivers');
    const [[cpC]] = await conn.query('SELECT COUNT(*) c FROM coupons');
    const [[tgC]] = await conn.query('SELECT COUNT(*) c FROM product_tags');
    const [[raC]] = await conn.query('SELECT COUNT(*) c FROM restock_alerts');

    
  // ════════════════════════════════════════════════════════
  // APPENDED SQL MODULES
  // ════════════════════════════════════════════════════════
  console.log('📐 Applying appended SQL...');
  const appendedSql = `
-- ============================================================
-- GroceryHub — Demo Seed Data for New Modules
-- Run: mysql -u root -p groceryhub < seed-demo-data.sql
-- ============================================================

SET FOREIGN_KEY_CHECKS = 0;

-- ─── DELIVERY SLOTS ──────────────────────────────────────────
INSERT IGNORE INTO delivery_slots (label, start_time, end_time, is_active, sort_order) VALUES
('Morning Slot',    '07:00', '11:00', 1, 1),
('Afternoon Slot',  '12:00', '16:00', 1, 2),
('Evening Slot',    '17:00', '21:00', 1, 3),
('Late Night Slot', '21:00', '23:30', 1, 4);

-- ─── SETTINGS UPDATE ────────────────────────────────────────
UPDATE settings SET
  site_store_name = 'GroceryHub',
  site_currency = 'INR',
  delivery_charge = 40.00,
  free_delivery_threshold = 499.00,
  min_order_amount = 99.00,
  estimated_delivery_time = '2-4 hours',
  contact_email = 'support@groceryhub.in',
  contact_phone = '+91-98765-43210',
  contact_address = '12, Green Park, New Delhi - 110016',
  social_instagram = 'https://instagram.com/groceryhub',
  social_facebook = 'https://facebook.com/groceryhub'
WHERE \`key\` = 'global';

-- ─── BANNERS ──────────────────────────────────────────────────
-- Delete old banners first to avoid duplicates on re-run
DELETE FROM banners WHERE title IN (
  'Fresh Fruits & Vegetables',
  'Organic Week Special',
  'Bakery & Dairy Deals',
  'Festival Bonanza'
);

INSERT INTO banners (title, subtitle, image, type, link, is_active, sort_order, start_date, end_date) VALUES
(
  'Fresh Fruits & Vegetables',
  'Farm-to-door freshness every single day. Free delivery on orders above ₹499.',
  'https://images.unsplash.com/photo-1610348725531-843dff563e2c?auto=format&fit=crop&w=1400&q=80',
  'homepage',
  '/category/fruits-vegetables',
  1, 1, NOW(), DATE_ADD(NOW(), INTERVAL 90 DAY)
),
(
  'Organic Week Special',
  'Up to 25% off on all certified organic products this week only.',
  'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1400&q=80',
  'homepage',
  '/shop?isOrganic=true',
  1, 2, NOW(), DATE_ADD(NOW(), INTERVAL 7 DAY)
),
(
  'Bakery & Dairy Deals',
  'Crispy croissants, fresh milk, artisan breads — picked every morning.',
  'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=1400&q=80',
  'homepage',
  '/category/bakery',
  1, 3, NOW(), DATE_ADD(NOW(), INTERVAL 30 DAY)
),
(
  'Festival Bonanza',
  'Celebrate the season with exclusive festive deals on dry fruits, sweets & more.',
  'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?auto=format&fit=crop&w=1400&q=80',
  'offer',
  '/offers',
  1, 1, NOW(), DATE_ADD(NOW(), INTERVAL 14 DAY)
);

-- ─── OFFERS ──────────────────────────────────────────────────
DELETE FROM offers WHERE title IN (
  'Mega Flash Sale',
  'Buy 1 Get 1 Free — Dairy',
  'Independence Day Special',
  'Fresh Fruits Discount',
  'Weekend Bundle Deal'
);

INSERT INTO offers (type, title, description, discount_type, discount_value, max_discount, min_purchase, start_date, end_date, is_active, sort_order) VALUES
(
  'flashSale',
  'Mega Flash Sale',
  'Flat 30% off on everything in the store! Limited time, grab it now.',
  'percentage', 30.00, 300.00, 199.00,
  NOW(), DATE_ADD(NOW(), INTERVAL 2 DAY),
  1, 1
),
(
  'bogo',
  'Buy 1 Get 1 Free — Dairy',
  'Buy any dairy product and get another one absolutely free. Valid on all milk, paneer & curd products.',
  'percentage', 0.00, NULL, 0.00,
  NOW(), DATE_ADD(NOW(), INTERVAL 7 DAY),
  1, 2
),
(
  'festival',
  'Independence Day Special',
  'Celebrate the spirit of India with 25% off on all snacks, beverages and packaged foods.',
  'percentage', 25.00, 150.00, 199.00,
  NOW(), DATE_ADD(NOW(), INTERVAL 15 DAY),
  1, 3
),
(
  'categoryDiscount',
  'Fresh Fruits Discount',
  'Seasonal freshness, year-round savings. 15% off on all fruits and vegetables.',
  'percentage', 15.00, 100.00, 0.00,
  NOW(), DATE_ADD(NOW(), INTERVAL 30 DAY),
  1, 4
),
(
  'bundle',
  'Weekend Bundle Deal',
  'Flat ₹120 off on your weekend grocery basket. Minimum purchase ₹799.',
  'flat', 120.00, NULL, 799.00,
  NOW(), DATE_ADD(NOW(), INTERVAL 3 DAY),
  1, 5
);

-- ─── COUPONS ─────────────────────────────────────────────────
DELETE FROM coupons WHERE code IN (
  'WELCOME20', 'FLAT100', 'FREEDEL', 'SAVE15', 'NEWUSER25', 'MEGA200'
);

INSERT INTO coupons (code, description, type, value, max_discount, min_order_amount, max_usage_count, used_count, per_user_limit, is_first_order_only, is_active, starts_at, expires_at) VALUES
(
  'WELCOME20', 'Welcome gift! 20% off on your first order.', 
  'percentage', 20.00, 150.00, 199.00, 500, 0, 1, 1, 1,
  NOW(), DATE_ADD(NOW(), INTERVAL 365 DAY)
),
(
  'FLAT100', 'Flat ₹100 off on orders above ₹499.',
  'flat', 100.00, NULL, 499.00, 1000, 23, 2, 0, 1,
  NOW(), DATE_ADD(NOW(), INTERVAL 60 DAY)
),
(
  'FREEDEL', 'Free delivery on any order, no minimum required!',
  'freeDelivery', 0.00, NULL, 0.00, 200, 67, 3, 0, 1,
  NOW(), DATE_ADD(NOW(), INTERVAL 30 DAY)
),
(
  'SAVE15', 'Save 15% on orders above ₹399. Max discount ₹200.',
  'percentage', 15.00, 200.00, 399.00, 2000, 412, 5, 0, 1,
  NOW(), DATE_ADD(NOW(), INTERVAL 90 DAY)
),
(
  'NEWUSER25', 'New user exclusive! 25% off, up to ₹100.',
  'percentage', 25.00, 100.00, 0.00, 999, 128, 1, 1, 1,
  NOW(), DATE_ADD(NOW(), INTERVAL 180 DAY)
),
(
  'MEGA200', 'Mega order discount — flat ₹200 off on orders above ₹999.',
  'flat', 200.00, NULL, 999.00, 100, 78, 1, 0, 1,
  NOW(), DATE_ADD(NOW(), INTERVAL 14 DAY)
);

-- ─── CMS PAGES — full content ─────────────────────────────────
UPDATE cms_pages SET
  content = '<h1>About GroceryHub</h1>
<p>GroceryHub is India\\'s fastest-growing online grocery platform, delivering farm-fresh produce, daily essentials, and premium packaged foods right to your doorstep — in as little as 2 hours.</p>
<h2>Our Mission</h2>
<p>We believe everyone deserves access to fresh, quality food without the hassle. Our mission is to make grocery shopping effortless, affordable, and reliable for every Indian household.</p>
<h2>How It Works</h2>
<ol>
  <li><strong>Browse</strong> — Shop from 10,000+ products across 50+ categories</li>
  <li><strong>Order</strong> — Place your order in minutes, with flexible payment options</li>
  <li><strong>Receive</strong> — Get your groceries delivered in your chosen time slot</li>
</ol>
<h2>Why Choose Us?</h2>
<ul>
  <li>✅ Same-day delivery across 50+ cities</li>
  <li>✅ 100% quality guarantee or full refund</li>
  <li>✅ Widest selection of organic & local produce</li>
  <li>✅ Best prices with daily deals and coupons</li>
  <li>✅ 24/7 customer support</li>
</ul>
<h2>Contact Us</h2>
<p>📧 support@groceryhub.in | 📞 +91-98765-43210</p>
<p>📍 12, Green Park, New Delhi - 110016</p>',
  meta_title = 'About GroceryHub — Fresh Groceries Delivered Fast',
  meta_description = 'Learn about GroceryHub, India\\'s fastest online grocery delivery platform. Fresh produce, daily essentials, delivered in 2 hours.'
WHERE slug = 'about-us';

UPDATE cms_pages SET
  content = '<h1>Privacy Policy</h1>
<p><em>Last updated: August 2026</em></p>
<p>GroceryHub ("we", "us", "our") is committed to protecting your personal information. This policy explains how we collect, use, and safeguard your data.</p>
<h2>Information We Collect</h2>
<ul>
  <li><strong>Account information:</strong> Name, email, phone number when you register</li>
  <li><strong>Order information:</strong> Delivery address, payment method, order history</li>
  <li><strong>Usage data:</strong> Pages visited, products viewed, search queries</li>
  <li><strong>Device information:</strong> Browser type, IP address, operating system</li>
</ul>
<h2>How We Use Your Information</h2>
<ul>
  <li>To process and fulfill your orders</li>
  <li>To send order updates and delivery notifications</li>
  <li>To personalize product recommendations</li>
  <li>To improve our services and customer experience</li>
  <li>To comply with legal obligations</li>
</ul>
<h2>Data Security</h2>
<p>We use industry-standard SSL encryption and never store your complete payment card details. Passwords are hashed using bcrypt.</p>
<h2>Your Rights</h2>
<p>You may request access to, correction of, or deletion of your personal data at any time by contacting support@groceryhub.in.</p>
<h2>Cookies</h2>
<p>We use essential cookies for authentication and preference storage. No third-party advertising cookies are used.</p>
<h2>Contact</h2>
<p>For privacy concerns: privacy@groceryhub.in</p>',
  meta_title = 'Privacy Policy — GroceryHub',
  meta_description = 'Read GroceryHub\\'s privacy policy to understand how we collect, use and protect your personal information.'
WHERE slug = 'privacy-policy';

UPDATE cms_pages SET
  content = '<h1>Terms &amp; Conditions</h1>
<p><em>Last updated: August 2026</em></p>
<p>By using GroceryHub, you agree to these terms. Please read them carefully.</p>
<h2>1. Use of Service</h2>
<p>GroceryHub is an online grocery platform available to users aged 18 and above. You are responsible for maintaining the security of your account credentials.</p>
<h2>2. Ordering & Payment</h2>
<ul>
  <li>All prices are in Indian Rupees (INR) and inclusive of applicable taxes</li>
  <li>Orders are confirmed only after successful payment authorization</li>
  <li>We reserve the right to cancel orders in case of stock unavailability</li>
  <li>Accepted payment methods: UPI, credit/debit cards, net banking, and Cash on Delivery</li>
</ul>
<h2>3. Delivery</h2>
<ul>
  <li>Delivery is available within our serviceable areas only</li>
  <li>Estimated delivery time is 2-4 hours for in-stock items</li>
  <li>Free delivery on orders above ₹499</li>
</ul>
<h2>4. Cancellation Policy</h2>
<p>Orders can be cancelled within 30 minutes of placement. Once packed, cancellations are not possible.</p>
<h2>5. Intellectual Property</h2>
<p>All content, logos, and trademarks on GroceryHub are owned by us and may not be reproduced without written permission.</p>
<h2>6. Limitation of Liability</h2>
<p>We are not liable for indirect, incidental, or consequential damages arising from use of our platform.</p>
<h2>Contact</h2>
<p>legal@groceryhub.in</p>',
  meta_title = 'Terms & Conditions — GroceryHub',
  meta_description = 'Read GroceryHub\\'s terms and conditions governing use of our grocery delivery platform.'
WHERE slug = 'terms';

UPDATE cms_pages SET
  content = '<h1>Refund & Return Policy</h1>
<p><em>Last updated: August 2026</em></p>
<p>We stand behind the quality of every product we deliver. If you are not satisfied, we will make it right.</p>
<h2>Our Guarantee</h2>
<p>If you receive a damaged, expired, or incorrect product, we will either replace it or refund you — no questions asked.</p>
<h2>Eligible Items</h2>
<ul>
  <li>✅ Damaged or spoiled items on delivery</li>
  <li>✅ Wrong items delivered</li>
  <li>✅ Missing items from your order</li>
  <li>✅ Items past their expiry date</li>
</ul>
<h2>Non-Eligible Items</h2>
<ul>
  <li>❌ Fresh produce that has naturally ripened after delivery</li>
  <li>❌ Items damaged after delivery due to improper storage</li>
  <li>❌ Items returned more than 7 days after delivery</li>
</ul>
<h2>How to Request a Refund</h2>
<ol>
  <li>Go to your <strong>Orders</strong> page</li>
  <li>Select the affected order and click "Report an Issue"</li>
  <li>Upload a photo and describe the problem</li>
  <li>We will review within 24 hours</li>
</ol>
<h2>Refund Timeline</h2>
<ul>
  <li><strong>UPI / Wallets:</strong> 2-4 hours</li>
  <li><strong>Credit/Debit Card:</strong> 5-7 business days</li>
  <li><strong>GroceryHub Credits:</strong> Instant</li>
  <li><strong>COD:</strong> Bank transfer within 3-5 business days</li>
</ul>
<h2>Contact Support</h2>
<p>📧 support@groceryhub.in | 📞 +91-98765-43210 (9 AM – 10 PM)</p>',
  meta_title = 'Refund & Return Policy — GroceryHub',
  meta_description = 'Learn about GroceryHub\\'s 7-day hassle-free return and refund policy for groceries and household items.'
WHERE slug = 'refund-policy';

-- ─── REVIEWS (seeded on first 3 products) ────────────────────
-- Only insert if products exist and the user exists
INSERT INTO reviews (product_id, user_id, rating, title, comment, status, is_verified_purchase, created_at)
SELECT 
  p.id, u.id, 5, 
  'Absolutely fresh and great quality!',
  'Received everything in perfect condition. The vegetables were super fresh and the packaging was excellent. Will definitely order again from GroceryHub!',
  'approved', 1, NOW() - INTERVAL 3 DAY
FROM 
  (SELECT id FROM products ORDER BY id ASC LIMIT 1) p,
  (SELECT id FROM users WHERE role = 'customer' ORDER BY id ASC LIMIT 1) u
WHERE NOT EXISTS (
  SELECT 1 FROM reviews r WHERE r.product_id = p.id AND r.user_id = u.id
);

INSERT INTO reviews (product_id, user_id, rating, title, comment, status, is_verified_purchase, created_at)
SELECT 
  p.id, u.id, 4,
  'Good product, fast delivery',
  'Product was good quality and arrived within 2 hours. The only thing I wish was better is the packaging — one item had a small dent. Overall very satisfied!',
  'approved', 1, NOW() - INTERVAL 5 DAY
FROM 
  (SELECT id FROM products ORDER BY id ASC LIMIT 1 OFFSET 1) p,
  (SELECT id FROM users WHERE role = 'customer' ORDER BY id ASC LIMIT 1) u
WHERE NOT EXISTS (
  SELECT 1 FROM reviews r WHERE r.product_id = p.id AND r.user_id = u.id
);

INSERT INTO reviews (product_id, user_id, rating, title, comment, status, is_verified_purchase, created_at)
SELECT 
  p.id, u.id, 5,
  'Best grocery delivery in the city!',
  'I have been using GroceryHub for 3 months now and I am thoroughly impressed. Products are always fresh, delivery is on time, and customer service is excellent when there is any issue.',
  'approved', 1, NOW() - INTERVAL 1 DAY
FROM 
  (SELECT id FROM products ORDER BY id ASC LIMIT 1 OFFSET 2) p,
  (SELECT id FROM users WHERE role = 'customer' ORDER BY id ASC LIMIT 1) u
WHERE NOT EXISTS (
  SELECT 1 FROM reviews r WHERE r.product_id = p.id AND r.user_id = u.id
);

INSERT INTO reviews (product_id, user_id, rating, title, comment, status, is_verified_purchase, created_at)
SELECT 
  p.id, u.id, 3,
  'Decent but could be better',
  'The product itself is fine but the delivery was delayed by 1 hour. Would appreciate better communication on delays. Product quality was acceptable.',
  'pending', 0, NOW() - INTERVAL 2 DAY
FROM 
  (SELECT id FROM products ORDER BY id ASC LIMIT 1 OFFSET 3) p,
  (SELECT id FROM users WHERE role = 'customer' ORDER BY id ASC LIMIT 1) u
WHERE NOT EXISTS (
  SELECT 1 FROM reviews r WHERE r.product_id = p.id AND r.user_id = u.id
);

-- ─── PRODUCT QUESTIONS ────────────────────────────────────────
INSERT INTO product_questions (product_id, user_id, text, status, created_at)
SELECT 
  p.id, u.id, 
  'Is this product organic certified?',
  'published', NOW() - INTERVAL 7 DAY
FROM 
  (SELECT id FROM products ORDER BY id ASC LIMIT 1) p,
  (SELECT id FROM users WHERE role = 'customer' ORDER BY id ASC LIMIT 1) u
WHERE NOT EXISTS (
  SELECT 1 FROM product_questions q WHERE q.product_id = p.id AND q.user_id = u.id
);

INSERT INTO product_questions (product_id, user_id, text, status, created_at)
SELECT 
  p.id, u.id,
  'What is the shelf life after delivery?',
  'published', NOW() - INTERVAL 4 DAY
FROM 
  (SELECT id FROM products ORDER BY id ASC LIMIT 1 OFFSET 1) p,
  (SELECT id FROM users WHERE role = 'customer' ORDER BY id ASC LIMIT 1) u
WHERE NOT EXISTS (
  SELECT 1 FROM product_questions q WHERE q.product_id = p.id AND q.user_id = u.id
);

SET FOREIGN_KEY_CHECKS = 1;

SELECT 'Seed data inserted ✅' AS status;
SELECT COUNT(*) AS banners_count FROM banners;
SELECT COUNT(*) AS offers_count FROM offers;
SELECT COUNT(*) AS coupons_count FROM coupons;
SELECT COUNT(*) AS reviews_count FROM reviews;
SELECT COUNT(*) AS delivery_slots FROM delivery_slots;
SELECT COUNT(*) AS cms_pages FROM cms_pages;

  `;
  const conn2 = await require('mysql2/promise').createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'grocery_ecommerce',
    multipleStatements: true
  });
  await conn2.query(appendedSql);
  await conn2.end();
  console.log('  ✅ Appended SQL execution successful');

console.log('\n═══════════════════════════════════════════════════════');
    console.log('✅  SEED COMPLETE (v2)');
    console.log('═══════════════════════════════════════════════════════');
    console.log(`  📦 Products:            ${pC.c}  (${vC.c} variants, ${tgC.c} tags)`);
    console.log(`  🛒 Orders:              ${oC.c}  (all 9 statuses)`);
    console.log(`  📋 Inventory Logs:      ${lC.c}`);
    console.log(`  🗃️  Batches:             ${bC.c}`);
    console.log(`  🔑 Roles:               ${rC.c}`);
    console.log(`  🚚 Delivery Partners:   ${dC.c}`);
    console.log(`  🎟️  Coupons:             ${cpC.c}`);
    console.log(`  🔔 Restock Alerts:      ${raC.c}`);
    console.log('\n  🔐 Login Credentials');
    console.log('  ─────────────────────────────────────────────────────');
    console.log('  Super Admin  → admin@groceryhub.com      / Admin@1234');
    console.log('  Manager      → manager@groceryhub.com    / Admin@1234');
    console.log('  Warehouse    → warehouse@groceryhub.com  / Admin@1234');
    console.log('  Customer     → priya@example.com         / Test@1234');
    console.log('  Customer     → rahul@example.com         / Test@1234');
    console.log('  Customer     → ananya@example.com        / Test@1234');
    console.log('  Driver       → ravi.delivery@example.com / Driver@1234');
    console.log('═══════════════════════════════════════════════════════\n');

  } catch (err) {
    await conn.rollback();
    console.error('\n❌ SEED FAILED:', err.message);
    console.error(err.stack);
  } finally {
    conn.release();
    process.exit(0);
  }
}

seed();

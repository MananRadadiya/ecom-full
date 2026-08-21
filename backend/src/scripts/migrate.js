/**
 * MySQL Migration Script — Creates tables for User, Category & Product modules.
 *
 * Run:  node src/scripts/migrate.js
 *
 * Safe to re-run: uses CREATE TABLE IF NOT EXISTS.
 */

const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const run = async () => {
  // Connect WITHOUT a database first (to create it if needed)
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
  });

  const DB = process.env.DB_NAME || 'grocery_ecommerce';

  console.log(`🗄️  Initializing database "${DB}" (non-destructive)...`);
  await conn.query(`CREATE DATABASE IF NOT EXISTS \`${DB}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await conn.query(`USE \`${DB}\``);

  console.log('📐 Creating tables...\n');

  // ════════════════════════════════════════════════════════
  
  // 1. ROLES  (needed by admin_profiles FK)
  // ════════════════════════════════════════════════════════
  await conn.query(`
    CREATE TABLE IF NOT EXISTS roles (
      id              INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
      name            VARCHAR(60)     NOT NULL UNIQUE,
      description     VARCHAR(200)    DEFAULT NULL,
      is_super_admin  TINYINT(1)      DEFAULT 0,
      is_system       TINYINT(1)      DEFAULT 0,
      created_at      TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
      updated_at      TIMESTAMP       DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB
  `);
  console.log('  ✅ roles');

  // Role permissions (replaces embedded permissions array)
  await conn.query(`
    CREATE TABLE IF NOT EXISTS role_permissions (
      id         INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
      role_id    INT UNSIGNED    NOT NULL,
      module     VARCHAR(60)     NOT NULL,
      actions    JSON            NOT NULL DEFAULT (JSON_ARRAY()),
      FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
      UNIQUE KEY uq_role_module (role_id, module)
    ) ENGINE=InnoDB
  `);
  console.log('  ✅ role_permissions');

  // ════════════════════════════════════════════════════════
  // 2. USERS
  // ════════════════════════════════════════════════════════
  await conn.query(`
    CREATE TABLE IF NOT EXISTS users (
      id              INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
      name            VARCHAR(100)    NOT NULL,
      email           VARCHAR(255)    NOT NULL UNIQUE,
      password        VARCHAR(255)    NOT NULL,
      role            ENUM('customer','admin','super_admin','deliveryPartner') DEFAULT 'customer',
      status          ENUM('active','pending','inactive') DEFAULT 'active',
      mobile          VARCHAR(15)     DEFAULT NULL UNIQUE,
      admin_role_id   INT UNSIGNED    DEFAULT NULL,
      password_changed_at DATETIME    DEFAULT NULL,
      created_at      TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
      updated_at      TIMESTAMP       DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

      INDEX idx_users_role (role),
      INDEX idx_users_created (created_at DESC),
      FOREIGN KEY (admin_role_id) REFERENCES roles(id) ON DELETE SET NULL
    ) ENGINE=InnoDB
  `);
  console.log('  ✅ users');

  // ════════════════════════════════════════════════════════
  // 3. CUSTOMERS
  // ════════════════════════════════════════════════════════
  await conn.query(`
    CREATE TABLE IF NOT EXISTS customers (
      id                INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
      user_id           INT UNSIGNED    NOT NULL UNIQUE,
      name              VARCHAR(100)    NOT NULL,
      email             VARCHAR(255)    NOT NULL,
      mobile            VARCHAR(15)     DEFAULT NULL,
      avatar            VARCHAR(500)    DEFAULT NULL,
      email_verified    TINYINT(1)      DEFAULT 0,
      mobile_verified   TINYINT(1)      DEFAULT 0,
      terms_accepted    TINYINT(1)      DEFAULT 0,
      terms_accepted_at DATETIME        DEFAULT NULL,
      notification_prefs JSON           DEFAULT NULL,
      refresh_token     VARCHAR(500)    DEFAULT NULL,
      otp_code          VARCHAR(10)     DEFAULT NULL,
      otp_expires_at    DATETIME        DEFAULT NULL,
      otp_purpose       VARCHAR(30)     DEFAULT NULL,
      last_login        DATETIME        DEFAULT NULL,
      created_at        TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
      updated_at        TIMESTAMP       DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB
  `);
  console.log('  ✅ customers');

  // Customer addresses (replaces embedded addresses array)
  await conn.query(`
    CREATE TABLE IF NOT EXISTS customer_addresses (
      id              INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
      customer_id     INT UNSIGNED    NOT NULL,
      type            ENUM('home','work','other') DEFAULT 'home',
      name            VARCHAR(100)    NOT NULL,
      mobile          VARCHAR(15)     NOT NULL,
      address_line1   VARCHAR(255)    NOT NULL,
      address_line2   VARCHAR(255)    DEFAULT NULL,
      city            VARCHAR(100)    NOT NULL,
      state           VARCHAR(100)    NOT NULL,
      pincode         VARCHAR(10)     NOT NULL,
      landmark        VARCHAR(200)    DEFAULT NULL,
      is_default      TINYINT(1)      DEFAULT 0,
      lat             DECIMAL(10, 8)  DEFAULT NULL,
      lng             DECIMAL(11, 8)  DEFAULT NULL,

      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
    ) ENGINE=InnoDB
  `);
  console.log('  ✅ customer_addresses');

  // Customer saved payments (replaces embedded savedPayments array)
  await conn.query(`
    CREATE TABLE IF NOT EXISTS customer_saved_payments (
      id              INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
      customer_id     INT UNSIGNED    NOT NULL,
      type            ENUM('card','upi','wallet') NOT NULL,
      label           VARCHAR(100)    NOT NULL,
      brand           VARCHAR(50)     DEFAULT NULL,
      last4           VARCHAR(4)      DEFAULT NULL,
      upi_vpa         VARCHAR(100)    DEFAULT NULL,
      gateway_token   VARCHAR(500)    NOT NULL,
      is_default      TINYINT(1)      DEFAULT 0,

      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
    ) ENGINE=InnoDB
  `);
  console.log('  ✅ customer_saved_payments');

  // ════════════════════════════════════════════════════════
  // 4. ADMIN PROFILES
  // ════════════════════════════════════════════════════════
  await conn.query(`
    CREATE TABLE IF NOT EXISTS admin_profiles (
      id                INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
      user_id           INT UNSIGNED    NOT NULL UNIQUE,
      name              VARCHAR(100)    NOT NULL,
      email             VARCHAR(255)    NOT NULL,
      admin_role_id     INT UNSIGNED    DEFAULT NULL,
      mobile            VARCHAR(15)     DEFAULT NULL,
      avatar            VARCHAR(500)    DEFAULT NULL,
      email_verified    TINYINT(1)      DEFAULT 0,
      mobile_verified   TINYINT(1)      DEFAULT 0,
      terms_accepted    TINYINT(1)      DEFAULT 0,
      terms_accepted_at DATETIME        DEFAULT NULL,
      notification_prefs JSON           DEFAULT NULL,
      refresh_token     VARCHAR(500)    DEFAULT NULL,
      otp_code          VARCHAR(10)     DEFAULT NULL,
      otp_expires_at    DATETIME        DEFAULT NULL,
      otp_purpose       VARCHAR(30)     DEFAULT NULL,
      last_login        DATETIME        DEFAULT NULL,
      created_at        TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
      updated_at        TIMESTAMP       DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (admin_role_id) REFERENCES roles(id) ON DELETE SET NULL
    ) ENGINE=InnoDB
  `);
  console.log('  ✅ admin_profiles');

  // ════════════════════════════════════════════════════════
  // 5. DRIVERS
  // ════════════════════════════════════════════════════════
  await conn.query(`
    CREATE TABLE IF NOT EXISTS drivers (
      id                INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
      user_id           INT UNSIGNED    NOT NULL UNIQUE,
      name              VARCHAR(100)    NOT NULL,
      email             VARCHAR(255)    NOT NULL,
      vehicle_type      ENUM('bike','van','truck') DEFAULT 'bike',
      registration_number VARCHAR(20)   DEFAULT NULL,
      license_number    VARCHAR(30)     DEFAULT NULL,
      current_lat       DECIMAL(10, 8)  DEFAULT NULL,
      current_lng       DECIMAL(11, 8)  DEFAULT NULL,
      location_updated_at DATETIME      DEFAULT NULL,
      is_available      TINYINT(1)      DEFAULT 1,
      mobile            VARCHAR(15)     DEFAULT NULL,
      avatar            VARCHAR(500)    DEFAULT NULL,
      email_verified    TINYINT(1)      DEFAULT 0,
      mobile_verified   TINYINT(1)      DEFAULT 0,
      terms_accepted    TINYINT(1)      DEFAULT 0,
      terms_accepted_at DATETIME        DEFAULT NULL,
      notification_prefs JSON           DEFAULT NULL,
      refresh_token     VARCHAR(500)    DEFAULT NULL,
      otp_code          VARCHAR(10)     DEFAULT NULL,
      otp_expires_at    DATETIME        DEFAULT NULL,
      otp_purpose       VARCHAR(30)     DEFAULT NULL,
      last_login        DATETIME        DEFAULT NULL,
      created_at        TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
      updated_at        TIMESTAMP       DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB
  `);
  console.log('  ✅ drivers');

  // ════════════════════════════════════════════════════════
  // 6. CATEGORIES
  // ════════════════════════════════════════════════════════
  await conn.query(`
    CREATE TABLE IF NOT EXISTS categories (
      id              INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
      name            VARCHAR(100)    NOT NULL UNIQUE,
      slug            VARCHAR(120)    NOT NULL UNIQUE,
      description     VARCHAR(500)    DEFAULT NULL,
      image           VARCHAR(500)    DEFAULT NULL,
      banner          VARCHAR(500)    DEFAULT NULL,
      icon            VARCHAR(100)    DEFAULT NULL,
      parent_id       INT UNSIGNED    DEFAULT NULL,
      is_active       TINYINT(1)      DEFAULT 1,
      is_featured     TINYINT(1)      DEFAULT 0,
      sort_order      INT             DEFAULT 0,
      meta_title      VARCHAR(100)    DEFAULT NULL,
      meta_description VARCHAR(200)   DEFAULT NULL,
      created_at      TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
      updated_at      TIMESTAMP       DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

      INDEX idx_categories_parent (parent_id),
      INDEX idx_categories_active_sort (is_active, sort_order),
      FOREIGN KEY (parent_id) REFERENCES categories(id) ON DELETE SET NULL
    ) ENGINE=InnoDB
  `);
  console.log('  ✅ categories');

  // ════════════════════════════════════════════════════════
  // 7. BRANDS (needed as FK from products)
  // ════════════════════════════════════════════════════════
  await conn.query(`
    CREATE TABLE IF NOT EXISTS brands (
      id              INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
      name            VARCHAR(100)    NOT NULL UNIQUE,
      slug            VARCHAR(120)    NOT NULL UNIQUE,
      description     VARCHAR(500)    DEFAULT NULL,
      logo            VARCHAR(500)    DEFAULT NULL,
      website         VARCHAR(300)    DEFAULT NULL,
      country         VARCHAR(100)    DEFAULT NULL,
      is_active       TINYINT(1)      DEFAULT 1,
      is_featured     TINYINT(1)      DEFAULT 0,
      meta_title      VARCHAR(100)    DEFAULT NULL,
      meta_description VARCHAR(200)   DEFAULT NULL,
      created_at      TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
      updated_at      TIMESTAMP       DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

      INDEX idx_brands_active (is_active)
    ) ENGINE=InnoDB
  `);
  console.log('  ✅ brands');

  // ════════════════════════════════════════════════════════
  // 8. PRODUCTS
  // ════════════════════════════════════════════════════════
  await conn.query(`
    CREATE TABLE IF NOT EXISTS products (
      id                  INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
      name                VARCHAR(200)    NOT NULL,
      slug                VARCHAR(220)    NOT NULL UNIQUE,
      description         TEXT            DEFAULT NULL,
      short_description   VARCHAR(500)    DEFAULT NULL,
      category_id         INT UNSIGNED    NOT NULL,
      brand_id            INT UNSIGNED    DEFAULT NULL,
      thumbnail           VARCHAR(500)    DEFAULT NULL,
      video_url           VARCHAR(500)    DEFAULT NULL,
      manufacturer        VARCHAR(200)    DEFAULT NULL,

      price               DECIMAL(10, 2)  DEFAULT NULL,
      mrp                 DECIMAL(10, 2)  DEFAULT NULL,
      sku                 VARCHAR(50)     DEFAULT NULL UNIQUE,
      discount_percent    INT             DEFAULT 0,

      has_variants        TINYINT(1)      DEFAULT 0,

      stock               INT             DEFAULT 0,
      low_stock_threshold INT             DEFAULT 10,
      track_inventory     TINYINT(1)      DEFAULT 1,

      country_of_origin   VARCHAR(100)    DEFAULT NULL,
      fssai_number        VARCHAR(30)     DEFAULT NULL,
      expiry_days         INT             DEFAULT NULL,
      storage_instructions VARCHAR(300)   DEFAULT NULL,
      ingredients         TEXT            DEFAULT NULL,
      nutritional_info    TEXT            DEFAULT NULL,
      search_keywords     TEXT            DEFAULT NULL,

      status              ENUM('active','inactive','featured','bestseller','newArrival') DEFAULT 'active',
      is_active           TINYINT(1)      DEFAULT 1,
      is_featured         TINYINT(1)      DEFAULT 0,
      is_best_seller      TINYINT(1)      DEFAULT 0,
      is_new_arrival      TINYINT(1)      DEFAULT 0,
      is_organic          TINYINT(1)      DEFAULT 0,
      is_seasonal         TINYINT(1)      DEFAULT 0,
      is_vegetarian       TINYINT(1)      DEFAULT 1,
      is_imported         TINYINT(1)      DEFAULT 0,

      average_rating      DECIMAL(3, 2)   DEFAULT 0.00,
      total_reviews       INT             DEFAULT 0,

      meta_title          VARCHAR(100)    DEFAULT NULL,
      meta_description    VARCHAR(200)    DEFAULT NULL,

      created_by          INT UNSIGNED    DEFAULT NULL,
      sort_order          INT             DEFAULT 0,
      created_at          TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
      updated_at          TIMESTAMP       DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

      INDEX idx_products_cat (category_id, is_active),
      INDEX idx_products_brand (brand_id, is_active),
      INDEX idx_products_status (status, is_active),
      INDEX idx_products_featured (is_featured),
      INDEX idx_products_rating (average_rating DESC),
      INDEX idx_products_created (created_at DESC),
      FULLTEXT idx_products_search (name, description),
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT,
      FOREIGN KEY (brand_id) REFERENCES brands(id) ON DELETE SET NULL,
      FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB
  `);
  console.log('  ✅ products');

  // Product images (replaces embedded images array)
  await conn.query(`
    CREATE TABLE IF NOT EXISTS product_images (
      id              INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
      product_id      INT UNSIGNED    NOT NULL,
      url             VARCHAR(500)    NOT NULL,
      sort_order      INT             DEFAULT 0,

      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    ) ENGINE=InnoDB
  `);
  console.log('  ✅ product_images');

  // Product tags (replaces embedded tags array)
  await conn.query(`
    CREATE TABLE IF NOT EXISTS product_tags (
      id              INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
      product_id      INT UNSIGNED    NOT NULL,
      tag             VARCHAR(100)    NOT NULL,

      INDEX idx_tags_product (product_id),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    ) ENGINE=InnoDB
  `);
  console.log('  ✅ product_tags');

  // Product variants (replaces embedded variants array)
  await conn.query(`
    CREATE TABLE IF NOT EXISTS product_variants (
      id              INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
      product_id      INT UNSIGNED    NOT NULL,
      name            VARCHAR(100)    NOT NULL,
      pack_label      VARCHAR(50)     DEFAULT NULL,
      sku             VARCHAR(50)     NOT NULL UNIQUE,
      price           DECIMAL(10, 2)  NOT NULL,
      mrp             DECIMAL(10, 2)  NOT NULL,
      discount_percent INT            DEFAULT 0,
      gst             DECIMAL(5, 2)   DEFAULT 0.00,
      stock           INT             DEFAULT 50,
      quantity        DECIMAL(10, 2)  DEFAULT NULL,
      weight          DECIMAL(10, 2)  DEFAULT NULL,
      unit            ENUM('g','kg','ml','L','pcs','pack','box','dozen') DEFAULT NULL,
      delivery_eta    VARCHAR(100)    DEFAULT NULL,
      shelf_life      VARCHAR(100)    DEFAULT NULL,
      status          ENUM('active','inactive') DEFAULT 'active',
      is_default      TINYINT(1)      DEFAULT 0,
      is_returnable   TINYINT(1)      DEFAULT 0,
      barcode         VARCHAR(50)     DEFAULT NULL,
      display_order   INT             DEFAULT 0,

      INDEX idx_variants_product (product_id),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    ) ENGINE=InnoDB
  `);
  console.log('  ✅ product_variants');

  // Restock alerts
  await conn.query(`
    CREATE TABLE IF NOT EXISTS restock_alerts (
      id              INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
      product_id      INT UNSIGNED    NOT NULL,
      variant_id      INT UNSIGNED    DEFAULT NULL,
      user_id         INT UNSIGNED    NOT NULL,
      status          ENUM('pending','notified') DEFAULT 'pending',
      created_at      TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
      updated_at      TIMESTAMP       DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

      INDEX idx_restock (product_id, variant_id, user_id, status),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
      FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB
  `);
  console.log('  ✅ restock_alerts');

  // ════════════════════════════════════════════════════════
  // 9. ORDERS
  // ════════════════════════════════════════════════════════
  await conn.query(`
    CREATE TABLE IF NOT EXISTS orders (
      id                    INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
      order_id              VARCHAR(30)     NOT NULL UNIQUE,
      user_id               INT UNSIGNED    NOT NULL,
      subtotal              DECIMAL(10, 2)  NOT NULL,
      mrp_total             DECIMAL(10, 2)  NOT NULL DEFAULT 0,
      discount              DECIMAL(10, 2)  DEFAULT 0,
      offer_discount        DECIMAL(10, 2)  DEFAULT 0,
      delivery_charge       DECIMAL(10, 2)  DEFAULT 0,
      total                 DECIMAL(10, 2)  NOT NULL,
      coupon_code           VARCHAR(30)     DEFAULT NULL,
      coupon_discount       DECIMAL(10, 2)  DEFAULT 0,

      address_name          VARCHAR(100)    NOT NULL,
      address_mobile        VARCHAR(15)     NOT NULL,
      address_line1         VARCHAR(255)    NOT NULL,
      address_line2         VARCHAR(255)    DEFAULT NULL,
      address_city          VARCHAR(100)    NOT NULL,
      address_state         VARCHAR(100)    NOT NULL,
      address_pincode       VARCHAR(10)     NOT NULL,
      address_landmark      VARCHAR(200)    DEFAULT NULL,

      slot_label            VARCHAR(100)    DEFAULT NULL,
      slot_start_time       VARCHAR(10)     DEFAULT NULL,
      slot_end_time         VARCHAR(10)     DEFAULT NULL,

      status                ENUM('pending', 'confirmed', 'packed', 'readyForDispatch', 'outForDelivery', 'delivered', 'cancelled', 'returned', 'refunded') DEFAULT 'pending',
      payment_method        VARCHAR(30)     NOT NULL,
      payment_status        VARCHAR(20)     DEFAULT 'pending',
      razorpay_order_id     VARCHAR(100)    DEFAULT NULL,
      razorpay_payment_id   VARCHAR(100)    DEFAULT NULL,
      razorpay_signature    VARCHAR(255)    DEFAULT NULL,
      paid_at               DATETIME        DEFAULT NULL,

      expected_delivery_date DATETIME       DEFAULT NULL,
      delivered_at          DATETIME        DEFAULT NULL,
      delivery_agent        VARCHAR(100)    DEFAULT NULL,
      tracking_number       VARCHAR(50)     DEFAULT NULL,

      cancellation_reason   VARCHAR(500)    DEFAULT NULL,
      cancelled_by          ENUM('customer','admin') DEFAULT NULL,
      cancelled_at          DATETIME        DEFAULT NULL,
      refund_amount         DECIMAL(10, 2)  DEFAULT 0,
      refund_reason         VARCHAR(500)    DEFAULT NULL,
      return_requested_at   DATETIME        DEFAULT NULL,
      return_reason         VARCHAR(500)    DEFAULT NULL,

      customer_note         VARCHAR(500)    DEFAULT NULL,
      admin_note            VARCHAR(1000)   DEFAULT NULL,

      created_at            TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
      updated_at            TIMESTAMP       DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

      INDEX idx_orders_user (user_id, created_at DESC),
      INDEX idx_orders_status (status, created_at DESC),
      INDEX idx_orders_payment (payment_status),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB
  `);
  console.log('  ✅ orders');

  // ════════════════════════════════════════════════════════
  // 10. ORDER ITEMS
  // ════════════════════════════════════════════════════════
  await conn.query(`
    CREATE TABLE IF NOT EXISTS order_items (
      id              INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
      order_id        INT UNSIGNED    NOT NULL,
      product_id      INT UNSIGNED    NOT NULL,
      variant_id      INT UNSIGNED    DEFAULT NULL,
      name            VARCHAR(200)    NOT NULL,
      image           VARCHAR(500)    DEFAULT NULL,
      variant_name    VARCHAR(100)    DEFAULT NULL,
      sku             VARCHAR(50)     DEFAULT NULL,
      quantity        INT             NOT NULL DEFAULT 1,
      price           DECIMAL(10, 2)  NOT NULL,
      mrp             DECIMAL(10, 2)  NOT NULL,

      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT,
      FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE SET NULL
    ) ENGINE=InnoDB
  `);
  console.log('  ✅ order_items');

  // ════════════════════════════════════════════════════════
  // 11. ORDER TIMELINE
  // ════════════════════════════════════════════════════════
  await conn.query(`
    CREATE TABLE IF NOT EXISTS order_timeline (
      id              INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
      order_id        INT UNSIGNED    NOT NULL,
      status          VARCHAR(30)     NOT NULL,
      message         VARCHAR(500)    DEFAULT NULL,
      updated_by      INT UNSIGNED    DEFAULT NULL,
      created_at      TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,

      INDEX idx_timeline_order (order_id, created_at ASC),
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB
  `);
  console.log('  ✅ order_timeline');

  // ════════════════════════════════════════════════════════
  // 12. COUPONS
  // ════════════════════════════════════════════════════════
  await conn.query(`
    CREATE TABLE IF NOT EXISTS coupons (
      id                  INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
      code                VARCHAR(50)     NOT NULL UNIQUE,
      description         VARCHAR(200),
      type                ENUM('flat','percentage','freeDelivery') NOT NULL,
      value               DECIMAL(10,2)   NOT NULL DEFAULT 0,
      max_discount        DECIMAL(10,2)   DEFAULT NULL,
      min_order_amount    DECIMAL(10,2)   NOT NULL DEFAULT 0,
      max_usage_count     INT UNSIGNED    DEFAULT NULL,
      used_count          INT UNSIGNED    NOT NULL DEFAULT 0,
      per_user_limit      INT UNSIGNED    NOT NULL DEFAULT 1,
      is_first_order_only TINYINT(1)      NOT NULL DEFAULT 0,
      is_active           TINYINT(1)      NOT NULL DEFAULT 1,
      starts_at           DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
      expires_at          DATETIME        NOT NULL,
      created_at          TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at          TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_active_expiry (is_active, expires_at)
    ) ENGINE=InnoDB
  `);
  console.log('  ✅ coupons');

  // ════════════════════════════════════════════════════════
  // 13. WISHLISTS
  // ════════════════════════════════════════════════════════
  await conn.query(`
    CREATE TABLE IF NOT EXISTS wishlists (
      id              INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
      user_id         INT UNSIGNED    NOT NULL,
      product_id      INT UNSIGNED    NOT NULL,
      created_at      TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,

      UNIQUE KEY uq_wishlist (user_id, product_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    ) ENGINE=InnoDB
  `);
  console.log('  ✅ wishlists');

  // ════════════════════════════════════════════════════════
  // 14. CARTS
  // ════════════════════════════════════════════════════════
  await conn.query(`
    CREATE TABLE IF NOT EXISTS carts (
      id              INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
      user_id         INT UNSIGNED    NOT NULL UNIQUE,
      coupon_code     VARCHAR(30)     DEFAULT NULL,
      coupon_discount DECIMAL(10, 2)  DEFAULT 0,
      created_at      TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
      updated_at      TIMESTAMP       DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB
  `);
  console.log('  ✅ carts');

  // ════════════════════════════════════════════════════════
  // 15. CART ITEMS
  // ════════════════════════════════════════════════════════
  await conn.query(`
    CREATE TABLE IF NOT EXISTS cart_items (
      id                  INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
      cart_id             INT UNSIGNED    NOT NULL,
      product_id          INT UNSIGNED    NOT NULL,
      variant_id          INT UNSIGNED    DEFAULT NULL,
      quantity            INT             NOT NULL DEFAULT 1,
      price               DECIMAL(10, 2)  NOT NULL,
      mrp                 DECIMAL(10, 2)  NOT NULL,
      name                VARCHAR(200)    NOT NULL,
      image               VARCHAR(500)    DEFAULT NULL,
      variant_name        VARCHAR(100)    DEFAULT NULL,
      sku                 VARCHAR(50)     DEFAULT NULL,
      is_saved_for_later  TINYINT(1)      DEFAULT 0,
      created_at          TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
      updated_at          TIMESTAMP       DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

      FOREIGN KEY (cart_id) REFERENCES carts(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
      FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE SET NULL
    ) ENGINE=InnoDB
  `);
  console.log('  ✅ cart_items');

  // ════════════════════════════════════════════════════════
  // 16. INVENTORY LOGS
  // ════════════════════════════════════════════════════════
  await conn.query(`
    CREATE TABLE IF NOT EXISTS inventory_logs (
      id              INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
      product_id      INT UNSIGNED    NOT NULL,
      variant_id      INT UNSIGNED    DEFAULT NULL,
      type            ENUM('stockIn','stockOut','adjustment','transfer','damage','purchase') NOT NULL,
      quantity        INT             NOT NULL,
      previous_stock  INT             DEFAULT 0,
      new_stock       INT             DEFAULT 0,
      reason          VARCHAR(500)    DEFAULT NULL,
      batch_number    VARCHAR(50)     DEFAULT NULL,
      expiry_date     DATE            DEFAULT NULL,
      reference       VARCHAR(100)    DEFAULT NULL,
      created_by      INT UNSIGNED    DEFAULT NULL,
      created_at      TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,

      INDEX idx_invlog_product (product_id, created_at DESC),
      INDEX idx_invlog_type (type),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
      FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE SET NULL,
      FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB
  `);
  console.log('  ✅ inventory_logs');

  // ════════════════════════════════════════════════════════
  // 17. BATCHES
  // ════════════════════════════════════════════════════════
  await conn.query(`
    CREATE TABLE IF NOT EXISTS batches (
      id                  INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
      product_id          INT UNSIGNED    NOT NULL,
      variant_id          INT UNSIGNED    DEFAULT NULL,
      batch_number        VARCHAR(50)     NOT NULL,
      received_quantity   INT             NOT NULL,
      available_quantity  INT             NOT NULL,
      expiry_date         DATE            DEFAULT NULL,
      reference           VARCHAR(100)    DEFAULT NULL,
      created_by          INT UNSIGNED    DEFAULT NULL,
      created_at          TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
      updated_at          TIMESTAMP       DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

      INDEX idx_batch_product (product_id),
      INDEX idx_batch_expiry (expiry_date),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
      FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE SET NULL,
      FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB
  `);
  console.log('  ✅ batches');

  // ══════════════════════════════════════════════════════════
  
  // ════════════════════════════════════════════════════════
  // APPENDED SQL MODULES
  // ════════════════════════════════════════════════════════
  console.log('📐 Applying appended SQL...');
  const appendedSql = `
-- ============================================================
-- GroceryHub — New Modules Migration
-- Run once: mysql -u root -p groceryhub < migrate-new-modules.sql
-- ============================================================

SET FOREIGN_KEY_CHECKS = 0;

-- ─── SETTINGS (singleton) ────────────────────────────────────
CREATE TABLE IF NOT EXISTS settings (
  id              INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
  \`key\`           VARCHAR(50)     NOT NULL DEFAULT 'global' UNIQUE,
  site_store_name VARCHAR(150)    NOT NULL DEFAULT 'GroceryHub',
  site_logo       VARCHAR(500)    NOT NULL DEFAULT '',
  site_currency   VARCHAR(10)     NOT NULL DEFAULT 'INR',
  site_timezone   VARCHAR(60)     NOT NULL DEFAULT 'Asia/Kolkata',
  delivery_charge DECIMAL(10,2)   NOT NULL DEFAULT 40.00,
  free_delivery_threshold DECIMAL(10,2) NOT NULL DEFAULT 499.00,
  min_order_amount DECIMAL(10,2)  NOT NULL DEFAULT 0.00,
  estimated_delivery_time VARCHAR(100) NOT NULL DEFAULT '2-3 days',
  is_serviceability_enabled TINYINT(1) NOT NULL DEFAULT 0,
  invoice_gst_number VARCHAR(50)  NOT NULL DEFAULT '',
  invoice_prefix  VARCHAR(20)     NOT NULL DEFAULT 'INV',
  invoice_footer  TEXT,
  contact_email   VARCHAR(150)    NOT NULL DEFAULT '',
  contact_phone   VARCHAR(20)     NOT NULL DEFAULT '',
  contact_address TEXT,
  social_facebook VARCHAR(300)    NOT NULL DEFAULT '',
  social_instagram VARCHAR(300)   NOT NULL DEFAULT '',
  social_twitter  VARCHAR(300)    NOT NULL DEFAULT '',
  social_youtube  VARCHAR(300)    NOT NULL DEFAULT '',
  created_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Seed the singleton row
INSERT IGNORE INTO settings (\`key\`) VALUES ('global');

CREATE TABLE IF NOT EXISTS delivery_slots (
  id          INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
  label       VARCHAR(150)    NOT NULL,
  start_time  VARCHAR(20)     NOT NULL,
  end_time    VARCHAR(20)     NOT NULL,
  is_active   TINYINT(1)      NOT NULL DEFAULT 1,
  sort_order  INT             NOT NULL DEFAULT 0,
  created_at  TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS serviceable_pincodes (
  id       INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  pincode  VARCHAR(10) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ─── ROLES & PERMISSIONS ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS roles (
  id              INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
  name            VARCHAR(60)     NOT NULL UNIQUE,
  description     VARCHAR(200),
  is_super_admin  TINYINT(1)      NOT NULL DEFAULT 0,
  is_system       TINYINT(1)      NOT NULL DEFAULT 0,
  created_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS role_permissions (
  id         INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
  role_id    INT UNSIGNED    NOT NULL,
  module     VARCHAR(60)     NOT NULL,
  actions    JSON            NOT NULL DEFAULT (JSON_ARRAY()),
  FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
  UNIQUE KEY uq_role_module (role_id, module)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Seed Super Admin role
INSERT IGNORE INTO roles (name, description, is_super_admin, is_system)
VALUES ('Super Admin', 'Full access to everything', 1, 1);

-- ─── AUDIT LOGS ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS audit_logs (
  id          INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
  actor_id    INT UNSIGNED    DEFAULT NULL,
  actor_name  VARCHAR(150)    DEFAULT NULL,
  action      VARCHAR(60)     NOT NULL,
  module      VARCHAR(60)     NOT NULL,
  target_id   VARCHAR(100)    DEFAULT NULL,
  details     JSON            DEFAULT NULL,
  ip          VARCHAR(50)     DEFAULT NULL,
  method      VARCHAR(10)     DEFAULT NULL,
  path        VARCHAR(500)    DEFAULT NULL,
  status_code INT             DEFAULT NULL,
  created_at  TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_module (module),
  INDEX idx_actor (actor_id),
  INDEX idx_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ─── COUPONS ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS coupons (
  id                  INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
  code                VARCHAR(50)     NOT NULL UNIQUE,
  description         VARCHAR(200),
  type                ENUM('flat','percentage','freeDelivery') NOT NULL,
  value               DECIMAL(10,2)   NOT NULL DEFAULT 0,
  max_discount        DECIMAL(10,2)   DEFAULT NULL,
  min_order_amount    DECIMAL(10,2)   NOT NULL DEFAULT 0,
  max_usage_count     INT UNSIGNED    DEFAULT NULL,
  used_count          INT UNSIGNED    NOT NULL DEFAULT 0,
  per_user_limit      INT UNSIGNED    NOT NULL DEFAULT 1,
  is_first_order_only TINYINT(1)      NOT NULL DEFAULT 0,
  is_active           TINYINT(1)      NOT NULL DEFAULT 1,
  starts_at           DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at          DATETIME        NOT NULL,
  created_at          TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_active_expiry (is_active, expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS coupon_usage (
  id          INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
  coupon_id   INT UNSIGNED    NOT NULL,
  user_id     INT UNSIGNED    NOT NULL,
  order_id    INT UNSIGNED    DEFAULT NULL,
  used_at     TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (coupon_id) REFERENCES coupons(id) ON DELETE CASCADE,
  INDEX idx_coupon_user (coupon_id, user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ─── BANNERS ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS banners (
  id              INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
  title           VARCHAR(100)    NOT NULL,
  subtitle        VARCHAR(200),
  image           VARCHAR(500)    NOT NULL,
  image_public_id VARCHAR(300),
  type            ENUM('homepage','category','offer','popup') NOT NULL DEFAULT 'homepage',
  link            VARCHAR(500),
  is_active       TINYINT(1)      NOT NULL DEFAULT 1,
  sort_order      INT             NOT NULL DEFAULT 0,
  start_date      DATETIME        DEFAULT NULL,
  end_date        DATETIME        DEFAULT NULL,
  created_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_type_active (type, is_active, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ─── REVIEWS ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS reviews (
  id                  INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
  product_id          INT UNSIGNED    NOT NULL,
  user_id             INT UNSIGNED    NOT NULL,
  order_id            INT UNSIGNED    DEFAULT NULL,
  rating              TINYINT         NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title               VARCHAR(200),
  comment             TEXT,
  status              ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  is_verified_purchase TINYINT(1)     NOT NULL DEFAULT 0,
  helpful_votes       INT UNSIGNED    NOT NULL DEFAULT 0,
  admin_reply         TEXT            DEFAULT NULL,
  admin_reply_at      DATETIME        DEFAULT NULL,
  admin_replied_by    INT UNSIGNED    DEFAULT NULL,
  created_at          TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_product_user (product_id, user_id),
  INDEX idx_product_status (product_id, status),
  INDEX idx_status (status),
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS review_images (
  id          INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
  review_id   INT UNSIGNED    NOT NULL,
  url         VARCHAR(500)    NOT NULL,
  sort_order  INT             NOT NULL DEFAULT 0,
  FOREIGN KEY (review_id) REFERENCES reviews(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS review_helpful_votes (
  review_id   INT UNSIGNED    NOT NULL,
  user_id     INT UNSIGNED    NOT NULL,
  PRIMARY KEY (review_id, user_id),
  FOREIGN KEY (review_id) REFERENCES reviews(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ─── PRODUCT Q&A ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS product_questions (
  id          INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
  product_id  INT UNSIGNED    NOT NULL,
  user_id     INT UNSIGNED    NOT NULL,
  text        VARCHAR(500)    NOT NULL,
  status      ENUM('published','hidden') NOT NULL DEFAULT 'published',
  created_at  TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_product (product_id, created_at),
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS question_answers (
  id              INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
  question_id     INT UNSIGNED    NOT NULL,
  user_id         INT UNSIGNED    NOT NULL,
  is_seller       TINYINT(1)      NOT NULL DEFAULT 0,
  text            TEXT            NOT NULL,
  helpful_votes   INT UNSIGNED    NOT NULL DEFAULT 0,
  created_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (question_id) REFERENCES product_questions(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS answer_helpful_votes (
  answer_id   INT UNSIGNED    NOT NULL,
  user_id     INT UNSIGNED    NOT NULL,
  PRIMARY KEY (answer_id, user_id),
  FOREIGN KEY (answer_id) REFERENCES question_answers(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ─── CMS PAGES ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS cms_pages (
  id               INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
  title            VARCHAR(150)    NOT NULL,
  slug             VARCHAR(150)    NOT NULL UNIQUE,
  content          LONGTEXT,
  is_active        TINYINT(1)      NOT NULL DEFAULT 1,
  meta_title       VARCHAR(150),
  meta_description VARCHAR(300),
  sort_order       INT             NOT NULL DEFAULT 0,
  created_at       TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_active_order (is_active, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Seed default CMS pages
INSERT IGNORE INTO cms_pages (title, slug, content, sort_order) VALUES
('About Us',       'about-us',        '<h1>About Us</h1><p>Welcome to GroceryHub.</p>', 1),
('Privacy Policy', 'privacy-policy',  '<h1>Privacy Policy</h1><p>Your privacy matters.</p>', 2),
('Terms & Conditions', 'terms',       '<h1>Terms & Conditions</h1><p>Please read carefully.</p>', 3),
('Refund Policy',  'refund-policy',   '<h1>Refund Policy</h1><p>We offer easy returns.</p>', 4);

-- ─── OFFERS ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS offers (
  id                  INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
  type                ENUM('flashSale','bogo','combo','bundle','festival','categoryDiscount','brandDiscount') NOT NULL,
  title               VARCHAR(150)    NOT NULL,
  description         VARCHAR(500),
  image               VARCHAR(500)    DEFAULT NULL,
  discount_type       ENUM('percentage','flat') NOT NULL DEFAULT 'percentage',
  discount_value      DECIMAL(10,2)   NOT NULL DEFAULT 0,
  max_discount        DECIMAL(10,2)   DEFAULT NULL,
  min_purchase        DECIMAL(10,2)   NOT NULL DEFAULT 0,
  buy_quantity        INT UNSIGNED    DEFAULT NULL,
  get_quantity        INT UNSIGNED    DEFAULT NULL,
  bundle_products     JSON            DEFAULT NULL,
  applicable_products JSON            DEFAULT NULL,
  applicable_categories JSON          DEFAULT NULL,
  applicable_brands   JSON            DEFAULT NULL,
  start_date          DATETIME        NOT NULL,
  end_date            DATETIME        NOT NULL,
  is_active           TINYINT(1)      NOT NULL DEFAULT 1,
  usage_limit         INT UNSIGNED    DEFAULT NULL,
  used_count          INT UNSIGNED    NOT NULL DEFAULT 0,
  sort_order          INT             NOT NULL DEFAULT 0,
  created_at          TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_active_window (is_active, start_date, end_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

SET FOREIGN_KEY_CHECKS = 1;

SELECT 'Migration complete ✅' AS status;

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

console.log(`\n🎉 Migration complete! Tables created in "${DB}".`);
  console.log('   Open MySQL Workbench → refresh → you should see the tables.\n');

  await conn.end();
};

run().catch((err) => {
  console.error('❌ Migration failed:', err);
  process.exit(1);
});

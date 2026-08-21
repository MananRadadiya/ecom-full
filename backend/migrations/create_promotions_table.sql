-- 1. Create the new unified promotions table
CREATE TABLE IF NOT EXISTS promotions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  type ENUM('percentage', 'flat', 'bogo', 'combo', 'bundle', 'flashSale', 'festival', 'categoryDiscount', 'brandDiscount', 'spendAndSave', 'freeDelivery', 'freeProduct') NOT NULL,
  title VARCHAR(150) NOT NULL,
  description VARCHAR(500) DEFAULT NULL,
  image VARCHAR(500) DEFAULT NULL,
  
  -- True for coupons, False for auto-applied offers
  requires_code BOOLEAN DEFAULT 0,
  code VARCHAR(50) DEFAULT NULL UNIQUE,
  
  -- Discount configurations
  discount_type ENUM('percentage', 'flat', 'freeDelivery') NOT NULL DEFAULT 'percentage',
  discount_value DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  max_discount DECIMAL(10,2) DEFAULT NULL,
  min_purchase DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  
  -- BOGO / Free product specific
  buy_quantity INT UNSIGNED DEFAULT NULL,
  get_quantity INT UNSIGNED DEFAULT NULL,
  
  -- JSON arrays for targeting
  bundle_products JSON DEFAULT NULL,
  applicable_products JSON DEFAULT NULL,
  applicable_categories JSON DEFAULT NULL,
  applicable_brands JSON DEFAULT NULL,
  
  -- Timing & State
  start_date DATETIME NOT NULL,
  end_date DATETIME NOT NULL,
  is_active BOOLEAN DEFAULT 1,
  
  -- Usage Limits
  usage_limit INT UNSIGNED DEFAULT NULL,
  used_count INT UNSIGNED NOT NULL DEFAULT 0,
  per_user_limit INT UNSIGNED NOT NULL DEFAULT 1,
  is_first_order_only BOOLEAN NOT NULL DEFAULT 0,
  
  -- Engine behaviors
  auto_apply BOOLEAN NOT NULL DEFAULT 1,
  stackable BOOLEAN NOT NULL DEFAULT 0,
  priority INT NOT NULL DEFAULT 0,
  
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 2. Migrate existing offers into promotions
INSERT INTO promotions (
  type, title, description, image, requires_code, code, discount_type, discount_value, max_discount, 
  min_purchase, buy_quantity, get_quantity, bundle_products, applicable_products, 
  applicable_categories, applicable_brands, start_date, end_date, is_active, 
  usage_limit, used_count, per_user_limit, is_first_order_only, auto_apply, stackable, priority, sort_order, created_at, updated_at
)
SELECT 
  type, title, description, image, 0 AS requires_code, NULL AS code, discount_type, discount_value, max_discount,
  min_purchase, buy_quantity, get_quantity, bundle_products, applicable_products,
  applicable_categories, applicable_brands, start_date, end_date, is_active,
  usage_limit, used_count, 1 AS per_user_limit, 0 AS is_first_order_only, 1 AS auto_apply, 0 AS stackable, 0 AS priority, sort_order, created_at, updated_at
FROM offers;

-- 3. Migrate existing coupons into promotions
INSERT INTO promotions (
  type, title, description, image, requires_code, code, discount_type, discount_value, max_discount,
  min_purchase, buy_quantity, get_quantity, bundle_products, applicable_products,
  applicable_categories, applicable_brands, start_date, end_date, is_active,
  usage_limit, used_count, per_user_limit, is_first_order_only, auto_apply, stackable, priority, sort_order, created_at, updated_at
)
SELECT 
  'festival' AS type, CONCAT('Coupon: ', code) AS title, description, NULL AS image, 1 AS requires_code, code, 
  IF(type='freeDelivery', 'freeDelivery', type) AS discount_type, value AS discount_value, max_discount,
  min_order_amount AS min_purchase, NULL AS buy_quantity, NULL AS get_quantity, NULL AS bundle_products, NULL AS applicable_products,
  NULL AS applicable_categories, NULL AS applicable_brands, starts_at AS start_date, expires_at AS end_date, is_active,
  max_usage_count AS usage_limit, used_count, per_user_limit, is_first_order_only, 0 AS auto_apply, 0 AS stackable, 10 AS priority, 0 AS sort_order, created_at, updated_at
FROM coupons;

-- 4. Drop old tables safely
DROP TABLE IF EXISTS coupon_usage;
DROP TABLE IF EXISTS offers;
DROP TABLE IF EXISTS coupons;

-- 5. Create new promotion_usage table
CREATE TABLE IF NOT EXISTS promotion_usage (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  promotion_id INT UNSIGNED NOT NULL,
  user_id INT UNSIGNED NOT NULL,
  order_id INT UNSIGNED DEFAULT NULL,
  used_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_promotion_user (promotion_id, user_id),
  CONSTRAINT promotion_usage_ibfk_1 FOREIGN KEY (promotion_id) REFERENCES promotions (id) ON DELETE CASCADE
);

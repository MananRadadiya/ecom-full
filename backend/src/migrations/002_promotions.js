/**
 * Migration 002: Create unified promotions table
 *
 * Merges offers + coupons into a single promotions table,
 * adds promotion_usage for tracking, and drops the old tables.
 */
module.exports = {
  async up(conn) {
    // 1. Create the unified promotions table
    await conn.query(`
      CREATE TABLE IF NOT EXISTS promotions (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        type ENUM('percentage', 'flat', 'bogo', 'combo', 'bundle', 'flashSale', 'festival', 'categoryDiscount', 'brandDiscount', 'spendAndSave', 'freeDelivery', 'freeProduct') NOT NULL,
        title VARCHAR(150) NOT NULL,
        description VARCHAR(500) DEFAULT NULL,
        image VARCHAR(500) DEFAULT NULL,
        requires_code BOOLEAN DEFAULT 0,
        code VARCHAR(50) DEFAULT NULL UNIQUE,
        discount_type ENUM('percentage', 'flat', 'freeDelivery') NOT NULL DEFAULT 'percentage',
        discount_value DECIMAL(10,2) NOT NULL DEFAULT 0.00,
        max_discount DECIMAL(10,2) DEFAULT NULL,
        min_purchase DECIMAL(10,2) NOT NULL DEFAULT 0.00,
        buy_quantity INT UNSIGNED DEFAULT NULL,
        get_quantity INT UNSIGNED DEFAULT NULL,
        bundle_products JSON DEFAULT NULL,
        applicable_products JSON DEFAULT NULL,
        applicable_categories JSON DEFAULT NULL,
        applicable_brands JSON DEFAULT NULL,
        start_date DATETIME NOT NULL,
        end_date DATETIME NOT NULL,
        is_active BOOLEAN DEFAULT 1,
        usage_limit INT UNSIGNED DEFAULT NULL,
        used_count INT UNSIGNED NOT NULL DEFAULT 0,
        per_user_limit INT UNSIGNED NOT NULL DEFAULT 1,
        is_first_order_only BOOLEAN NOT NULL DEFAULT 0,
        auto_apply BOOLEAN NOT NULL DEFAULT 1,
        stackable BOOLEAN NOT NULL DEFAULT 0,
        priority INT NOT NULL DEFAULT 0,
        sort_order INT NOT NULL DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    // 2. Migrate existing offers into promotions (if offers table exists)
    const [tables] = await conn.query("SHOW TABLES LIKE 'offers'");
    if (tables.length > 0) {
      await conn.query(`
        INSERT INTO promotions (
          type, title, description, image, requires_code, code, discount_type, discount_value, max_discount,
          min_purchase, buy_quantity, get_quantity, bundle_products, applicable_products,
          applicable_categories, applicable_brands, start_date, end_date, is_active,
          usage_limit, used_count, per_user_limit, is_first_order_only, auto_apply, stackable, priority, sort_order, created_at, updated_at
        )
        SELECT
          type, title, description, image, 0, NULL, discount_type, discount_value, max_discount,
          min_purchase, buy_quantity, get_quantity, bundle_products, applicable_products,
          applicable_categories, applicable_brands, start_date, end_date, is_active,
          usage_limit, used_count, 1, 0, 1, 0, 0, sort_order, created_at, updated_at
        FROM offers
      `);
    }

    // 3. Migrate existing coupons into promotions (if coupons table exists)
    const [couponTables] = await conn.query("SHOW TABLES LIKE 'coupons'");
    if (couponTables.length > 0) {
      await conn.query(`
        INSERT INTO promotions (
          type, title, description, image, requires_code, code, discount_type, discount_value, max_discount,
          min_purchase, start_date, end_date, is_active,
          usage_limit, used_count, per_user_limit, is_first_order_only, auto_apply, stackable, priority, sort_order, created_at, updated_at
        )
        SELECT
          'festival', CONCAT('Coupon: ', code), description, NULL, 1, code,
          IF(type='freeDelivery', 'freeDelivery', type), value, max_discount,
          min_order_amount, starts_at, expires_at, is_active,
          max_usage_count, used_count, per_user_limit, is_first_order_only, 0, 0, 10, 0, created_at, updated_at
        FROM coupons
      `);
    }

    // 4. Drop old tables safely
    await conn.query('DROP TABLE IF EXISTS coupon_usage');
    await conn.query('DROP TABLE IF EXISTS offers');
    await conn.query('DROP TABLE IF EXISTS coupons');

    // 5. Create promotion_usage table
    await conn.query(`
      CREATE TABLE IF NOT EXISTS promotion_usage (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        promotion_id INT UNSIGNED NOT NULL,
        user_id INT UNSIGNED NOT NULL,
        order_id INT UNSIGNED DEFAULT NULL,
        used_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        KEY idx_promotion_user (promotion_id, user_id),
        CONSTRAINT promotion_usage_ibfk_1 FOREIGN KEY (promotion_id) REFERENCES promotions (id) ON DELETE CASCADE
      )
    `);
  },

  async down(conn) {
    // Rollback: drop new tables (data migration is not reversible)
    await conn.query('DROP TABLE IF EXISTS promotion_usage');
    await conn.query('DROP TABLE IF EXISTS promotions');
  },
};

const fs = require('fs');
const path = require('path');

const migratePath = path.join(__dirname, 'backend/src/scripts/migrate.js');
const seedPath = path.join(__dirname, 'backend/src/scripts/seed.js');

let migrateContent = fs.readFileSync(migratePath, 'utf8');
let seedContent = fs.readFileSync(seedPath, 'utf8');

// --- MIGRATE.JS FIXES ---

// 1. Replace old role_permissions schema
const oldRolePerms = `    CREATE TABLE IF NOT EXISTS role_permissions (
      id              INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
      role_id         INT UNSIGNED    NOT NULL,
      module          VARCHAR(50)     NOT NULL,
      action          ENUM('create','read','update','delete') NOT NULL,

      UNIQUE KEY uq_role_perm (role_id, module, action),
      FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE
    ) ENGINE=InnoDB`;

const newRolePerms = `    CREATE TABLE IF NOT EXISTS role_permissions (
      id         INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
      role_id    INT UNSIGNED    NOT NULL,
      module     VARCHAR(60)     NOT NULL,
      actions    JSON            NOT NULL DEFAULT (JSON_ARRAY()),
      FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
      UNIQUE KEY uq_role_module (role_id, module)
    ) ENGINE=InnoDB`;

migrateContent = migrateContent.replace(oldRolePerms, newRolePerms);

// 2. Replace old coupons schema
const oldCouponsSchema = `    CREATE TABLE IF NOT EXISTS coupons (
      id                INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
      code              VARCHAR(30)     NOT NULL UNIQUE,
      type              ENUM('flat','percentage','freeDelivery') NOT NULL,
      value             DECIMAL(10, 2)  DEFAULT 0,
      max_discount      DECIMAL(10, 2)  DEFAULT NULL,
      min_order_amount  DECIMAL(10, 2)  DEFAULT 0,
      is_active         TINYINT(1)      DEFAULT 1,
      first_order_only  TINYINT(1)      DEFAULT 0,
      usage_limit       INT             DEFAULT NULL,
      usage_count       INT             DEFAULT 0,
      expires_at        DATETIME        DEFAULT NULL,
      created_at        TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
      updated_at        TIMESTAMP       DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

      INDEX idx_coupons_code (code, is_active)
    ) ENGINE=InnoDB`;

const newCouponsSchema = `    CREATE TABLE IF NOT EXISTS coupons (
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
    ) ENGINE=InnoDB`;

migrateContent = migrateContent.replace(oldCouponsSchema, newCouponsSchema);

// 3. Remove duplicate creation from appended SQL string
migrateContent = migrateContent.replace(/CREATE TABLE IF NOT EXISTS roles \([\\s\\S]*?\) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;/g, '');
migrateContent = migrateContent.replace(/CREATE TABLE IF NOT EXISTS role_permissions \([\\s\\S]*?\) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;/g, '');
migrateContent = migrateContent.replace(/CREATE TABLE IF NOT EXISTS coupons \([\\s\\S]*?\) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;/g, '');

fs.writeFileSync(migratePath, migrateContent);

// --- SEED.JS FIXES ---

// 1. Replace old role_permissions insertion
const oldRoleInsert = `        for (const p of r.perms) {
          for (const action of p.actions) {
            await conn.query(
              \`INSERT INTO role_permissions (role_id, module, action) VALUES (?,?,?)\`,
              [res.insertId, p.module, action]
            );
          }
        }`;

const newRoleInsert = `        for (const p of r.perms) {
          await conn.query(
            \`INSERT INTO role_permissions (role_id, module, actions) VALUES (?,?,?)\`,
            [res.insertId, p.module, JSON.stringify(p.actions)]
          );
        }`;

seedContent = seedContent.replace(oldRoleInsert, newRoleInsert);

// 2. Remove old coupons seeding block completely
const oldCouponsSeedBlock = `    // ════════════════════════════════════════════════════════════════════════════════════════
    // 8. COUPONS
    // ════════════════════════════════════════════════════════════════════════════════════════
    console.log('8. Seeding coupons...');
    for (const c of COUPONS) {
      await conn.query(
        \`INSERT INTO coupons
           (code, type, value, max_discount, min_order_amount, is_active, first_order_only, expires_at)
         VALUES (?,?,?,?,?,?,?,?)\`,
        [c.code, c.type, c.value, c.max_discount, c.min_order, 1, c.first_order_only, c.expires_at]
      );
    }
    console.log(\`   ✅ \${COUPONS.length} coupons (\${COUPONS.filter(c => c.expires_at > new Date()).length} active, \${COUPONS.filter(c => c.expires_at <= new Date()).length} expired)\`);`;

seedContent = seedContent.replace(oldCouponsSeedBlock, '');

// Also remove the COUPONS array definition
const couponsArrayRegex = /const COUPONS = \[\s*\{ code:[^\]]+\];/s;
seedContent = seedContent.replace(couponsArrayRegex, '');

fs.writeFileSync(seedPath, seedContent);
console.log('Fixes applied successfully!');

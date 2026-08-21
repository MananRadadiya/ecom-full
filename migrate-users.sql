-- MySQL Migration Script — Creates tables for the User module only.
-- This drops the database and recreates it to clear all other tables.

-- 1. Clear Database and Start Fresh
DROP DATABASE IF EXISTS `grocery_ecommerce`;
CREATE DATABASE `grocery_ecommerce` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `grocery_ecommerce`;

-- 2. Create ROLES Table
CREATE TABLE IF NOT EXISTS roles (
  id              INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
  name            VARCHAR(60)     NOT NULL UNIQUE,
  description     VARCHAR(200)    DEFAULT NULL,
  is_super_admin  TINYINT(1)      DEFAULT 0,
  is_system       TINYINT(1)      DEFAULT 0,
  created_at      TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP       DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 3. Create ROLE_PERMISSIONS Table
CREATE TABLE IF NOT EXISTS role_permissions (
  id              INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
  role_id         INT UNSIGNED    NOT NULL,
  module          VARCHAR(50)     NOT NULL,
  action          ENUM('create','read','update','delete') NOT NULL,
  UNIQUE KEY uq_role_perm (role_id, module, action),
  FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 4. Create USERS Table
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
) ENGINE=InnoDB;

-- 5. Create CUSTOMERS Table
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
) ENGINE=InnoDB;

-- 6. Create CUSTOMER_ADDRESSES Table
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
) ENGINE=InnoDB;

-- 7. Create CUSTOMER_SAVED_PAYMENTS Table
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
) ENGINE=InnoDB;

-- 8. Create ADMIN_PROFILES Table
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
) ENGINE=InnoDB;

-- 9. Create DRIVERS Table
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
) ENGINE=InnoDB;

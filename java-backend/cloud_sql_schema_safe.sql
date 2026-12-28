-- ============================================================================
-- SmartLocker - SAFE Google Cloud SQL (MySQL 8.0) Schema Import (DDL ONLY)
-- ============================================================================
-- SAFETY GUARANTEES:
--   * Preserves all existing tables and records.
--   * Uses CREATE DATABASE IF NOT EXISTS and CREATE TABLE IF NOT EXISTS only.
--   * Contains NO DROP, TRUNCATE, DELETE, ALTER, INSERT, or UPDATE statements.
--   * Safe to run if any or all of the six tables already exist.
-- ============================================================================

CREATE DATABASE IF NOT EXISTS smartlocker
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE smartlocker;

-- 1. app_users
CREATE TABLE IF NOT EXISTS app_users (
  user_id VARCHAR(32) NOT NULL,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL,
  password_hash VARCHAR(120) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  role VARCHAR(16) NOT NULL,
  status VARCHAR(16) NOT NULL,
  registration_date DATE NOT NULL,
  PRIMARY KEY (user_id),
  UNIQUE KEY uk_app_users_email (email),
  CONSTRAINT chk_user_role CHECK (role IN ('ADMIN', 'USER')),
  CONSTRAINT chk_user_status CHECK (status IN ('ACTIVE', 'INACTIVE'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. lockers
CREATE TABLE IF NOT EXISTS lockers (
  locker_id VARCHAR(32) NOT NULL,
  locker_number VARCHAR(32) NOT NULL,
  location VARCHAR(120) NOT NULL,
  size VARCHAR(24) NOT NULL,
  price DECIMAL(12, 2) NOT NULL,
  status VARCHAR(24) NOT NULL,
  description VARCHAR(500) NOT NULL,
  PRIMARY KEY (locker_id),
  UNIQUE KEY uk_lockers_number (locker_number),
  CONSTRAINT chk_locker_size CHECK (size IN ('SMALL', 'MEDIUM', 'LARGE', 'EXTRA_LARGE')),
  CONSTRAINT chk_locker_status CHECK (status IN ('AVAILABLE', 'OCCUPIED', 'RESERVED', 'MAINTENANCE')),
  CONSTRAINT chk_locker_price CHECK (price >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. locker_rentals
CREATE TABLE IF NOT EXISTS locker_rentals (
  rental_id VARCHAR(32) NOT NULL,
  user_id VARCHAR(32) NOT NULL,
  locker_id VARCHAR(32) NOT NULL,
  booking_date DATE NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  amount DECIMAL(12, 2) NOT NULL,
  booking_status VARCHAR(24) NOT NULL,
  payment_status VARCHAR(24) NOT NULL,
  rejection_reason VARCHAR(500) NULL,
  completion_date DATE NULL,
  PRIMARY KEY (rental_id),
  KEY idx_rental_locker_dates (locker_id, start_date, end_date),
  KEY idx_rental_user (user_id),
  CONSTRAINT fk_rental_user FOREIGN KEY (user_id) REFERENCES app_users (user_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_rental_locker FOREIGN KEY (locker_id) REFERENCES lockers (locker_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_booking_status CHECK (booking_status IN ('PENDING', 'APPROVED', 'ACTIVE', 'REJECTED', 'COMPLETED', 'CANCELLED')),
  CONSTRAINT chk_rental_payment_status CHECK (payment_status IN ('PAID', 'PENDING', 'FAILED')),
  CONSTRAINT chk_rental_dates CHECK (end_date >= start_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. payments
CREATE TABLE IF NOT EXISTS payments (
  payment_id VARCHAR(32) NOT NULL,
  rental_id VARCHAR(32) NOT NULL,
  user_id VARCHAR(32) NOT NULL,
  amount DECIMAL(12, 2) NOT NULL,
  payment_date DATE NOT NULL,
  payment_method VARCHAR(24) NOT NULL,
  payment_status VARCHAR(24) NOT NULL,
  PRIMARY KEY (payment_id),
  KEY idx_payment_rental (rental_id),
  KEY idx_payment_user (user_id),
  CONSTRAINT fk_payment_rental FOREIGN KEY (rental_id) REFERENCES locker_rentals (rental_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_payment_user FOREIGN KEY (user_id) REFERENCES app_users (user_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_payment_method CHECK (payment_method IN ('CAMPUS_CARD', 'UPI_INSTANT', 'CREDIT_CARD', 'NET_BANKING')),
  CONSTRAINT chk_payment_status CHECK (payment_status IN ('PAID', 'PENDING', 'FAILED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. maintenance_records
CREATE TABLE IF NOT EXISTS maintenance_records (
  maintenance_id VARCHAR(32) NOT NULL,
  locker_id VARCHAR(32) NOT NULL,
  issue_description VARCHAR(600) NOT NULL,
  start_date DATE NOT NULL,
  completion_date DATE NULL,
  status VARCHAR(24) NOT NULL,
  PRIMARY KEY (maintenance_id),
  KEY idx_maintenance_locker (locker_id),
  CONSTRAINT fk_maintenance_locker FOREIGN KEY (locker_id) REFERENCES lockers (locker_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_maintenance_status CHECK (status IN ('IN_PROGRESS', 'COMPLETED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. notifications
CREATE TABLE IF NOT EXISTS notifications (
  notification_id VARCHAR(40) NOT NULL,
  recipient_id VARCHAR(32) NOT NULL,
  title VARCHAR(160) NOT NULL,
  message VARCHAR(600) NOT NULL,
  category VARCHAR(24) NOT NULL,
  created_at DATE NOT NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (notification_id),
  KEY idx_notification_recipient (recipient_id, is_read),
  CONSTRAINT chk_notification_category CHECK (
    category IN ('BOOKING', 'APPROVAL', 'REJECTION', 'ALLOCATION', 'EXPIRY', 'RENEWAL', 'PAYMENT', 'MAINTENANCE')
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

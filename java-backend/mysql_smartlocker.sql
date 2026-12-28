-- ============================================================================
-- Smart Locker Allocation System - MySQL 8.0+ Schema & Queries
-- Matches Java Spring Boot JPA entities in java-backend/src/main/java/com/smartlocker/model/
-- ============================================================================

-- 1. CREATE & SELECT DATABASE
CREATE DATABASE IF NOT EXISTS smartlocker
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE smartlocker;

-- ============================================================================
-- 2. CREATE TABLES (DDL)
-- ============================================================================

-- Table: app_users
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

-- Table: lockers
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

-- Table: locker_rentals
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

-- Table: payments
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

-- Table: maintenance_records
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

-- Table: notifications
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

-- ============================================================================
-- 3. INSPECT DATABASE & TABLES
-- ============================================================================
SHOW TABLES;
DESCRIBE app_users;
DESCRIBE lockers;
DESCRIBE locker_rentals;
DESCRIBE payments;
DESCRIBE maintenance_records;
DESCRIBE notifications;

-- ============================================================================
-- 4. VERIFY SEEDED DATA (Run after starting Spring Boot with app.seed.enabled=true)
-- Note: Spring Boot DataInitializer seeds 21 users (with real BCrypt hashes),
-- 100 lockers, rentals, payments, maintenance tickets, and notifications.
-- ============================================================================
SELECT 'app_users' AS table_name, COUNT(*) AS row_count FROM app_users
UNION ALL SELECT 'lockers', COUNT(*) FROM lockers
UNION ALL SELECT 'locker_rentals', COUNT(*) FROM locker_rentals
UNION ALL SELECT 'payments', COUNT(*) FROM payments
UNION ALL SELECT 'maintenance_records', COUNT(*) FROM maintenance_records
UNION ALL SELECT 'notifications', COUNT(*) FROM notifications;

-- ============================================================================
-- 5. SAMPLE MANUAL INSERT QUERIES (Optional - only if NOT using auto-seeding)
-- For app_users login via Spring Boot, password_hash MUST be a valid BCrypt hash.
-- ============================================================================
INSERT INTO lockers (locker_id, locker_number, location, size, price, status, description)
VALUES
  ('LOC-101', 'L101', 'Main Library', 'SMALL', 30.00, 'AVAILABLE', 'Main Library - Small smart compartment.'),
  ('LOC-102', 'L102', 'Engineering Block A', 'MEDIUM', 50.00, 'AVAILABLE', 'Engineering Block A - Medium smart compartment.'),
  ('LOC-103', 'L103', 'Innovation Center', 'LARGE', 80.00, 'AVAILABLE', 'Innovation Center - Large smart compartment.'),
  ('LOC-104', 'L104', 'Central Admin Hub', 'EXTRA_LARGE', 120.00, 'AVAILABLE', 'Central Admin Hub - Extra Large smart compartment.');

-- ============================================================================
-- 6. CORE SELECT & JOIN QUERIES
-- ============================================================================

-- 6.1 List all users (excluding password hashes)
SELECT user_id, name, email, phone, role, status, registration_date
FROM app_users
ORDER BY registration_date DESC;

-- 6.2 List all available lockers sorted by price
SELECT locker_id, locker_number, location, size, price, status, description
FROM lockers
WHERE status = 'AVAILABLE'
ORDER BY location ASC, price ASC;

-- 6.3 Check locker availability for a date range (overlap check)
-- Replace dates and locker_id as needed
SELECT l.locker_id, l.locker_number, l.location, l.size, l.price
FROM lockers l
WHERE l.status <> 'MAINTENANCE'
  AND NOT EXISTS (
    SELECT 1
    FROM locker_rentals r
    WHERE r.locker_id = l.locker_id
      AND r.booking_status IN ('PENDING', 'APPROVED', 'ACTIVE')
      AND r.start_date <= '2026-12-31'
      AND r.end_date >= '2026-12-27'
  )
ORDER BY l.locker_number;

-- 6.4 Full booking details with user and locker info
SELECT
  r.rental_id,
  u.name AS user_name,
  u.email AS user_email,
  l.locker_number,
  l.location,
  l.size,
  r.booking_date,
  r.start_date,
  r.end_date,
  r.amount,
  r.booking_status,
  r.payment_status,
  r.rejection_reason,
  r.completion_date
FROM locker_rentals r
JOIN app_users u ON u.user_id = r.user_id
JOIN lockers l ON l.locker_id = r.locker_id
ORDER BY r.booking_date DESC, r.rental_id DESC;

-- 6.5 Pending booking requests awaiting admin approval
SELECT
  r.rental_id,
  u.name AS user_name,
  l.locker_number,
  l.location,
  r.start_date,
  r.end_date,
  r.amount
FROM locker_rentals r
JOIN app_users u ON u.user_id = r.user_id
JOIN lockers l ON l.locker_id = r.locker_id
WHERE r.booking_status = 'PENDING'
ORDER BY r.booking_date ASC;

-- 6.6 Active and overdue rentals
SELECT
  r.rental_id,
  u.name AS user_name,
  u.phone,
  l.locker_number,
  l.location,
  r.start_date,
  r.end_date,
  DATEDIFF(CURDATE(), r.end_date) AS days_overdue
FROM locker_rentals r
JOIN app_users u ON u.user_id = r.user_id
JOIN lockers l ON l.locker_id = r.locker_id
WHERE r.booking_status = 'ACTIVE'
  AND r.end_date < CURDATE()
ORDER BY r.end_date ASC;

-- 6.7 Payment records with user and locker details
SELECT
  p.payment_id,
  p.rental_id,
  u.name AS user_name,
  l.locker_number,
  p.amount,
  p.payment_date,
  p.payment_method,
  p.payment_status
FROM payments p
JOIN app_users u ON u.user_id = p.user_id
JOIN locker_rentals r ON r.rental_id = p.rental_id
JOIN lockers l ON l.locker_id = r.locker_id
ORDER BY p.payment_date DESC;

-- 6.8 Active maintenance tickets
SELECT
  m.maintenance_id,
  l.locker_number,
  l.location,
  m.issue_description,
  m.start_date,
  m.completion_date,
  m.status
FROM maintenance_records m
JOIN lockers l ON l.locker_id = m.locker_id
WHERE m.status = 'IN_PROGRESS'
ORDER BY m.start_date ASC;

-- 6.9 Unread notifications for Admin or a specific user
SELECT notification_id, recipient_id, title, message, category, created_at, is_read
FROM notifications
WHERE recipient_id = 'ADMIN'
  AND is_read = 0
ORDER BY created_at DESC;

-- ============================================================================
-- 7. UPDATE & DELETE WORKFLOW QUERIES
-- ============================================================================

-- 7.1 Approve a pending booking and occupy the locker (use inside a transaction)
START TRANSACTION;
UPDATE locker_rentals
SET booking_status = 'ACTIVE', payment_status = 'PAID'
WHERE rental_id = 'BK-1031' AND booking_status = 'PENDING';

UPDATE payments
SET payment_status = 'PAID'
WHERE rental_id = 'BK-1031';

UPDATE lockers l
JOIN locker_rentals r ON r.locker_id = l.locker_id
SET l.status = 'OCCUPIED'
WHERE r.rental_id = 'BK-1031';
COMMIT;

-- 7.2 Reject a pending booking with reason
UPDATE locker_rentals
SET booking_status = 'REJECTED',
    payment_status = 'FAILED',
    rejection_reason = 'Selected zone scheduled for maintenance.'
WHERE rental_id = 'BK-1032' AND booking_status = 'PENDING';

UPDATE payments
SET payment_status = 'FAILED'
WHERE rental_id = 'BK-1032';

-- 7.3 Complete an active rental and free the locker
START TRANSACTION;
UPDATE locker_rentals
SET booking_status = 'COMPLETED',
    completion_date = CURDATE()
WHERE rental_id = 'BK-1001' AND booking_status = 'ACTIVE';

UPDATE lockers l
JOIN locker_rentals r ON r.locker_id = l.locker_id
SET l.status = 'AVAILABLE'
WHERE r.rental_id = 'BK-1001';
COMMIT;

-- 7.4 Put a locker under maintenance
START TRANSACTION;
INSERT INTO maintenance_records (maintenance_id, locker_id, issue_description, start_date, completion_date, status)
VALUES ('MNT-300', 'LOC-001', 'Keypad sensor replacement required.', CURDATE(), NULL, 'IN_PROGRESS');

UPDATE lockers
SET status = 'MAINTENANCE'
WHERE locker_id = 'LOC-001';
COMMIT;

-- 7.5 Mark maintenance completed and make locker available
START TRANSACTION;
UPDATE maintenance_records
SET status = 'COMPLETED',
    completion_date = CURDATE()
WHERE maintenance_id = 'MNT-300';

UPDATE lockers l
JOIN maintenance_records m ON m.locker_id = l.locker_id
SET l.status = 'AVAILABLE'
WHERE m.maintenance_id = 'MNT-300';
COMMIT;

-- 7.6 Mark notification as read
UPDATE notifications
SET is_read = 1
WHERE notification_id = 'NTF-101';

-- 7.7 Delete a test locker (only succeeds if no rentals/maintenance reference it)
DELETE FROM lockers
WHERE locker_id = 'LOC-104';

-- ============================================================================
-- 8. DASHBOARD & ANALYTICS QUERIES
-- ============================================================================

-- 8.1 Locker status summary
SELECT status, COUNT(*) AS locker_count
FROM lockers
GROUP BY status
ORDER BY locker_count DESC;

-- 8.2 Utilization by location
SELECT
  location,
  COUNT(*) AS total_lockers,
  SUM(CASE WHEN status = 'AVAILABLE' THEN 1 ELSE 0 END) AS available,
  SUM(CASE WHEN status = 'OCCUPIED' THEN 1 ELSE 0 END) AS occupied,
  SUM(CASE WHEN status = 'RESERVED' THEN 1 ELSE 0 END) AS reserved,
  SUM(CASE WHEN status = 'MAINTENANCE' THEN 1 ELSE 0 END) AS maintenance,
  ROUND(
    100.0 * SUM(CASE WHEN status IN ('OCCUPIED', 'RESERVED') THEN 1 ELSE 0 END) / COUNT(*),
    2
  ) AS utilization_pct
FROM lockers
GROUP BY location
ORDER BY utilization_pct DESC;

-- 8.3 Total paid revenue by payment method (INR)
SELECT
  payment_method,
  COUNT(*) AS transaction_count,
  SUM(amount) AS total_revenue_inr
FROM payments
WHERE payment_status = 'PAID'
GROUP BY payment_method
ORDER BY total_revenue_inr DESC;

-- 8.4 Monthly revenue trend (INR)
SELECT
  DATE_FORMAT(payment_date, '%Y-%m') AS month_year,
  COUNT(*) AS paid_transactions,
  SUM(amount) AS revenue_inr
FROM payments
WHERE payment_status = 'PAID'
GROUP BY DATE_FORMAT(payment_date, '%Y-%m')
ORDER BY month_year ASC;

-- 8.5 Top users by total spend (INR)
SELECT
  u.user_id,
  u.name,
  u.email,
  COUNT(p.payment_id) AS paid_bookings,
  COALESCE(SUM(p.amount), 0) AS total_spent_inr
FROM app_users u
LEFT JOIN payments p ON p.user_id = u.user_id AND p.payment_status = 'PAID'
WHERE u.role = 'USER'
GROUP BY u.user_id, u.name, u.email
ORDER BY total_spent_inr DESC
LIMIT 10;

-- 8.6 Revenue by locker size (INR)
SELECT
  l.size,
  COUNT(r.rental_id) AS total_rentals,
  SUM(CASE WHEN r.payment_status = 'PAID' THEN r.amount ELSE 0 END) AS total_revenue_inr
FROM lockers l
LEFT JOIN locker_rentals r ON r.locker_id = l.locker_id
GROUP BY l.size
ORDER BY total_revenue_inr DESC;

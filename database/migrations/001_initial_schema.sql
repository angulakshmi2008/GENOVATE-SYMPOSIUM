-- Migration 001: Initial GENOVATE 2027 Schema
-- Preserves existing data (idempotent CREATE IF NOT EXISTS / INSERT IGNORE)

CREATE DATABASE IF NOT EXISTS genovate_2027
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE genovate_2027;

CREATE TABLE IF NOT EXISTS schema_migrations (
  id VARCHAR(64) PRIMARY KEY,
  description VARCHAR(255) NOT NULL,
  applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS symposium_settings (
  id INT PRIMARY KEY DEFAULT 1,
  event_date VARCHAR(20) NOT NULL DEFAULT '2027-02-01',
  event_time VARCHAR(20) NULL DEFAULT NULL,
  date_display VARCHAR(120) NOT NULL DEFAULT 'February 1, 2027 — Tentative',
  whatsapp_group_link VARCHAR(512) NULL DEFAULT NULL,
  payment_qr_data_url MEDIUMTEXT NULL,
  payment_account_details TEXT NULL,
  payment_instructions TEXT NULL,
  internal_regno_regex VARCHAR(120) NOT NULL DEFAULT '^[A-Za-z0-9\\-\\/]{6,20}$',
  sheets_spreadsheet_url VARCHAR(512) NULL DEFAULT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO symposium_settings (id, event_date, event_time, date_display, payment_instructions)
VALUES (
  1,
  '2027-02-01',
  NULL,
  'February 1, 2027 — Tentative',
  'Scan the official organizer QR code and submit the exact payable amount along with the transaction reference (UTR) and payment screenshot.'
);

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  google_sub VARCHAR(128) NOT NULL UNIQUE,
  email VARCHAR(255) NOT NULL UNIQUE,
  name VARCHAR(255) NOT NULL,
  avatar_url VARCHAR(512) NULL,
  role ENUM('participant', 'admin') NOT NULL DEFAULT 'participant',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS registrations (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  registration_ref VARCHAR(32) NOT NULL UNIQUE,
  user_id BIGINT UNSIGNED NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  google_email VARCHAR(255) NOT NULL UNIQUE,
  phone VARCHAR(30) NOT NULL,
  participant_type ENUM('internal', 'external') NOT NULL,
  college_name VARCHAR(255) NOT NULL,
  internal_reg_no VARCHAR(64) NULL,
  rules_accepted TINYINT(1) NOT NULL DEFAULT 1,
  total_amount INT UNSIGNED NOT NULL DEFAULT 0,
  utr_normalized VARCHAR(64) NULL UNIQUE,
  status ENUM('PENDING', 'APPROVED', 'REJECTED', 'FLAGGED') NOT NULL DEFAULT 'PENDING',
  status_reason TEXT NULL,
  reviewed_by VARCHAR(255) NULL,
  reviewed_at DATETIME NULL,
  sheets_synced TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_reg_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT,
  INDEX idx_reg_status (status),
  INDEX idx_reg_type (participant_type),
  INDEX idx_reg_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS payment_screenshots (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  registration_id BIGINT UNSIGNED NOT NULL UNIQUE,
  mime_type VARCHAR(64) NOT NULL,
  file_size INT UNSIGNED NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  image_data MEDIUMBLOB NOT NULL,
  uploaded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_screenshot_reg FOREIGN KEY (registration_id) REFERENCES registrations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS registration_events (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  registration_id BIGINT UNSIGNED NOT NULL,
  item_id VARCHAR(64) NOT NULL,
  item_type ENUM('technical', 'non_technical', 'sport') NOT NULL,
  item_title VARCHAR(255) NOT NULL,
  fee_amount INT UNSIGNED NOT NULL,
  team_name VARCHAR(255) NULL,
  CONSTRAINT fk_regevent_reg FOREIGN KEY (registration_id) REFERENCES registrations(id) ON DELETE CASCADE,
  UNIQUE KEY uq_reg_item (registration_id, item_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS registration_team_members (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  registration_event_id BIGINT UNSIGNED NOT NULL,
  member_name VARCHAR(255) NOT NULL,
  member_email VARCHAR(255) NULL,
  member_phone VARCHAR(30) NULL,
  CONSTRAINT fk_teammember_regevent FOREIGN KEY (registration_event_id) REFERENCES registration_events(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  registration_id BIGINT UNSIGNED NOT NULL,
  admin_email VARCHAR(255) NOT NULL,
  action ENUM('APPROVED', 'REJECTED', 'FLAGGED', 'CREATED') NOT NULL,
  reason TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_audit_reg FOREIGN KEY (registration_id) REFERENCES registrations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS contact_messages (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  subject VARCHAR(255) NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO schema_migrations (id, description)
VALUES ('001_initial_schema', 'Create core GENOVATE 2027 symposium tables, foreign keys, unique constraints, and indexes');

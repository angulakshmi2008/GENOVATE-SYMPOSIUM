-- Migration 002: Editable Events Catalog Table (Technical & Non-Technical)
-- Stores event metadata, fees, participation/team constraints, rules, instructions, and enabled state.

CREATE TABLE IF NOT EXISTS events (
  id VARCHAR(64) PRIMARY KEY,
  sort_order INT NOT NULL DEFAULT 1,
  title VARCHAR(255) NOT NULL,
  category VARCHAR(120) NOT NULL DEFAULT 'Technical Challenge',
  classification ENUM('technical', 'non_technical') NOT NULL DEFAULT 'technical',
  short_description TEXT NOT NULL,
  full_description MEDIUMTEXT NOT NULL,
  rules_json MEDIUMTEXT NOT NULL,
  instructions_json MEDIUMTEXT NOT NULL,
  fee_amount INT UNSIGNED NOT NULL DEFAULT 100,
  is_team TINYINT(1) NOT NULL DEFAULT 0,
  min_team_members INT UNSIGNED NOT NULL DEFAULT 1,
  max_team_members INT UNSIGNED NOT NULL DEFAULT 1,
  team_size VARCHAR(120) NULL,
  venue VARCHAR(255) NULL,
  duration VARCHAR(120) NULL,
  coordinator_name VARCHAR(255) NULL,
  coordinator_phone VARCHAR(30) NULL,
  is_enabled TINYINT(1) NOT NULL DEFAULT 1,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_events_enabled_sort (is_enabled, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO schema_migrations (id, description)
VALUES ('002_events_catalog', 'Create persistent editable events table for Technical and Non-Technical events');

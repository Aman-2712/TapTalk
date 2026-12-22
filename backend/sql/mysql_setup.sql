-- TapTalk — Powered By Blink: MySQL 8.0 Database Setup
-- Run: mysql -u root -p < backend/sql/mysql_setup.sql

CREATE DATABASE IF NOT EXISTS taptalk
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE taptalk;

CREATE TABLE IF NOT EXISTS user_adaptability_profiles (
  user_id VARCHAR(120) PRIMARY KEY,
  display_name VARCHAR(255) NOT NULL DEFAULT 'User',
  preferred_language VARCHAR(20) NOT NULL DEFAULT 'en',
  blink_mode VARCHAR(32) NOT NULL DEFAULT 'binocular',
  confirm_mode VARCHAR(20) NOT NULL DEFAULT 'blink',
  dwell_ms INT NOT NULL DEFAULT 900,
  repeat_seconds INT NOT NULL DEFAULT 5,
  baseline_head JSON NULL,
  calibration_poly JSON NULL,
  need_importance JSON NULL,
  custom_needs JSON NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS user_emergency_contacts (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(120) NOT NULL,
  name VARCHAR(120) NOT NULL,
  relation VARCHAR(80) NOT NULL DEFAULT 'Caregiver',
  phone VARCHAR(32) NOT NULL,
  order_index INT NOT NULL DEFAULT 1,
  INDEX idx_user_contacts (user_id, order_index)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

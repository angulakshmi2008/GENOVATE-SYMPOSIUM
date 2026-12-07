-- GENOVATE 2027 — Dedicated Least-Privilege Application User Setup
-- Run this once as a MySQL admin (e.g. in MySQL Workbench) after replacing
-- 'REPLACE_WITH_STRONG_PASSWORD' with your chosen password.
-- Put the same username/password in .env.local (MYSQL_USER=genovate_app, MYSQL_PASSWORD=...).

CREATE DATABASE IF NOT EXISTS genovate_2027
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'genovate_app'@'localhost'
  IDENTIFIED BY 'REPLACE_WITH_STRONG_PASSWORD';

GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, INDEX, ALTER, REFERENCES
  ON genovate_2027.*
  TO 'genovate_app'@'localhost';

FLUSH PRIVILEGES;

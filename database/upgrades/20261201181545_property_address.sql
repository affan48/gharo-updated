-- =====================================================================
-- Gharo Properties — upgrade: 20261201181545_property_address
-- For an EXISTING database that was installed from an earlier gharo-properties.sql.
-- 1. BACK UP the database first (phpMyAdmin → Export).
-- 2. Check it has not been applied already: SELECT migration_name FROM _prisma_migrations WHERE migration_name = '20261201181545_property_address';
--    If that returns a row, do NOT import this file.
-- 3. phpMyAdmin → select the database → Import → this file.
-- Import ALL upgrade files that are not yet applied, oldest first; only the newest one contains content.
-- Equivalent terminal method: npm run db:deploy && npm run db:seed
-- No DROP statements; existing content is preserved.
-- =====================================================================

SET NAMES utf8mb4;
SET time_zone = '+00:00';

-- AlterTable
ALTER TABLE `properties` ADD COLUMN `address` VARCHAR(300) NOT NULL DEFAULT '';

INSERT INTO `_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `rolled_back_at`, `started_at`, `applied_steps_count`) VALUES ('4a5f9a5d-f647-58ca-a7e0-736ba11afe0f', '44207bd246adbc0525910b91ecf3ca1c7c6b90ee97b49bb319e91fa671d7c929', CURRENT_TIMESTAMP(3), '20261201181545_property_address', NULL, NULL, CURRENT_TIMESTAMP(3), 1) ON DUPLICATE KEY UPDATE `id` = `id`;

-- structure only — the newest upgrade file adds the current default content

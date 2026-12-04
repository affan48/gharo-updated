-- =====================================================================
-- Gharo Properties — upgrade: 20261130191132_policy_pages
-- For an EXISTING database that was installed from an earlier gharo-properties.sql.
-- 1. BACK UP the database first (phpMyAdmin → Export).
-- 2. Check it has not been applied already: SELECT migration_name FROM _prisma_migrations WHERE migration_name = '20261130191132_policy_pages';
--    If that returns a row, do NOT import this file.
-- 3. phpMyAdmin → select the database → Import → this file.
-- Import ALL upgrade files that are not yet applied, oldest first; only the newest one contains content.
-- Equivalent terminal method: npm run db:deploy && npm run db:seed
-- No DROP statements; existing content is preserved.
-- =====================================================================

SET NAMES utf8mb4;
SET time_zone = '+00:00';

-- AlterTable
ALTER TABLE `pages` ADD COLUMN `footer_label` VARCHAR(80) NOT NULL DEFAULT '',
    ADD COLUMN `footer_position` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `kind` VARCHAR(20) NOT NULL DEFAULT 'standard',
    ADD COLUMN `show_in_footer` BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX `pages_kind_footer_position_idx` ON `pages`(`kind`, `footer_position`);

INSERT INTO `_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `rolled_back_at`, `started_at`, `applied_steps_count`) VALUES ('bc773100-4982-5346-a411-8177d977c49a', 'd618a52f2f11871bc9db7f12dc356a8284bcab8dbd40fb90b10fdd39a7fc6b4c', CURRENT_TIMESTAMP(3), '20261130191132_policy_pages', NULL, NULL, CURRENT_TIMESTAMP(3), 1) ON DUPLICATE KEY UPDATE `id` = `id`;

-- structure only — the newest upgrade file adds the current default content

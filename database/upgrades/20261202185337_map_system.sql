-- =====================================================================
-- Gharo Properties — upgrade: 20261202185337_map_system
-- For an EXISTING database that was installed from an earlier gharo-properties.sql.
-- 1. BACK UP the database first (phpMyAdmin → Export).
-- 2. Check it has not been applied already: SELECT migration_name FROM _prisma_migrations WHERE migration_name = '20261202185337_map_system';
--    If that returns a row, do NOT import this file.
-- 3. phpMyAdmin → select the database → Import → this file.
-- Import ALL upgrade files that are not yet applied, oldest first; only the newest one contains content.
-- Equivalent terminal method: npm run db:deploy && npm run db:seed
-- No DROP statements; existing content is preserved.
-- =====================================================================

SET NAMES utf8mb4;
SET time_zone = '+00:00';

-- AlterTable
ALTER TABLE `connectivity_chapters` ADD COLUMN `routes` JSON NULL,
    ADD COLUMN `subtitle` VARCHAR(160) NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE `map_locations` ADD COLUMN `category` VARCHAR(24) NOT NULL DEFAULT 'existing',
    ADD COLUMN `heading` VARCHAR(160) NOT NULL DEFAULT '',
    ADD COLUMN `relation` VARCHAR(800) NOT NULL DEFAULT '',
    ADD COLUMN `significance` VARCHAR(800) NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE `map_routes` ADD COLUMN `anim_ms` INTEGER NOT NULL DEFAULT 2500,
    ADD COLUMN `animated` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `category` VARCHAR(24) NOT NULL DEFAULT 'existing',
    ADD COLUMN `color` VARCHAR(16) NOT NULL DEFAULT '',
    ADD COLUMN `dashed` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `mode` VARCHAR(12) NOT NULL DEFAULT 'road',
    ADD COLUMN `summary` VARCHAR(800) NOT NULL DEFAULT '',
    ADD COLUMN `width` DOUBLE NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE `map_zones` ADD COLUMN `category` VARCHAR(24) NOT NULL DEFAULT 'existing',
    ADD COLUMN `color` VARCHAR(16) NOT NULL DEFAULT '',
    ADD COLUMN `opacity` DOUBLE NOT NULL DEFAULT 0.12,
    ADD COLUMN `summary` VARCHAR(800) NOT NULL DEFAULT '',
    ADD COLUMN `verified_on` DATE NULL;

-- AlterTable
ALTER TABLE `properties` ADD COLUMN `deh` VARCHAR(120) NOT NULL DEFAULT '',
    ADD COLUMN `district` VARCHAR(120) NOT NULL DEFAULT '',
    ADD COLUMN `enable_subdivision` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `explorer_featured` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `explorer_order` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `map_camera` JSON NULL,
    ADD COLUMN `show_boundary` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `show_label` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `show_marker` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `show_on_explorer` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `show_on_listings` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `show_on_location_map` BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE `map_health_events` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `provider` VARCHAR(16) NOT NULL,
    `kind` VARCHAR(16) NOT NULL,
    `reason` VARCHAR(200) NOT NULL DEFAULT '',
    `count` INTEGER NOT NULL DEFAULT 1,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `map_health_events_provider_created_at_idx`(`provider`, `created_at`),
    INDEX `map_health_events_created_at_idx`(`created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `properties_status_show_on_explorer_explorer_order_idx` ON `properties`(`status`, `show_on_explorer`, `explorer_order`);

-- New land category (data, idempotent)
INSERT IGNORE INTO `property_categories` (`id`, `label`, `position`) VALUES ('residential', 'Residential Land', 3);

INSERT INTO `_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `rolled_back_at`, `started_at`, `applied_steps_count`) VALUES ('781229bf-0b94-5675-8ea3-a016e74ae8cc', '095fbd9e0ebfd7efb758832a952b66fe33c662f5fa7a6e01e0a47afaa252dd90', CURRENT_TIMESTAMP(3), '20261202185337_map_system', NULL, NULL, CURRENT_TIMESTAMP(3), 1) ON DUPLICATE KEY UPDATE `id` = `id`;

-- structure only — the newest upgrade file adds the current default content

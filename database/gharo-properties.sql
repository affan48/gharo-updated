-- =====================================================================
-- Gharo Properties — MySQL / MariaDB database (structure + content)
-- Generated 2026-12-03T17:06:08.034Z by scripts/build-sql.ts — do not edit by hand.
--
-- Import into an EMPTY database you created in cPanel (MySQL Databases),
-- using phpMyAdmin → select the database → Import. Requires MySQL 8.0+ or MariaDB 10.6+.
-- Contains no CREATE/DROP DATABASE, no USE, no user accounts and no passwords.
-- After importing, create the first administrator with:  npm run admin:create
-- Listings: genuine records only. Demonstration listings are NOT included (see database/optional/).
-- =====================================================================

SET NAMES utf8mb4;
SET time_zone = '+00:00';

-- ---------------------------------------------------------------------
-- Structure
-- ---------------------------------------------------------------------

-- migration 20261128142944_init
-- CreateTable
CREATE TABLE `users` (
    `id` CHAR(36) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `full_name` VARCHAR(120) NOT NULL DEFAULT '',
    `password_hash` VARCHAR(255) NOT NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `failed_logins` INTEGER NOT NULL DEFAULT 0,
    `locked_until` DATETIME(3) NULL,
    `last_login_at` DATETIME(3) NULL,
    `password_changed_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `users_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `roles` (
    `id` VARCHAR(40) NOT NULL,
    `label` VARCHAR(80) NOT NULL,
    `description` VARCHAR(400) NOT NULL DEFAULT '',

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `permissions` (
    `id` VARCHAR(40) NOT NULL,
    `label` VARCHAR(120) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `user_roles` (
    `user_id` CHAR(36) NOT NULL,
    `role_id` VARCHAR(40) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `user_roles_role_id_idx`(`role_id`),
    PRIMARY KEY (`user_id`, `role_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `role_permissions` (
    `role_id` VARCHAR(40) NOT NULL,
    `permission_id` VARCHAR(40) NOT NULL,

    INDEX `role_permissions_permission_id_idx`(`permission_id`),
    PRIMARY KEY (`role_id`, `permission_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sessions` (
    `id` CHAR(36) NOT NULL,
    `token_hash` CHAR(64) NOT NULL,
    `user_id` CHAR(36) NOT NULL,
    `csrf_secret` CHAR(64) NOT NULL,
    `ip_hash` VARCHAR(64) NOT NULL DEFAULT '',
    `user_agent` VARCHAR(255) NOT NULL DEFAULT '',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `last_seen_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `expires_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `sessions_token_hash_key`(`token_hash`),
    INDEX `sessions_user_id_idx`(`user_id`),
    INDEX `sessions_expires_at_idx`(`expires_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `password_reset_tokens` (
    `id` CHAR(36) NOT NULL,
    `token_hash` CHAR(64) NOT NULL,
    `user_id` CHAR(36) NOT NULL,
    `created_by` CHAR(36) NULL,
    `expires_at` DATETIME(3) NOT NULL,
    `used_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `password_reset_tokens_token_hash_key`(`token_hash`),
    INDEX `password_reset_tokens_user_id_idx`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `login_attempts` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `key` VARCHAR(191) NOT NULL,
    `success` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `login_attempts_key_created_at_idx`(`key`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `audit_logs` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `actor_id` CHAR(36) NULL,
    `actor_email` VARCHAR(191) NOT NULL DEFAULT '',
    `action` VARCHAR(80) NOT NULL,
    `entity_type` VARCHAR(60) NOT NULL,
    `entity_id` VARCHAR(191) NOT NULL DEFAULT '',
    `details` JSON NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `audit_logs_created_at_idx`(`created_at`),
    INDEX `audit_logs_entity_type_idx`(`entity_type`),
    INDEX `audit_logs_actor_id_idx`(`actor_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pages` (
    `id` CHAR(36) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `title` VARCHAR(160) NOT NULL,
    `is_system` BOOLEAN NOT NULL DEFAULT false,
    `status` ENUM('draft', 'published', 'archived') NOT NULL DEFAULT 'draft',
    `position` INTEGER NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `pages_slug_key`(`slug`),
    INDEX `pages_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `page_sections` (
    `id` CHAR(36) NOT NULL,
    `page_id` CHAR(36) NOT NULL,
    `key` VARCHAR(80) NOT NULL,
    `type` VARCHAR(40) NOT NULL,
    `position` INTEGER NOT NULL DEFAULT 0,
    `visible` BOOLEAN NOT NULL DEFAULT true,
    `content` JSON NOT NULL,
    `published_at` DATETIME(3) NULL,
    `draft_content` JSON NOT NULL,
    `draft_visible` BOOLEAN NOT NULL DEFAULT true,
    `draft_position` INTEGER NOT NULL DEFAULT 0,
    `dirty` BOOLEAN NOT NULL DEFAULT false,
    `draft_updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `page_sections_page_id_position_idx`(`page_id`, `position`),
    UNIQUE INDEX `page_sections_page_id_key_key`(`page_id`, `key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `section_revisions` (
    `id` CHAR(36) NOT NULL,
    `section_id` CHAR(36) NOT NULL,
    `content` JSON NOT NULL,
    `visible` BOOLEAN NOT NULL,
    `position` INTEGER NOT NULL,
    `note` VARCHAR(200) NOT NULL DEFAULT '',
    `created_by` CHAR(36) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `section_revisions_section_id_created_at_idx`(`section_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `site_settings` (
    `id` VARCHAR(40) NOT NULL DEFAULT 'global',
    `value` JSON NOT NULL,
    `updated_at` DATETIME(3) NOT NULL,
    `updated_by` CHAR(36) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `animation_settings` (
    `id` VARCHAR(40) NOT NULL DEFAULT 'global',
    `value` JSON NOT NULL,
    `updated_at` DATETIME(3) NOT NULL,
    `updated_by` CHAR(36) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `navigation_items` (
    `id` CHAR(36) NOT NULL,
    `menu` VARCHAR(40) NOT NULL DEFAULT 'header',
    `label` VARCHAR(80) NOT NULL,
    `href` VARCHAR(500) NOT NULL,
    `image` VARCHAR(1000) NOT NULL DEFAULT '',
    `visible` BOOLEAN NOT NULL DEFAULT true,
    `position` INTEGER NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `navigation_items_menu_position_idx`(`menu`, `position`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `footer_columns` (
    `id` CHAR(36) NOT NULL,
    `title` VARCHAR(80) NOT NULL,
    `position` INTEGER NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `footer_links` (
    `id` CHAR(36) NOT NULL,
    `column_id` CHAR(36) NOT NULL,
    `label` VARCHAR(80) NOT NULL,
    `href` VARCHAR(500) NOT NULL,
    `position` INTEGER NOT NULL DEFAULT 0,

    INDEX `footer_links_column_id_position_idx`(`column_id`, `position`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `services` (
    `id` CHAR(36) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `number` VARCHAR(8) NOT NULL DEFAULT '',
    `title` VARCHAR(160) NOT NULL,
    `short` VARCHAR(400) NOT NULL DEFAULT '',
    `description` TEXT NOT NULL DEFAULT '',
    `points` JSON NOT NULL,
    `image` VARCHAR(1000) NOT NULL DEFAULT '',
    `position` INTEGER NOT NULL DEFAULT 0,
    `status` ENUM('draft', 'published', 'archived') NOT NULL DEFAULT 'published',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `services_slug_key`(`slug`),
    INDEX `services_status_position_idx`(`status`, `position`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `seo_metadata` (
    `id` CHAR(36) NOT NULL,
    `entity_type` VARCHAR(20) NOT NULL,
    `entity_key` VARCHAR(191) NOT NULL,
    `title` VARCHAR(160) NOT NULL DEFAULT '',
    `description` VARCHAR(400) NOT NULL DEFAULT '',
    `canonical` VARCHAR(500) NOT NULL DEFAULT '',
    `og_title` VARCHAR(160) NOT NULL DEFAULT '',
    `og_description` VARCHAR(400) NOT NULL DEFAULT '',
    `og_image` VARCHAR(1000) NOT NULL DEFAULT '',
    `noindex` BOOLEAN NOT NULL DEFAULT false,
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `seo_metadata_entity_type_entity_key_key`(`entity_type`, `entity_key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `redirects` (
    `id` CHAR(36) NOT NULL,
    `from_path` VARCHAR(191) NOT NULL,
    `to_path` VARCHAR(500) NOT NULL,
    `status_code` INTEGER NOT NULL DEFAULT 308,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `redirects_from_path_key`(`from_path`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `property_categories` (
    `id` VARCHAR(40) NOT NULL,
    `label` VARCHAR(80) NOT NULL,
    `position` INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `properties` (
    `id` CHAR(36) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `property_code` VARCHAR(40) NULL,
    `title` VARCHAR(200) NOT NULL,
    `category_id` VARCHAR(40) NOT NULL,
    `location_id` VARCHAR(80) NULL,
    `locality` VARCHAR(200) NOT NULL DEFAULT '',
    `lat` DECIMAL(10, 7) NOT NULL,
    `lng` DECIMAL(10, 7) NOT NULL,
    `area_value` DECIMAL(14, 4) NOT NULL,
    `area_unit` VARCHAR(16) NOT NULL DEFAULT 'acres',
    `area_acres` DECIMAL(14, 4) NOT NULL,
    `price_type` VARCHAR(16) NOT NULL DEFAULT 'on-request',
    `price_pkr` DECIMAL(16, 2) NULL,
    `availability` VARCHAR(16) NOT NULL DEFAULT 'available',
    `documentation_status` VARCHAR(32) NOT NULL DEFAULT 'not-provided',
    `documentation_note` TEXT NOT NULL DEFAULT '',
    `summary` VARCHAR(800) NOT NULL DEFAULT '',
    `description` TEXT NOT NULL DEFAULT '',
    `highlights` JSON NOT NULL,
    `amenities` JSON NOT NULL,
    `road_access` VARCHAR(300) NOT NULL DEFAULT '',
    `featured_image` VARCHAR(1000) NOT NULL DEFAULT '',
    `video_url` VARCHAR(1000) NOT NULL DEFAULT '',
    `boundary` JSON NULL,
    `boundary_provenance` VARCHAR(32) NOT NULL DEFAULT 'illustrative',
    `nearby_location_ids` JSON NOT NULL,
    `featured` BOOLEAN NOT NULL DEFAULT false,
    `is_demo` BOOLEAN NOT NULL DEFAULT false,
    `status` ENUM('draft', 'published', 'archived') NOT NULL DEFAULT 'draft',
    `listed_on` DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `properties_slug_key`(`slug`),
    UNIQUE INDEX `properties_property_code_key`(`property_code`),
    INDEX `properties_status_featured_idx`(`status`, `featured`),
    INDEX `properties_category_id_idx`(`category_id`),
    INDEX `properties_location_id_idx`(`location_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `property_images` (
    `id` CHAR(36) NOT NULL,
    `property_id` CHAR(36) NOT NULL,
    `url` VARCHAR(1000) NOT NULL,
    `alt` VARCHAR(300) NOT NULL DEFAULT '',
    `position` INTEGER NOT NULL DEFAULT 0,

    INDEX `property_images_property_id_position_idx`(`property_id`, `position`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `property_documents` (
    `id` CHAR(36) NOT NULL,
    `property_id` CHAR(36) NULL,
    `land_project_id` CHAR(36) NULL,
    `kind` VARCHAR(32) NOT NULL DEFAULT 'survey',
    `name` VARCHAR(200) NOT NULL,
    `storage_path` VARCHAR(500) NOT NULL,
    `mime` VARCHAR(100) NOT NULL,
    `size_bytes` INTEGER NOT NULL DEFAULT 0,
    `uploaded_by` CHAR(36) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `property_documents_property_id_idx`(`property_id`),
    INDEX `property_documents_land_project_id_idx`(`land_project_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `rentals` (
    `id` CHAR(36) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `title` VARCHAR(200) NOT NULL,
    `category` VARCHAR(32) NOT NULL,
    `location_id` VARCHAR(80) NULL,
    `locality` VARCHAR(200) NOT NULL DEFAULT '',
    `lat` DECIMAL(10, 7) NULL,
    `lng` DECIMAL(10, 7) NULL,
    `area_label` VARCHAR(80) NOT NULL DEFAULT '',
    `area_sqft` DECIMAL(14, 2) NOT NULL DEFAULT 0,
    `rent_type` VARCHAR(16) NOT NULL DEFAULT 'amount',
    `rent_pkr` DECIMAL(16, 2) NULL,
    `rent_term` VARCHAR(16) NOT NULL DEFAULT 'monthly',
    `lease_terms` TEXT NOT NULL DEFAULT '',
    `deposit` VARCHAR(300) NOT NULL DEFAULT '',
    `available_from` DATE NULL,
    `image` VARCHAR(1000) NOT NULL DEFAULT '',
    `description` TEXT NOT NULL DEFAULT '',
    `facilities` JSON NOT NULL,
    `property_status` VARCHAR(16) NOT NULL DEFAULT 'available',
    `is_demo` BOOLEAN NOT NULL DEFAULT false,
    `status` ENUM('draft', 'published', 'archived') NOT NULL DEFAULT 'draft',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `rentals_slug_key`(`slug`),
    INDEX `rentals_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `rental_images` (
    `id` CHAR(36) NOT NULL,
    `rental_id` CHAR(36) NOT NULL,
    `url` VARCHAR(1000) NOT NULL,
    `alt` VARCHAR(300) NOT NULL DEFAULT '',
    `position` INTEGER NOT NULL DEFAULT 0,

    INDEX `rental_images_rental_id_position_idx`(`rental_id`, `position`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `map_locations` (
    `id` VARCHAR(80) NOT NULL,
    `name` VARCHAR(160) NOT NULL,
    `short` VARCHAR(60) NOT NULL DEFAULT '',
    `kind` VARCHAR(20) NOT NULL,
    `lat` DECIMAL(10, 7) NOT NULL,
    `lng` DECIMAL(10, 7) NOT NULL,
    `summary` TEXT NOT NULL DEFAULT '',
    `facts` JSON NOT NULL,
    `infrastructure` JSON NOT NULL,
    `infra_status` VARCHAR(24) NOT NULL DEFAULT 'existing',
    `precision` VARCHAR(16) NOT NULL DEFAULT 'exact',
    `area_value` DECIMAL(14, 4) NULL,
    `area_unit` VARCHAR(16) NULL,
    `area_scope` VARCHAR(20) NULL,
    `area_source_name` VARCHAR(200) NULL,
    `area_source_url` VARCHAR(500) NULL,
    `road_distance_km` DECIMAL(8, 2) NULL,
    `road_distance_note` VARCHAR(300) NOT NULL DEFAULT '',
    `source_name` VARCHAR(200) NOT NULL DEFAULT '',
    `source_url` VARCHAR(500) NOT NULL DEFAULT '',
    `sources` JSON NOT NULL,
    `verified_on` DATE NULL,
    `image_url` VARCHAR(1000) NOT NULL DEFAULT '',
    `boundary` JSON NULL,
    `marker_color` VARCHAR(16) NOT NULL DEFAULT '',
    `marker_size` VARCHAR(4) NOT NULL DEFAULT 'md',
    `visible` BOOLEAN NOT NULL DEFAULT true,
    `priority` INTEGER NOT NULL DEFAULT 5,
    `featured` BOOLEAN NOT NULL DEFAULT false,
    `is_primary` BOOLEAN NOT NULL DEFAULT false,
    `status` ENUM('draft', 'published', 'archived') NOT NULL DEFAULT 'published',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `map_locations_status_visible_priority_idx`(`status`, `visible`, `priority`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `map_routes` (
    `id` VARCHAR(80) NOT NULL,
    `ref` VARCHAR(20) NOT NULL DEFAULT '',
    `name` VARCHAR(160) NOT NULL,
    `infra_status` VARCHAR(24) NOT NULL DEFAULT 'existing',
    `source_url` VARCHAR(500) NOT NULL DEFAULT '',
    `verified_on` DATE NULL,
    `lines` JSON NOT NULL,
    `visible` BOOLEAN NOT NULL DEFAULT true,
    `status` ENUM('draft', 'published', 'archived') NOT NULL DEFAULT 'published',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `map_zones` (
    `id` VARCHAR(80) NOT NULL,
    `name` VARCHAR(160) NOT NULL,
    `kind` VARCHAR(20) NOT NULL,
    `infra_status` VARCHAR(24) NOT NULL DEFAULT 'existing',
    `source_url` VARCHAR(500) NOT NULL DEFAULT '',
    `rings` JSON NOT NULL,
    `centroid` JSON NULL,
    `visible` BOOLEAN NOT NULL DEFAULT true,
    `status` ENUM('draft', 'published', 'archived') NOT NULL DEFAULT 'published',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `connectivity_chapters` (
    `id` CHAR(36) NOT NULL,
    `n` VARCHAR(4) NOT NULL DEFAULT '01',
    `title` VARCHAR(120) NOT NULL,
    `text` VARCHAR(600) NOT NULL DEFAULT '',
    `facts` JSON NOT NULL,
    `target_lng` DECIMAL(10, 6) NOT NULL,
    `target_lat` DECIMAL(10, 6) NOT NULL,
    `distance` DOUBLE NOT NULL DEFAULT 40,
    `polar` DOUBLE NOT NULL DEFAULT 40,
    `azimuth` DOUBLE NOT NULL DEFAULT 0,
    `mobile_distance` DOUBLE NOT NULL DEFAULT 0,
    `route` DOUBLE NOT NULL DEFAULT 0,
    `labels` JSON NOT NULL,
    `zones` JSON NOT NULL,
    `focus_location_id` VARCHAR(80) NULL,
    `duration` DOUBLE NOT NULL DEFAULT 1,
    `position` INTEGER NOT NULL DEFAULT 0,
    `visible` BOOLEAN NOT NULL DEFAULT true,
    `status` ENUM('draft', 'published', 'archived') NOT NULL DEFAULT 'published',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `connectivity_chapters_status_position_idx`(`status`, `position`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `land_projects` (
    `id` CHAR(36) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `name` VARCHAR(200) NOT NULL,
    `property_id` CHAR(36) NULL,
    `provenance` VARCHAR(32) NOT NULL DEFAULT 'illustrative',
    `boundary` JSON NOT NULL,
    `center_lng` DECIMAL(10, 7) NOT NULL,
    `center_lat` DECIMAL(10, 7) NOT NULL,
    `camera` JSON NOT NULL,
    `images` JSON NOT NULL,
    `is_demo` BOOLEAN NOT NULL DEFAULT false,
    `status` ENUM('draft', 'published', 'archived') NOT NULL DEFAULT 'draft',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `land_projects_slug_key`(`slug`),
    INDEX `land_projects_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `land_parcels` (
    `id` CHAR(36) NOT NULL,
    `project_id` CHAR(36) NOT NULL,
    `plot_number` VARCHAR(20) NOT NULL,
    `ring` JSON NOT NULL,
    `area_sqm` DECIMAL(14, 2) NOT NULL DEFAULT 0,
    `dimensions` VARCHAR(80) NOT NULL DEFAULT '',
    `category` VARCHAR(32) NOT NULL DEFAULT 'investment',
    `price_type` VARCHAR(16) NOT NULL DEFAULT 'on-request',
    `price_pkr` DECIMAL(16, 2) NULL,
    `availability` VARCHAR(16) NOT NULL DEFAULT 'available',
    `road_frontage` VARCHAR(120) NOT NULL DEFAULT '',
    `documentation_status` VARCHAR(32) NOT NULL DEFAULT 'not-provided',
    `position` INTEGER NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `land_parcels_project_id_position_idx`(`project_id`, `position`),
    UNIQUE INDEX `land_parcels_project_id_plot_number_key`(`project_id`, `plot_number`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `media_assets` (
    `id` CHAR(36) NOT NULL,
    `storage_path` VARCHAR(191) NOT NULL,
    `url` VARCHAR(500) NOT NULL,
    `kind` VARCHAR(16) NOT NULL,
    `folder` VARCHAR(32) NOT NULL DEFAULT 'images',
    `mime` VARCHAR(100) NOT NULL,
    `size_bytes` BIGINT NOT NULL DEFAULT 0,
    `width` INTEGER NULL,
    `height` INTEGER NULL,
    `variants` JSON NOT NULL,
    `title` VARCHAR(200) NOT NULL DEFAULT '',
    `alt` VARCHAR(300) NOT NULL DEFAULT '',
    `category` VARCHAR(40) NOT NULL DEFAULT 'general',
    `version` INTEGER NOT NULL DEFAULT 1,
    `created_by` CHAR(36) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `media_assets_storage_path_key`(`storage_path`),
    INDEX `media_assets_category_idx`(`category`),
    INDEX `media_assets_kind_idx`(`kind`),
    INDEX `media_assets_created_at_idx`(`created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `media_references` (
    `id` CHAR(36) NOT NULL,
    `media_id` CHAR(36) NOT NULL,
    `entity_type` VARCHAR(40) NOT NULL,
    `entity_id` VARCHAR(191) NOT NULL,
    `field` VARCHAR(80) NOT NULL DEFAULT '',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `media_references_entity_type_entity_id_idx`(`entity_type`, `entity_id`),
    UNIQUE INDEX `media_references_media_id_entity_type_entity_id_field_key`(`media_id`, `entity_type`, `entity_id`, `field`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `enquiries` (
    `id` CHAR(36) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `email` VARCHAR(200) NOT NULL,
    `phone` VARCHAR(30) NOT NULL,
    `type` VARCHAR(40) NOT NULL,
    `property_ref` VARCHAR(200) NOT NULL DEFAULT '',
    `message` TEXT NOT NULL,
    `status` VARCHAR(32) NOT NULL DEFAULT 'new',
    `is_read` BOOLEAN NOT NULL DEFAULT false,
    `assigned_to` CHAR(36) NULL,
    `notification_status` VARCHAR(20) NOT NULL DEFAULT 'pending',
    `notification_error` VARCHAR(300) NOT NULL DEFAULT '',
    `source_path` VARCHAR(300) NOT NULL DEFAULT '',
    `ip_hash` VARCHAR(64) NOT NULL DEFAULT '',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `enquiries_status_created_at_idx`(`status`, `created_at`),
    INDEX `enquiries_type_idx`(`type`),
    INDEX `enquiries_is_read_idx`(`is_read`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `enquiry_notes` (
    `id` CHAR(36) NOT NULL,
    `enquiry_id` CHAR(36) NOT NULL,
    `author_id` CHAR(36) NULL,
    `body` TEXT NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `enquiry_notes_enquiry_id_idx`(`enquiry_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `enquiry_assignments` (
    `id` CHAR(36) NOT NULL,
    `enquiry_id` CHAR(36) NOT NULL,
    `user_id` CHAR(36) NULL,
    `assigned_by` CHAR(36) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `enquiry_assignments_enquiry_id_idx`(`enquiry_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `user_roles` ADD CONSTRAINT `user_roles_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_roles` ADD CONSTRAINT `user_roles_role_id_fkey` FOREIGN KEY (`role_id`) REFERENCES `roles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `role_permissions` ADD CONSTRAINT `role_permissions_role_id_fkey` FOREIGN KEY (`role_id`) REFERENCES `roles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `role_permissions` ADD CONSTRAINT `role_permissions_permission_id_fkey` FOREIGN KEY (`permission_id`) REFERENCES `permissions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sessions` ADD CONSTRAINT `sessions_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `password_reset_tokens` ADD CONSTRAINT `password_reset_tokens_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `audit_logs` ADD CONSTRAINT `audit_logs_actor_id_fkey` FOREIGN KEY (`actor_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `page_sections` ADD CONSTRAINT `page_sections_page_id_fkey` FOREIGN KEY (`page_id`) REFERENCES `pages`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `section_revisions` ADD CONSTRAINT `section_revisions_section_id_fkey` FOREIGN KEY (`section_id`) REFERENCES `page_sections`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `section_revisions` ADD CONSTRAINT `section_revisions_created_by_fkey` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `footer_links` ADD CONSTRAINT `footer_links_column_id_fkey` FOREIGN KEY (`column_id`) REFERENCES `footer_columns`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `properties` ADD CONSTRAINT `properties_category_id_fkey` FOREIGN KEY (`category_id`) REFERENCES `property_categories`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `properties` ADD CONSTRAINT `properties_location_id_fkey` FOREIGN KEY (`location_id`) REFERENCES `map_locations`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `property_images` ADD CONSTRAINT `property_images_property_id_fkey` FOREIGN KEY (`property_id`) REFERENCES `properties`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `property_documents` ADD CONSTRAINT `property_documents_property_id_fkey` FOREIGN KEY (`property_id`) REFERENCES `properties`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `property_documents` ADD CONSTRAINT `property_documents_land_project_id_fkey` FOREIGN KEY (`land_project_id`) REFERENCES `land_projects`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `rentals` ADD CONSTRAINT `rentals_location_id_fkey` FOREIGN KEY (`location_id`) REFERENCES `map_locations`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `rental_images` ADD CONSTRAINT `rental_images_rental_id_fkey` FOREIGN KEY (`rental_id`) REFERENCES `rentals`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `land_projects` ADD CONSTRAINT `land_projects_property_id_fkey` FOREIGN KEY (`property_id`) REFERENCES `properties`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `land_parcels` ADD CONSTRAINT `land_parcels_project_id_fkey` FOREIGN KEY (`project_id`) REFERENCES `land_projects`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `media_assets` ADD CONSTRAINT `media_assets_created_by_fkey` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `media_references` ADD CONSTRAINT `media_references_media_id_fkey` FOREIGN KEY (`media_id`) REFERENCES `media_assets`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `enquiries` ADD CONSTRAINT `enquiries_assigned_to_fkey` FOREIGN KEY (`assigned_to`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `enquiry_notes` ADD CONSTRAINT `enquiry_notes_enquiry_id_fkey` FOREIGN KEY (`enquiry_id`) REFERENCES `enquiries`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `enquiry_notes` ADD CONSTRAINT `enquiry_notes_author_id_fkey` FOREIGN KEY (`author_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `enquiry_assignments` ADD CONSTRAINT `enquiry_assignments_enquiry_id_fkey` FOREIGN KEY (`enquiry_id`) REFERENCES `enquiries`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `enquiry_assignments` ADD CONSTRAINT `enquiry_assignments_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `enquiry_assignments` ADD CONSTRAINT `enquiry_assignments_assigned_by_fkey` FOREIGN KEY (`assigned_by`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- migration 20261130191132_policy_pages
-- AlterTable
ALTER TABLE `pages` ADD COLUMN `footer_label` VARCHAR(80) NOT NULL DEFAULT '',
    ADD COLUMN `footer_position` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `kind` VARCHAR(20) NOT NULL DEFAULT 'standard',
    ADD COLUMN `show_in_footer` BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX `pages_kind_footer_position_idx` ON `pages`(`kind`, `footer_position`);

-- migration 20261201181545_property_address
-- AlterTable
ALTER TABLE `properties` ADD COLUMN `address` VARCHAR(300) NOT NULL DEFAULT '';

-- migration 20261202185337_map_system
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

-- Prisma migration history (lets `prisma migrate deploy` apply only future migrations)
CREATE TABLE IF NOT EXISTS `_prisma_migrations` (
  `id` VARCHAR(36) NOT NULL,
  `checksum` VARCHAR(64) NOT NULL,
  `finished_at` DATETIME(3) NULL,
  `migration_name` VARCHAR(255) NOT NULL,
  `logs` TEXT NULL,
  `rolled_back_at` DATETIME(3) NULL,
  `started_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `applied_steps_count` INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT INTO `_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `rolled_back_at`, `started_at`, `applied_steps_count`) VALUES ('97a6b8af-3756-5321-be56-34b99696fc4d', '2dc33c3fd571b4144f307474a06b1d9c84c6dddabce74e43a86267e36f6a3940', CURRENT_TIMESTAMP(3), '20261128142944_init', NULL, NULL, CURRENT_TIMESTAMP(3), 1) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `rolled_back_at`, `started_at`, `applied_steps_count`) VALUES ('bc773100-4982-5346-a411-8177d977c49a', 'd618a52f2f11871bc9db7f12dc356a8284bcab8dbd40fb90b10fdd39a7fc6b4c', CURRENT_TIMESTAMP(3), '20261130191132_policy_pages', NULL, NULL, CURRENT_TIMESTAMP(3), 1) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `rolled_back_at`, `started_at`, `applied_steps_count`) VALUES ('4a5f9a5d-f647-58ca-a7e0-736ba11afe0f', '44207bd246adbc0525910b91ecf3ca1c7c6b90ee97b49bb319e91fa671d7c929', CURRENT_TIMESTAMP(3), '20261201181545_property_address', NULL, NULL, CURRENT_TIMESTAMP(3), 1) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `rolled_back_at`, `started_at`, `applied_steps_count`) VALUES ('781229bf-0b94-5675-8ea3-a016e74ae8cc', '095fbd9e0ebfd7efb758832a952b66fe33c662f5fa7a6e01e0a47afaa252dd90', CURRENT_TIMESTAMP(3), '20261202185337_map_system', NULL, NULL, CURRENT_TIMESTAMP(3), 1) ON DUPLICATE KEY UPDATE `id` = `id`;

-- ---------------------------------------------------------------------
-- Default roles, permissions and website content
-- ---------------------------------------------------------------------

SET FOREIGN_KEY_CHECKS = 0;
SET UNIQUE_CHECKS = 0;

INSERT INTO `roles` (`id`, `label`, `description`) VALUES ('super_admin', 'Super Admin', 'Full access to all settings, content, users and permissions.') ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `roles` (`id`, `label`, `description`) VALUES ('content_manager', 'Content Manager', 'Pages, sections, media, services, navigation, header & footer, SEO, map content, animation settings.') ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `roles` (`id`, `label`, `description`) VALUES ('property_manager', 'Property Manager', 'Properties, rentals, land cutting, plot boundaries, prices, availability and map locations.') ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `roles` (`id`, `label`, `description`) VALUES ('enquiry_manager', 'Enquiry Manager', 'Enquiries, site visit requests, assignments and internal notes.') ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `permissions` (`id`, `label`) VALUES ('dashboard', 'View dashboard') ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `permissions` (`id`, `label`) VALUES ('pages', 'Manage website pages') ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `permissions` (`id`, `label`) VALUES ('sections', 'Edit, preview and publish sections') ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `permissions` (`id`, `label`) VALUES ('properties', 'Manage properties') ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `permissions` (`id`, `label`) VALUES ('rentals', 'Manage rentals') ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `permissions` (`id`, `label`) VALUES ('land', 'Manage land projects and plots') ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `permissions` (`id`, `label`) VALUES ('map', 'Manage map locations, layers and chapters') ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `permissions` (`id`, `label`) VALUES ('animation', 'Manage animation settings') ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `permissions` (`id`, `label`) VALUES ('media', 'Manage media library') ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `permissions` (`id`, `label`) VALUES ('enquiries', 'Manage enquiries') ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `permissions` (`id`, `label`) VALUES ('services', 'Manage services') ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `permissions` (`id`, `label`) VALUES ('navigation', 'Manage navigation') ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `permissions` (`id`, `label`) VALUES ('header_footer', 'Manage header and footer') ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `permissions` (`id`, `label`) VALUES ('seo', 'Manage SEO and redirects') ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `permissions` (`id`, `label`) VALUES ('settings', 'Manage global settings') ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `permissions` (`id`, `label`) VALUES ('users', 'Manage users and roles') ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `permissions` (`id`, `label`) VALUES ('activity', 'View activity logs') ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES ('super_admin', 'dashboard') ON DUPLICATE KEY UPDATE `role_id` = `role_id`;
INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES ('super_admin', 'pages') ON DUPLICATE KEY UPDATE `role_id` = `role_id`;
INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES ('super_admin', 'sections') ON DUPLICATE KEY UPDATE `role_id` = `role_id`;
INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES ('super_admin', 'properties') ON DUPLICATE KEY UPDATE `role_id` = `role_id`;
INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES ('super_admin', 'rentals') ON DUPLICATE KEY UPDATE `role_id` = `role_id`;
INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES ('super_admin', 'land') ON DUPLICATE KEY UPDATE `role_id` = `role_id`;
INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES ('super_admin', 'map') ON DUPLICATE KEY UPDATE `role_id` = `role_id`;
INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES ('super_admin', 'animation') ON DUPLICATE KEY UPDATE `role_id` = `role_id`;
INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES ('super_admin', 'media') ON DUPLICATE KEY UPDATE `role_id` = `role_id`;
INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES ('super_admin', 'enquiries') ON DUPLICATE KEY UPDATE `role_id` = `role_id`;
INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES ('super_admin', 'services') ON DUPLICATE KEY UPDATE `role_id` = `role_id`;
INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES ('super_admin', 'navigation') ON DUPLICATE KEY UPDATE `role_id` = `role_id`;
INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES ('super_admin', 'header_footer') ON DUPLICATE KEY UPDATE `role_id` = `role_id`;
INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES ('super_admin', 'seo') ON DUPLICATE KEY UPDATE `role_id` = `role_id`;
INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES ('super_admin', 'settings') ON DUPLICATE KEY UPDATE `role_id` = `role_id`;
INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES ('super_admin', 'users') ON DUPLICATE KEY UPDATE `role_id` = `role_id`;
INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES ('super_admin', 'activity') ON DUPLICATE KEY UPDATE `role_id` = `role_id`;
INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES ('content_manager', 'dashboard') ON DUPLICATE KEY UPDATE `role_id` = `role_id`;
INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES ('content_manager', 'pages') ON DUPLICATE KEY UPDATE `role_id` = `role_id`;
INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES ('content_manager', 'sections') ON DUPLICATE KEY UPDATE `role_id` = `role_id`;
INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES ('content_manager', 'media') ON DUPLICATE KEY UPDATE `role_id` = `role_id`;
INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES ('content_manager', 'services') ON DUPLICATE KEY UPDATE `role_id` = `role_id`;
INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES ('content_manager', 'navigation') ON DUPLICATE KEY UPDATE `role_id` = `role_id`;
INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES ('content_manager', 'header_footer') ON DUPLICATE KEY UPDATE `role_id` = `role_id`;
INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES ('content_manager', 'seo') ON DUPLICATE KEY UPDATE `role_id` = `role_id`;
INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES ('content_manager', 'map') ON DUPLICATE KEY UPDATE `role_id` = `role_id`;
INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES ('content_manager', 'animation') ON DUPLICATE KEY UPDATE `role_id` = `role_id`;
INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES ('property_manager', 'dashboard') ON DUPLICATE KEY UPDATE `role_id` = `role_id`;
INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES ('property_manager', 'properties') ON DUPLICATE KEY UPDATE `role_id` = `role_id`;
INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES ('property_manager', 'rentals') ON DUPLICATE KEY UPDATE `role_id` = `role_id`;
INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES ('property_manager', 'land') ON DUPLICATE KEY UPDATE `role_id` = `role_id`;
INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES ('property_manager', 'map') ON DUPLICATE KEY UPDATE `role_id` = `role_id`;
INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES ('property_manager', 'media') ON DUPLICATE KEY UPDATE `role_id` = `role_id`;
INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES ('property_manager', 'seo') ON DUPLICATE KEY UPDATE `role_id` = `role_id`;
INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES ('enquiry_manager', 'dashboard') ON DUPLICATE KEY UPDATE `role_id` = `role_id`;
INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES ('enquiry_manager', 'enquiries') ON DUPLICATE KEY UPDATE `role_id` = `role_id`;
INSERT INTO `site_settings` (`id`, `value`, `updated_at`) VALUES ('global', '{"brand":{"name":"Gharo Properties","tagline":"Beyond Land. Towards Opportunity.","description":"Research-driven land investment and real estate advisory across the Gharo, Dhabeji and Thatta corridors of southern Sindh.","logoUrl":"","logoAltUrl":"","mobileLogoUrl":"","faviconUrl":""},"contact":{"isPlaceholder":true,"phone":"+92 300 0000000","whatsapp":"923000000000","email":"info@example.com","address":"Office address to be confirmed — Gharo, District Thatta, Sindh","hours":"Mon – Sat · 10:00 – 18:00 PKT","officeLng":67.5853,"officeLat":24.7418},"social":[],"header":{"ctaLabel":"Enquire","ctaHref":"/contact","showCurrentPage":true},"footer":{"description":"Research-driven land investment and real estate advisory across the Gharo, Dhabeji and Thatta corridors of southern Sindh.","copyright":"© {year} Gharo Properties. All rights reserved."},"appearance":{"ink":"#071321","ink2":"#0B1B2D","surface":"#10243A","deep":"#19354C","bone":"#EAE8E1","mist":"#94A3B8","gold":"#B9A17C","headingFont":"manrope","bodyFont":"dm-sans","sectionSpacing":"default","buttonStyle":"pill","overlayStrength":1},"map":{"primaryLocationId":"gharo"},"maps":{"provider":"google","mode":"hybrid","lat":24.742,"lng":67.5931,"zoom":13,"range":6600,"tilt":0,"heading":0,"flyMs":3500,"controls":true,"markers":true,"surfaces":{"land":{"provider":"inherit","mode":"3d","height":0},"listings":{"provider":"inherit","mode":"hybrid","height":0},"property":{"provider":"inherit","mode":"hybrid","height":0},"rentals":{"provider":"inherit","mode":"hybrid","height":0},"mapPage":{"provider":"inherit","mode":"hybrid","height":0},"contact":{"provider":"inherit","mode":"satellite","height":0}},"recoveryEpoch":0},"regionalMap":{"visible":true,"legend":true,"markers":true,"routes":true,"zones":true,"cpecLayer":true,"speed":1,"defaultChapter":0},"landExplorer":{"visible":true,"mode":"3d","lat":24.75,"lng":67.56,"zoom":11,"range":22000,"tilt":55,"heading":0,"featuredId":"","autoFit":true,"flyMs":2600,"markerStyle":"pin","cluster":true,"boundaryColor":"#B9A17C","boundaryOpacity":0.18,"showBoundaries":true,"showFilters":true,"showList":true,"showPrice":true,"showDocuments":true}}', CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `animation_settings` (`id`, `value`, `updated_at`) VALUES ('global', '{"cursor":true,"preloader":true,"preloaderStyle":"contour","intensity":1,"smoothScroll":true,"lerp":0.12,"wheelMultiplier":1.15,"touchMultiplier":1.2,"scrub":0.6,"desktopPinnedScale":0.85,"mobileSmoothScroll":false,"mobilePinnedScale":0.55,"mobileReduced3D":true,"reducedMotion":"respect"}', CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `navigation_items` (`id`, `menu`, `label`, `href`, `image`, `visible`, `position`, `created_at`, `updated_at`) VALUES ('0c647684-7e43-586d-b569-9b69f1428544', 'header', 'Home', '/', '/images/aerial/gharo.webp', 1, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `navigation_items` (`id`, `menu`, `label`, `href`, `image`, `visible`, `position`, `created_at`, `updated_at`) VALUES ('0d7cf731-282e-5c13-8952-b46bc0b09599', 'header', 'About', '/about', '/images/aerial/thatta.webp', 1, 1, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `navigation_items` (`id`, `menu`, `label`, `href`, `image`, `visible`, `position`, `created_at`, `updated_at`) VALUES ('e3d14d8b-4d58-5ee2-9962-dfaef53d5878', 'header', 'Properties', '/properties', '/images/aerial/dhabeji.webp', 1, 2, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `navigation_items` (`id`, `menu`, `label`, `href`, `image`, `visible`, `position`, `created_at`, `updated_at`) VALUES ('d7935096-f8da-5dd0-9c2b-f9966cd12990', 'header', 'Map', '/map', '/images/aerial/region.webp', 1, 3, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `navigation_items` (`id`, `menu`, `label`, `href`, `image`, `visible`, `position`, `created_at`, `updated_at`) VALUES ('ad2a0a44-60af-5f09-af50-a6e50bad77ca', 'header', 'Rent', '/rent', '/images/aerial/port-qasim.webp', 1, 4, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `navigation_items` (`id`, `menu`, `label`, `href`, `image`, `visible`, `position`, `created_at`, `updated_at`) VALUES ('c93b39b1-0879-5003-a268-bf282741ed17', 'header', 'Services', '/services', '/images/aerial/fields.webp', 1, 5, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `navigation_items` (`id`, `menu`, `label`, `href`, `image`, `visible`, `position`, `created_at`, `updated_at`) VALUES ('38ed1953-de87-5071-8f5f-2796a521fab1', 'header', 'Contact', '/contact', '/images/aerial/coast.webp', 1, 6, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `pages` (`id`, `slug`, `title`, `is_system`, `status`, `position`, `created_at`, `updated_at`) VALUES ('1b314ada-d1ff-56a6-ae9c-4eed60ef2862', '', 'Home', 1, 'published', 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `pages` (`id`, `slug`, `title`, `is_system`, `status`, `position`, `created_at`, `updated_at`) VALUES ('40b07e98-f5df-54b4-a69c-4feff1f6f019', 'about', 'About', 1, 'published', 1, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `pages` (`id`, `slug`, `title`, `is_system`, `status`, `position`, `created_at`, `updated_at`) VALUES ('feac8367-ad44-56cf-8fd9-77b00d3196a2', 'properties', 'Properties', 1, 'published', 2, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `pages` (`id`, `slug`, `title`, `is_system`, `status`, `position`, `created_at`, `updated_at`) VALUES ('f9ceebce-dad4-5cd0-b9f6-7c378a287bd6', 'map', 'Map', 1, 'published', 3, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `pages` (`id`, `slug`, `title`, `is_system`, `status`, `position`, `created_at`, `updated_at`) VALUES ('71bcccd3-fed6-5049-ac37-abe84d9796ea', 'rent', 'Rent', 1, 'published', 4, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `pages` (`id`, `slug`, `title`, `is_system`, `status`, `position`, `created_at`, `updated_at`) VALUES ('0b3517ab-c072-5d9a-b999-64210b6676b6', 'services', 'Services', 1, 'published', 5, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `pages` (`id`, `slug`, `title`, `is_system`, `status`, `position`, `created_at`, `updated_at`) VALUES ('0b6e127f-d44d-586d-a7b7-508c754dddb1', 'contact', 'Contact', 1, 'published', 6, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `page_sections` (`id`, `page_id`, `key`, `type`, `position`, `visible`, `content`, `published_at`, `draft_content`, `draft_visible`, `draft_position`, `dirty`, `draft_updated_at`, `created_at`, `updated_at`) VALUES ('abf3cf3d-90c4-56cf-8c0d-7bd6be9be485', '1b314ada-d1ff-56a6-ae9c-4eed60ef2862', 'hero', 'hero', 0, 1, '{"eyebrow":"Gharo, Sindh","title":"","headline":"Beyond Land.\\nTowards\\nOpportunity.","mutedFrom":1,"subheadline":"Discover the potential of emerging investment corridors.","description":"","supporting":"","ctaLabel":"Explore Opportunities","ctaHref":"/properties","cta2Label":"","cta2Href":"","image":"","imageAlt":"Satellite view of Gharo, Gharo Creek and the N-5","image2":"","image2Alt":"","backgroundImage":"/images/aerial/gharo.webp","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.45,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', CURRENT_TIMESTAMP(3), '{"eyebrow":"Gharo, Sindh","title":"","headline":"Beyond Land.\\nTowards\\nOpportunity.","mutedFrom":1,"subheadline":"Discover the potential of emerging investment corridors.","description":"","supporting":"","ctaLabel":"Explore Opportunities","ctaHref":"/properties","cta2Label":"","cta2Href":"","image":"","imageAlt":"Satellite view of Gharo, Gharo Creek and the N-5","image2":"","image2Alt":"","backgroundImage":"/images/aerial/gharo.webp","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.45,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', 1, 0, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `page_sections` (`id`, `page_id`, `key`, `type`, `position`, `visible`, `content`, `published_at`, `draft_content`, `draft_visible`, `draft_position`, `dirty`, `draft_updated_at`, `created_at`, `updated_at`) VALUES ('186e81a9-edf2-5fde-b7f2-ec0910ff1924', '1b314ada-d1ff-56a6-ae9c-4eed60ef2862', 'intro', 'intro', 1, 1, '{"eyebrow":"A Different Perspective","title":"","headline":"Land Is Only\\nThe Beginning.","mutedFrom":1,"subheadline":"We connect people with strategically positioned land and informed investment opportunities.","description":"","supporting":"","ctaLabel":"","ctaHref":"","cta2Label":"","cta2Href":"","image":"/images/aerial/corridor.webp","imageAlt":"Satellite view of the N-5 corridor near Gharo","image2":"/images/aerial/gharo.webp","image2Alt":"Satellite view of Gharo town and Gharo Creek","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', CURRENT_TIMESTAMP(3), '{"eyebrow":"A Different Perspective","title":"","headline":"Land Is Only\\nThe Beginning.","mutedFrom":1,"subheadline":"We connect people with strategically positioned land and informed investment opportunities.","description":"","supporting":"","ctaLabel":"","ctaHref":"","cta2Label":"","cta2Href":"","image":"/images/aerial/corridor.webp","imageAlt":"Satellite view of the N-5 corridor near Gharo","image2":"/images/aerial/gharo.webp","image2Alt":"Satellite view of Gharo town and Gharo Creek","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', 1, 1, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `page_sections` (`id`, `page_id`, `key`, `type`, `position`, `visible`, `content`, `published_at`, `draft_content`, `draft_visible`, `draft_position`, `dirty`, `draft_updated_at`, `created_at`, `updated_at`) VALUES ('4216b9a7-165e-5d96-9f67-0cfc26035a9b', '1b314ada-d1ff-56a6-ae9c-4eed60ef2862', 'connectivity', 'connectivity', 2, 1, '{"eyebrow":"The Corridor","title":"","headline":"Connected By Geography.\\nDefined By Opportunity.","mutedFrom":1,"subheadline":"","description":"","supporting":"","ctaLabel":"Explore Gharo Properties","ctaHref":"/properties","cta2Label":"Explore The Corridor","cta2Href":"/map","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', CURRENT_TIMESTAMP(3), '{"eyebrow":"The Corridor","title":"","headline":"Connected By Geography.\\nDefined By Opportunity.","mutedFrom":1,"subheadline":"","description":"","supporting":"","ctaLabel":"Explore Gharo Properties","ctaHref":"/properties","cta2Label":"Explore The Corridor","cta2Href":"/map","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', 1, 2, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `page_sections` (`id`, `page_id`, `key`, `type`, `position`, `visible`, `content`, `published_at`, `draft_content`, `draft_visible`, `draft_position`, `dirty`, `draft_updated_at`, `created_at`, `updated_at`) VALUES ('92bfd647-8f4e-5df7-a84c-7e540cbd5505', '1b314ada-d1ff-56a6-ae9c-4eed60ef2862', 'why', 'why', 3, 1, '{"eyebrow":"Why Gharo","title":"","headline":"","mutedFrom":1,"subheadline":"","description":"","supporting":"","ctaLabel":"","ctaHref":"","cta2Label":"","cta2Href":"","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[{"n":"01","title":"Regional Connectivity","text":"Gharo sits on the N-5 National Highway between Karachi and Thatta — about 80.6 km of mapped highway end to end.","image":"/images/aerial/corridor.webp","highlight":["karachi","thatta"]},{"n":"02","title":"Industrial Development","text":"Established industrial zones at Bin Qasim lie to the west, and the 1,530-acre Dhabeji SEZ is under development nearby.","image":"/images/aerial/dhabeji.webp","highlight":["dhabeji","port-qasim","z:industrial"]},{"n":"03","title":"Port Accessibility","text":"Port Qasim''s highway turn-off is roughly 28.8 km west of Gharo along the N-5.","image":"/images/aerial/port-qasim.webp","highlight":["port-qasim","z:port"]},{"n":"04","title":"Emerging Infrastructure","text":"The surrounding districts host operational projects of the Gharo–Jhimpir wind energy corridor.","image":"/images/aerial/fields.webp","highlight":["jhimpir","z:wind"]},{"n":"05","title":"Long-Term Land Potential","text":"Land is a long-horizon decision. We assess access, documentation and context — never promised appreciation.","image":"/images/aerial/gharo.webp","highlight":["gharo"]}],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', CURRENT_TIMESTAMP(3), '{"eyebrow":"Why Gharo","title":"","headline":"","mutedFrom":1,"subheadline":"","description":"","supporting":"","ctaLabel":"","ctaHref":"","cta2Label":"","cta2Href":"","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[{"n":"01","title":"Regional Connectivity","text":"Gharo sits on the N-5 National Highway between Karachi and Thatta — about 80.6 km of mapped highway end to end.","image":"/images/aerial/corridor.webp","highlight":["karachi","thatta"]},{"n":"02","title":"Industrial Development","text":"Established industrial zones at Bin Qasim lie to the west, and the 1,530-acre Dhabeji SEZ is under development nearby.","image":"/images/aerial/dhabeji.webp","highlight":["dhabeji","port-qasim","z:industrial"]},{"n":"03","title":"Port Accessibility","text":"Port Qasim''s highway turn-off is roughly 28.8 km west of Gharo along the N-5.","image":"/images/aerial/port-qasim.webp","highlight":["port-qasim","z:port"]},{"n":"04","title":"Emerging Infrastructure","text":"The surrounding districts host operational projects of the Gharo–Jhimpir wind energy corridor.","image":"/images/aerial/fields.webp","highlight":["jhimpir","z:wind"]},{"n":"05","title":"Long-Term Land Potential","text":"Land is a long-horizon decision. We assess access, documentation and context — never promised appreciation.","image":"/images/aerial/gharo.webp","highlight":["gharo"]}],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', 1, 3, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `page_sections` (`id`, `page_id`, `key`, `type`, `position`, `visible`, `content`, `published_at`, `draft_content`, `draft_visible`, `draft_position`, `dirty`, `draft_updated_at`, `created_at`, `updated_at`) VALUES ('a0f2cc2a-2cda-549d-8e47-961efc68c007', '1b314ada-d1ff-56a6-ae9c-4eed60ef2862', 'featured', 'featured', 4, 1, '{"eyebrow":"Featured Land","title":"","headline":"Selected\\nOpportunities.","mutedFrom":1,"subheadline":"","description":"Listings shown are clearly marked demonstrations until verified property data is supplied. Parcel outlines are illustrative, not surveyed.","supporting":"","ctaLabel":"View All Properties","ctaHref":"/properties","cta2Label":"","cta2Href":"","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', CURRENT_TIMESTAMP(3), '{"eyebrow":"Featured Land","title":"","headline":"Selected\\nOpportunities.","mutedFrom":1,"subheadline":"","description":"Listings shown are clearly marked demonstrations until verified property data is supplied. Parcel outlines are illustrative, not surveyed.","supporting":"","ctaLabel":"View All Properties","ctaHref":"/properties","cta2Label":"","cta2Href":"","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', 1, 4, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `page_sections` (`id`, `page_id`, `key`, `type`, `position`, `visible`, `content`, `published_at`, `draft_content`, `draft_visible`, `draft_position`, `dirty`, `draft_updated_at`, `created_at`, `updated_at`) VALUES ('a1942094-5c94-5266-aa53-992a7f7ffe44', '1b314ada-d1ff-56a6-ae9c-4eed60ef2862', 'land', 'landExplorer', 5, 1, '{"eyebrow":"Interactive Land Explorer","title":"","headline":"See The Land\\nDifferently.","mutedFrom":1,"subheadline":"","description":"Explore independent land opportunities across Gharo and surrounding regions. Select a property to discover its location, boundaries, accessibility and surrounding infrastructure.","supporting":"","ctaLabel":"","ctaHref":"","cta2Label":"","cta2Href":"","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', CURRENT_TIMESTAMP(3), '{"eyebrow":"Interactive Land Explorer","title":"","headline":"See The Land\\nDifferently.","mutedFrom":1,"subheadline":"","description":"Explore independent land opportunities across Gharo and surrounding regions. Select a property to discover its location, boundaries, accessibility and surrounding infrastructure.","supporting":"","ctaLabel":"","ctaHref":"","cta2Label":"","cta2Href":"","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', 1, 5, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `page_sections` (`id`, `page_id`, `key`, `type`, `position`, `visible`, `content`, `published_at`, `draft_content`, `draft_visible`, `draft_position`, `dirty`, `draft_updated_at`, `created_at`, `updated_at`) VALUES ('cda11f55-1afe-5731-8595-1a68f3aac237', '1b314ada-d1ff-56a6-ae9c-4eed60ef2862', 'services', 'services', 6, 1, '{"eyebrow":"Our Services","title":"","headline":"Expertise\\nBeyond Land.","mutedFrom":1,"subheadline":"","description":"","supporting":"","ctaLabel":"All Services","ctaHref":"/services","cta2Label":"","cta2Href":"","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', CURRENT_TIMESTAMP(3), '{"eyebrow":"Our Services","title":"","headline":"Expertise\\nBeyond Land.","mutedFrom":1,"subheadline":"","description":"","supporting":"","ctaLabel":"All Services","ctaHref":"/services","cta2Label":"","cta2Href":"","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', 1, 6, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `page_sections` (`id`, `page_id`, `key`, `type`, `position`, `visible`, `content`, `published_at`, `draft_content`, `draft_visible`, `draft_position`, `dirty`, `draft_updated_at`, `created_at`, `updated_at`) VALUES ('491bf600-151f-508e-a6d5-151fccaf48c6', '1b314ada-d1ff-56a6-ae9c-4eed60ef2862', 'philosophy', 'philosophy', 7, 1, '{"eyebrow":"Investment Philosophy","title":"","headline":"Invest With\\nPerspective.","mutedFrom":1,"subheadline":"Informed decisions begin with understanding the land, its location and its surrounding opportunities.","description":"","supporting":"","ctaLabel":"","ctaHref":"","cta2Label":"","cta2Href":"","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"/images/aerial/coast.webp","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"center","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', CURRENT_TIMESTAMP(3), '{"eyebrow":"Investment Philosophy","title":"","headline":"Invest With\\nPerspective.","mutedFrom":1,"subheadline":"Informed decisions begin with understanding the land, its location and its surrounding opportunities.","description":"","supporting":"","ctaLabel":"","ctaHref":"","cta2Label":"","cta2Href":"","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"/images/aerial/coast.webp","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"center","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', 1, 7, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `page_sections` (`id`, `page_id`, `key`, `type`, `position`, `visible`, `content`, `published_at`, `draft_content`, `draft_visible`, `draft_position`, `dirty`, `draft_updated_at`, `created_at`, `updated_at`) VALUES ('e69e3baf-1a64-5057-b62e-25e50c166a4d', '1b314ada-d1ff-56a6-ae9c-4eed60ef2862', 'cta', 'cta', 8, 1, '{"eyebrow":"Begin","title":"","headline":"Your Next Opportunity\\nStarts Here.","mutedFrom":1,"subheadline":"","description":"","supporting":"","ctaLabel":"Schedule a Consultation","ctaHref":"/contact?type=general-consultation","cta2Label":"Arrange a Site Visit","cta2Href":"/contact?type=site-visit","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"center","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', CURRENT_TIMESTAMP(3), '{"eyebrow":"Begin","title":"","headline":"Your Next Opportunity\\nStarts Here.","mutedFrom":1,"subheadline":"","description":"","supporting":"","ctaLabel":"Schedule a Consultation","ctaHref":"/contact?type=general-consultation","cta2Label":"Arrange a Site Visit","cta2Href":"/contact?type=site-visit","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"center","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', 1, 8, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `page_sections` (`id`, `page_id`, `key`, `type`, `position`, `visible`, `content`, `published_at`, `draft_content`, `draft_visible`, `draft_position`, `dirty`, `draft_updated_at`, `created_at`, `updated_at`) VALUES ('7d5bd4ef-c8e0-57ca-a20f-cf1d88c0f90c', '40b07e98-f5df-54b4-a69c-4feff1f6f019', 'hero', 'pageHero', 0, 1, '{"eyebrow":"About","title":"","headline":"Beyond Transactions.\\nTowards Possibilities.","mutedFrom":1,"subheadline":"","description":"","supporting":"","ctaLabel":"","ctaHref":"","cta2Label":"","cta2Href":"","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"/images/aerial/thatta.webp","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"image","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', CURRENT_TIMESTAMP(3), '{"eyebrow":"About","title":"","headline":"Beyond Transactions.\\nTowards Possibilities.","mutedFrom":1,"subheadline":"","description":"","supporting":"","ctaLabel":"","ctaHref":"","cta2Label":"","cta2Href":"","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"/images/aerial/thatta.webp","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"image","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', 1, 0, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `page_sections` (`id`, `page_id`, `key`, `type`, `position`, `visible`, `content`, `published_at`, `draft_content`, `draft_visible`, `draft_position`, `dirty`, `draft_updated_at`, `created_at`, `updated_at`) VALUES ('56d374f3-108e-567e-8b5b-303948b2ed6a', '40b07e98-f5df-54b4-a69c-4feff1f6f019', 'who', 'richText', 1, 1, '{"eyebrow":"Who we are","title":"","headline":"","mutedFrom":1,"subheadline":"Gharo Properties is a research-driven land investment and advisory brand. We study the geography of southern Sindh — its highways, ports, industrial zones and settlements — so that every recommendation begins with an understanding of place.","description":"We work across Gharo, Dhabeji, Thatta and the corridors that connect them, supporting buyers, sellers and businesses with clear, documented and responsible guidance.","supporting":"","ctaLabel":"","ctaHref":"","cta2Label":"","cta2Href":"","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', CURRENT_TIMESTAMP(3), '{"eyebrow":"Who we are","title":"","headline":"","mutedFrom":1,"subheadline":"Gharo Properties is a research-driven land investment and advisory brand. We study the geography of southern Sindh — its highways, ports, industrial zones and settlements — so that every recommendation begins with an understanding of place.","description":"We work across Gharo, Dhabeji, Thatta and the corridors that connect them, supporting buyers, sellers and businesses with clear, documented and responsible guidance.","supporting":"","ctaLabel":"","ctaHref":"","cta2Label":"","cta2Href":"","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', 1, 1, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `page_sections` (`id`, `page_id`, `key`, `type`, `position`, `visible`, `content`, `published_at`, `draft_content`, `draft_visible`, `draft_position`, `dirty`, `draft_updated_at`, `created_at`, `updated_at`) VALUES ('0b49d1a3-9164-56e9-a39c-6843766afdcd', '40b07e98-f5df-54b4-a69c-4feff1f6f019', 'statements', 'statement', 2, 1, '{"eyebrow":"","title":"","headline":"","mutedFrom":1,"subheadline":"","description":"","supporting":"","ctaLabel":"","ctaHref":"","cta2Label":"","cta2Href":"","image":"/images/aerial/coast.webp","imageAlt":"Satellite view of the coastline and creeks west of Gharo","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[{"n":"","title":"Our mission","text":"Connect investors with informed land opportunities through research, geographical understanding and responsible guidance.","image":"","highlight":[]},{"n":"","title":"Our vision","text":"Become a trusted source of land investment intelligence across emerging geographical corridors.","image":"","highlight":[]}],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', CURRENT_TIMESTAMP(3), '{"eyebrow":"","title":"","headline":"","mutedFrom":1,"subheadline":"","description":"","supporting":"","ctaLabel":"","ctaHref":"","cta2Label":"","cta2Href":"","image":"/images/aerial/coast.webp","imageAlt":"Satellite view of the coastline and creeks west of Gharo","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[{"n":"","title":"Our mission","text":"Connect investors with informed land opportunities through research, geographical understanding and responsible guidance.","image":"","highlight":[]},{"n":"","title":"Our vision","text":"Become a trusted source of land investment intelligence across emerging geographical corridors.","image":"","highlight":[]}],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', 1, 2, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `page_sections` (`id`, `page_id`, `key`, `type`, `position`, `visible`, `content`, `published_at`, `draft_content`, `draft_visible`, `draft_position`, `dirty`, `draft_updated_at`, `created_at`, `updated_at`) VALUES ('3e893e79-7a87-5434-b655-3f0f4c9d8bd6', '40b07e98-f5df-54b4-a69c-4feff1f6f019', 'approach', 'approach', 3, 1, '{"eyebrow":"Our Approach","title":"","headline":"","mutedFrom":1,"subheadline":"","description":"","supporting":"","ctaLabel":"","ctaHref":"","cta2Label":"","cta2Href":"","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[{"n":"01","title":"Research","text":"We begin with the ground itself — elevation, drainage, access and the shape of the surrounding plain.","image":"","highlight":[]},{"n":"02","title":"Identify","text":"We locate settlements, ports and anchors of activity that give a parcel its context.","image":"","highlight":[]},{"n":"03","title":"Evaluate","text":"We overlay roads, industrial zones and constraints, and weigh documentation before price.","image":"","highlight":[]},{"n":"04","title":"Connect","text":"We connect informed buyers with land whose position they genuinely understand.","image":"","highlight":[]}],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', CURRENT_TIMESTAMP(3), '{"eyebrow":"Our Approach","title":"","headline":"","mutedFrom":1,"subheadline":"","description":"","supporting":"","ctaLabel":"","ctaHref":"","cta2Label":"","cta2Href":"","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[{"n":"01","title":"Research","text":"We begin with the ground itself — elevation, drainage, access and the shape of the surrounding plain.","image":"","highlight":[]},{"n":"02","title":"Identify","text":"We locate settlements, ports and anchors of activity that give a parcel its context.","image":"","highlight":[]},{"n":"03","title":"Evaluate","text":"We overlay roads, industrial zones and constraints, and weigh documentation before price.","image":"","highlight":[]},{"n":"04","title":"Connect","text":"We connect informed buyers with land whose position they genuinely understand.","image":"","highlight":[]}],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', 1, 3, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `page_sections` (`id`, `page_id`, `key`, `type`, `position`, `visible`, `content`, `published_at`, `draft_content`, `draft_visible`, `draft_position`, `dirty`, `draft_updated_at`, `created_at`, `updated_at`) VALUES ('e8f0bccf-619d-5611-ba05-ecfbb0b1f432', '40b07e98-f5df-54b4-a69c-4feff1f6f019', 'region', 'region', 4, 1, '{"eyebrow":"Our region","title":"","headline":"Gharo, at the\\ncentre of the corridor.","mutedFrom":1,"subheadline":"","description":"Between Karachi''s port-industrial east and historic Thatta, Gharo sits on the N-5 at the head of Gharo Creek — with the wind corridor to the north and the Indus delta coast to the south.","supporting":"","ctaLabel":"","ctaHref":"","cta2Label":"","cta2Href":"","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', CURRENT_TIMESTAMP(3), '{"eyebrow":"Our region","title":"","headline":"Gharo, at the\\ncentre of the corridor.","mutedFrom":1,"subheadline":"","description":"Between Karachi''s port-industrial east and historic Thatta, Gharo sits on the N-5 at the head of Gharo Creek — with the wind corridor to the north and the Indus delta coast to the south.","supporting":"","ctaLabel":"","ctaHref":"","cta2Label":"","cta2Href":"","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', 1, 4, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `page_sections` (`id`, `page_id`, `key`, `type`, `position`, `visible`, `content`, `published_at`, `draft_content`, `draft_visible`, `draft_position`, `dirty`, `draft_updated_at`, `created_at`, `updated_at`) VALUES ('2f4ec415-a51b-5f2b-b67f-6ceaf601f39c', '40b07e98-f5df-54b4-a69c-4feff1f6f019', 'cta', 'cta', 5, 1, '{"eyebrow":"","title":"","headline":"Understand the land\\nbefore you own it.","mutedFrom":1,"subheadline":"","description":"","supporting":"","ctaLabel":"Book a consultation","ctaHref":"/contact?type=general-consultation","cta2Label":"","cta2Href":"","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"center","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', CURRENT_TIMESTAMP(3), '{"eyebrow":"","title":"","headline":"Understand the land\\nbefore you own it.","mutedFrom":1,"subheadline":"","description":"","supporting":"","ctaLabel":"Book a consultation","ctaHref":"/contact?type=general-consultation","cta2Label":"","cta2Href":"","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"center","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', 1, 5, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `page_sections` (`id`, `page_id`, `key`, `type`, `position`, `visible`, `content`, `published_at`, `draft_content`, `draft_visible`, `draft_position`, `dirty`, `draft_updated_at`, `created_at`, `updated_at`) VALUES ('b6158484-10c8-5a66-ac89-12f6fa60c392', 'feac8367-ad44-56cf-8fd9-77b00d3196a2', 'hero', 'pageHero', 0, 1, '{"eyebrow":"Property Discovery","title":"","headline":"Find Land.\\nDiscover Potential.","mutedFrom":1,"subheadline":"","description":"Filter by location, category, area, price and availability — or switch to the map to see every listing in its geographical context.","supporting":"","ctaLabel":"","ctaHref":"","cta2Label":"","cta2Href":"","image":"/images/aerial/fields.webp","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', CURRENT_TIMESTAMP(3), '{"eyebrow":"Property Discovery","title":"","headline":"Find Land.\\nDiscover Potential.","mutedFrom":1,"subheadline":"","description":"Filter by location, category, area, price and availability — or switch to the map to see every listing in its geographical context.","supporting":"","ctaLabel":"","ctaHref":"","cta2Label":"","cta2Href":"","image":"/images/aerial/fields.webp","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', 1, 0, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `page_sections` (`id`, `page_id`, `key`, `type`, `position`, `visible`, `content`, `published_at`, `draft_content`, `draft_visible`, `draft_position`, `dirty`, `draft_updated_at`, `created_at`, `updated_at`) VALUES ('97d55ccb-740f-5116-9d83-74def77efa83', 'feac8367-ad44-56cf-8fd9-77b00d3196a2', 'listing', 'listing', 1, 1, '{"eyebrow":"","title":"","headline":"","mutedFrom":1,"subheadline":"","description":"","supporting":"Demonstration content. All listings below are illustrative placeholders until verified property data is supplied. They do not represent properties offered for sale.","ctaLabel":"","ctaHref":"","cta2Label":"","cta2Href":"","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', CURRENT_TIMESTAMP(3), '{"eyebrow":"","title":"","headline":"","mutedFrom":1,"subheadline":"","description":"","supporting":"Demonstration content. All listings below are illustrative placeholders until verified property data is supplied. They do not represent properties offered for sale.","ctaLabel":"","ctaHref":"","cta2Label":"","cta2Href":"","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', 1, 1, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `page_sections` (`id`, `page_id`, `key`, `type`, `position`, `visible`, `content`, `published_at`, `draft_content`, `draft_visible`, `draft_position`, `dirty`, `draft_updated_at`, `created_at`, `updated_at`) VALUES ('ab98c0bb-454f-5329-b504-ecb93929a032', 'f9ceebce-dad4-5cd0-b9f6-7c378a287bd6', 'hero', 'pageHero', 0, 1, '{"eyebrow":"Geographical Intelligence","title":"","headline":"Opportunity\\nHas An Address.","mutedFrom":1,"subheadline":"","description":"Explore the corridor in satellite, architectural or 3D terrain views. Select any location for context, sources and measured distances.","supporting":"","ctaLabel":"","ctaHref":"","cta2Label":"","cta2Href":"","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', CURRENT_TIMESTAMP(3), '{"eyebrow":"Geographical Intelligence","title":"","headline":"Opportunity\\nHas An Address.","mutedFrom":1,"subheadline":"","description":"Explore the corridor in satellite, architectural or 3D terrain views. Select any location for context, sources and measured distances.","supporting":"","ctaLabel":"","ctaHref":"","cta2Label":"","cta2Href":"","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', 1, 0, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `page_sections` (`id`, `page_id`, `key`, `type`, `position`, `visible`, `content`, `published_at`, `draft_content`, `draft_visible`, `draft_position`, `dirty`, `draft_updated_at`, `created_at`, `updated_at`) VALUES ('ff0a722b-fb7b-5aa7-901b-4c7789eb37d0', 'f9ceebce-dad4-5cd0-b9f6-7c378a287bd6', 'map', 'mapEmbed', 1, 1, '{"eyebrow":"","title":"","headline":"","mutedFrom":1,"subheadline":"","description":"","supporting":"","ctaLabel":"","ctaHref":"","cta2Label":"","cta2Href":"","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', CURRENT_TIMESTAMP(3), '{"eyebrow":"","title":"","headline":"","mutedFrom":1,"subheadline":"","description":"","supporting":"","ctaLabel":"","ctaHref":"","cta2Label":"","cta2Href":"","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', 1, 1, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `page_sections` (`id`, `page_id`, `key`, `type`, `position`, `visible`, `content`, `published_at`, `draft_content`, `draft_visible`, `draft_position`, `dirty`, `draft_updated_at`, `created_at`, `updated_at`) VALUES ('d7315862-b79d-5b00-a40d-65794b3421ce', '71bcccd3-fed6-5049-ac37-abe84d9796ea', 'hero', 'pageHero', 0, 1, '{"eyebrow":"Rental & Leasing","title":"","headline":"Space For\\nYour Next Move.","mutedFrom":1,"subheadline":"","description":"Yards, warehouses, roadside plots and farmland — leased on monthly or yearly terms.","supporting":"","ctaLabel":"","ctaHref":"","cta2Label":"","cta2Href":"","image":"/images/aerial/port-qasim.webp","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', CURRENT_TIMESTAMP(3), '{"eyebrow":"Rental & Leasing","title":"","headline":"Space For\\nYour Next Move.","mutedFrom":1,"subheadline":"","description":"Yards, warehouses, roadside plots and farmland — leased on monthly or yearly terms.","supporting":"","ctaLabel":"","ctaHref":"","cta2Label":"","cta2Href":"","image":"/images/aerial/port-qasim.webp","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', 1, 0, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `page_sections` (`id`, `page_id`, `key`, `type`, `position`, `visible`, `content`, `published_at`, `draft_content`, `draft_visible`, `draft_position`, `dirty`, `draft_updated_at`, `created_at`, `updated_at`) VALUES ('5c0b5925-44b9-51f8-abff-ac64baf28939', '71bcccd3-fed6-5049-ac37-abe84d9796ea', 'listing', 'listing', 1, 1, '{"eyebrow":"","title":"","headline":"","mutedFrom":1,"subheadline":"","description":"","supporting":"Demonstration content. Categories and listings shown are illustrative until the rental offering is confirmed.","ctaLabel":"","ctaHref":"","cta2Label":"","cta2Href":"","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', CURRENT_TIMESTAMP(3), '{"eyebrow":"","title":"","headline":"","mutedFrom":1,"subheadline":"","description":"","supporting":"Demonstration content. Categories and listings shown are illustrative until the rental offering is confirmed.","ctaLabel":"","ctaHref":"","cta2Label":"","cta2Href":"","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', 1, 1, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `page_sections` (`id`, `page_id`, `key`, `type`, `position`, `visible`, `content`, `published_at`, `draft_content`, `draft_visible`, `draft_position`, `dirty`, `draft_updated_at`, `created_at`, `updated_at`) VALUES ('036a812e-3648-5425-9180-2f5300a630ce', '71bcccd3-fed6-5049-ac37-abe84d9796ea', 'requirements', 'imageText', 2, 1, '{"eyebrow":"Tailored requirements","title":"","headline":"Need a specific\\nfootprint?","mutedFrom":1,"subheadline":"","description":"Share your operational brief — area, access, power, timeline — and we will shortlist suitable space.","supporting":"","ctaLabel":"Send a requirement","ctaHref":"/contact?type=rental-inquiry","cta2Label":"","cta2Href":"","image":"/images/aerial/dhabeji.webp","imageAlt":"Satellite view of Dhabeji","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', CURRENT_TIMESTAMP(3), '{"eyebrow":"Tailored requirements","title":"","headline":"Need a specific\\nfootprint?","mutedFrom":1,"subheadline":"","description":"Share your operational brief — area, access, power, timeline — and we will shortlist suitable space.","supporting":"","ctaLabel":"Send a requirement","ctaHref":"/contact?type=rental-inquiry","cta2Label":"","cta2Href":"","image":"/images/aerial/dhabeji.webp","imageAlt":"Satellite view of Dhabeji","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', 1, 2, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `page_sections` (`id`, `page_id`, `key`, `type`, `position`, `visible`, `content`, `published_at`, `draft_content`, `draft_visible`, `draft_position`, `dirty`, `draft_updated_at`, `created_at`, `updated_at`) VALUES ('8d80698f-78ca-57b4-ac86-144be0835f80', '0b3517ab-c072-5d9a-b999-64210b6676b6', 'hero', 'pageHero', 0, 1, '{"eyebrow":"Our Services","title":"","headline":"Expertise\\nBeyond Land.","mutedFrom":1,"subheadline":"","description":"Five disciplines, one process: understand the land, its location and its context before any decision.","supporting":"","ctaLabel":"","ctaHref":"","cta2Label":"","cta2Href":"","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', CURRENT_TIMESTAMP(3), '{"eyebrow":"Our Services","title":"","headline":"Expertise\\nBeyond Land.","mutedFrom":1,"subheadline":"","description":"Five disciplines, one process: understand the land, its location and its context before any decision.","supporting":"","ctaLabel":"","ctaHref":"","cta2Label":"","cta2Href":"","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', 1, 0, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `page_sections` (`id`, `page_id`, `key`, `type`, `position`, `visible`, `content`, `published_at`, `draft_content`, `draft_visible`, `draft_position`, `dirty`, `draft_updated_at`, `created_at`, `updated_at`) VALUES ('c65631c7-e63c-5167-9651-9f82a251416a', '0b3517ab-c072-5d9a-b999-64210b6676b6', 'chapters', 'serviceChapters', 1, 1, '{"eyebrow":"","title":"","headline":"","mutedFrom":1,"subheadline":"","description":"","supporting":"","ctaLabel":"","ctaHref":"","cta2Label":"","cta2Href":"","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', CURRENT_TIMESTAMP(3), '{"eyebrow":"","title":"","headline":"","mutedFrom":1,"subheadline":"","description":"","supporting":"","ctaLabel":"","ctaHref":"","cta2Label":"","cta2Href":"","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', 1, 1, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `page_sections` (`id`, `page_id`, `key`, `type`, `position`, `visible`, `content`, `published_at`, `draft_content`, `draft_visible`, `draft_position`, `dirty`, `draft_updated_at`, `created_at`, `updated_at`) VALUES ('c044ad08-129e-5a12-820f-30898face831', '0b3517ab-c072-5d9a-b999-64210b6676b6', 'cta', 'cta', 2, 1, '{"eyebrow":"Consultation","title":"","headline":"Start with a\\nconversation.","mutedFrom":1,"subheadline":"Tell us what you are looking for and we will outline how we can help — without obligation.","description":"","supporting":"","ctaLabel":"Book a service consultation","ctaHref":"/contact?type=general-consultation","cta2Label":"Browse land","cta2Href":"/properties","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"center","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', CURRENT_TIMESTAMP(3), '{"eyebrow":"Consultation","title":"","headline":"Start with a\\nconversation.","mutedFrom":1,"subheadline":"Tell us what you are looking for and we will outline how we can help — without obligation.","description":"","supporting":"","ctaLabel":"Book a service consultation","ctaHref":"/contact?type=general-consultation","cta2Label":"Browse land","cta2Href":"/properties","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"center","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', 1, 2, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `page_sections` (`id`, `page_id`, `key`, `type`, `position`, `visible`, `content`, `published_at`, `draft_content`, `draft_visible`, `draft_position`, `dirty`, `draft_updated_at`, `created_at`, `updated_at`) VALUES ('8e91cdc4-23a1-56e3-b6c7-049ce6f7004d', '0b6e127f-d44d-586d-a7b7-508c754dddb1', 'hero', 'pageHero', 0, 1, '{"eyebrow":"Contact","title":"","headline":"Let''s Explore\\nWhat''s Next.","mutedFrom":1,"subheadline":"","description":"","supporting":"","ctaLabel":"","ctaHref":"","cta2Label":"","cta2Href":"","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', CURRENT_TIMESTAMP(3), '{"eyebrow":"Contact","title":"","headline":"Let''s Explore\\nWhat''s Next.","mutedFrom":1,"subheadline":"","description":"","supporting":"","ctaLabel":"","ctaHref":"","cta2Label":"","cta2Href":"","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', 1, 0, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `page_sections` (`id`, `page_id`, `key`, `type`, `position`, `visible`, `content`, `published_at`, `draft_content`, `draft_visible`, `draft_position`, `dirty`, `draft_updated_at`, `created_at`, `updated_at`) VALUES ('9251960d-abf4-5699-9ab1-d6a4086c1d50', '0b6e127f-d44d-586d-a7b7-508c754dddb1', 'form', 'contactForm', 1, 1, '{"eyebrow":"","title":"","headline":"","mutedFrom":1,"subheadline":"","description":"","supporting":"","ctaLabel":"","ctaHref":"","cta2Label":"","cta2Href":"","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', CURRENT_TIMESTAMP(3), '{"eyebrow":"","title":"","headline":"","mutedFrom":1,"subheadline":"","description":"","supporting":"","ctaLabel":"","ctaHref":"","cta2Label":"","cta2Href":"","image":"","imageAlt":"","image2":"","image2Alt":"","backgroundImage":"","mobileImage":"","desktopImage":"","video":"","thumbnail":"","backgroundColor":"","overlayOpacity":0.6,"align":"left","spacing":"default","animation":"reveal","animationSpeed":1,"heroMode":"3d","items":[],"showCounters":true,"limit":4,"body":"","effectiveDate":"","lastUpdated":"","draftNotice":false}', 1, 1, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `pages` (`id`, `slug`, `title`, `is_system`, `kind`, `footer_label`, `show_in_footer`, `footer_position`, `status`, `position`, `created_at`, `updated_at`) VALUES ('39c844be-2c7b-53c9-8103-7d056cc9750a', 'privacy-policy', 'Privacy Policy', 0, 'policy', 'Privacy Policy', 1, 0, 'published', 100, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `page_sections` (`id`, `page_id`, `key`, `type`, `position`, `visible`, `content`, `published_at`, `draft_content`, `draft_visible`, `draft_position`, `dirty`, `draft_updated_at`, `created_at`, `updated_at`) VALUES ('703275cd-f8fa-52a8-9240-ae86ccf1aec0', '39c844be-2c7b-53c9-8103-7d056cc9750a', 'policy', 'policy', 0, 1, '{"eyebrow":"Legal","title":"Privacy Policy","subheadline":"This policy explains what personal information this website collects, why, and how it is protected.","effectiveDate":"2026-12-01","lastUpdated":"2026-12-01","draftNotice":true,"body":"<h2>1. Who we are</h2>\\n<p>This website is operated by <strong>[Registered business name]</strong> (“Gharo Properties”, “we”, “us”), a real estate advisory business based in [office address], Sindh, Pakistan. [Business registration details, if applicable.]</p>\\n<h2>2. Information we collect</h2>\\n<h3>Information you give us</h3>\\n<p>When you submit the enquiry form (including property enquiries and site-visit requests) we collect:</p>\\n<ul>\\n<li>your name, email address and telephone number;</li>\\n<li>the type of enquiry and, where you choose one, the property you are asking about;</li>\\n<li>the message you write;</li>\\n<li>your confirmation that we may contact you about the enquiry.</li>\\n</ul>\\n<p>If you contact us directly by telephone, email or WhatsApp, we receive whatever information you choose to share through that channel.</p>\\n<h3>Information collected automatically</h3>\\n<ul>\\n<li><strong>Technical request data.</strong> Like most websites, our server receives your IP address, browser type and the pages you request. When you submit an enquiry we store a one-way, keyed hash of your IP address (not the address itself) to help prevent spam and abuse, together with the page from which the form was sent.</li>\\n<li><strong>Browser storage.</strong> We store one small flag in your browser’s session storage so the introductory animation plays only once per visit. See our <a href=\\"/cookie-policy\\">Cookie Policy</a>.</li>\\n</ul>\\n<p>We do <strong>not</strong> use analytics, advertising or social-media tracking tools on this website.</p>\\n<h2>3. How we use your information</h2>\\n<ul>\\n<li>to respond to your enquiry and arrange site visits you request;</li>\\n<li>to provide information about properties and services you have asked about;</li>\\n<li>to keep a record of enquiries and our communications;</li>\\n<li>to protect the website against spam, misuse and security threats;</li>\\n<li>to comply with applicable legal obligations.</li>\\n</ul>\\n<p>We do not sell your personal information, and we do not use it for unrelated marketing without your consent.</p>\\n<h2>4. How your information is stored</h2>\\n<p>Enquiries are stored in our website database on servers provided by our hosting provider, <strong>[hosting provider and server location]</strong>. When email notifications are enabled, a copy of the enquiry is also sent to our business email inbox. Access to enquiries in our administration system is restricted to authorised staff with the relevant role.</p>\\n<h2>5. Security</h2>\\n<p>We use reasonable technical and organisational measures to protect personal information, including encrypted connections (HTTPS), role-based access for staff, hashed staff passwords and access logs. No method of transmission or storage is completely secure, so we cannot guarantee absolute security.</p>\\n<h2>6. Third-party services</h2>\\n<ul>\\n<li><strong>Hosting and email.</strong> Our hosting provider stores the website and its database; our email provider handles notification emails.</li>\\n<li><strong>Google Maps Platform.</strong> Our interactive maps, 3D views and the Contact page map are provided by Google (Maps JavaScript API, Maps Embed API). When a map loads, Google receives your IP address and standard request information. If you use a location search box, the text you type is sent to Google Places to suggest locations. Google processes this information under the <a href=\\"https://policies.google.com/privacy\\">Google Privacy Policy</a> and the <a href=\\"https://cloud.google.com/maps-platform/terms\\">Google Maps Platform Terms</a>. Maps load only when you scroll to them or open them.</li>\\n<li><strong>Open map data.</strong> When Google Maps is unavailable, maps load images from OpenFreeMap, EOX (Sentinel-2 cloudless imagery) and Amazon Web Services (terrain data). These providers receive your IP address and standard request information when the images load.</li>\\n<li><strong>Your location.</strong> The “My location” button on the map page asks your browser for permission first; your position is used only to centre the map in your browser and is not sent to us.</li>\\n<li><strong>WhatsApp.</strong> If you choose to contact us through a WhatsApp link, your conversation is handled by WhatsApp under its own privacy policy.</li>\\n</ul>\\n<h2>7. How long we keep information</h2>\\n<p>We keep enquiries for as long as needed to respond to them and for our legitimate business records, and then delete them. <strong>[Retention period to be confirmed, e.g. 24 months after the last contact]</strong>. You can ask us to delete your enquiry earlier (see below).</p>\\n<h2>8. Your choices and rights</h2>\\n<p>You may ask us to:</p>\\n<ul>\\n<li>tell you what personal information we hold about you;</li>\\n<li>correct inaccurate information;</li>\\n<li>delete your information, where we are not required to keep it;</li>\\n<li>stop contacting you.</li>\\n</ul>\\n<p>We will respond within a reasonable time and in line with the laws of Pakistan that apply to us.</p>\\n<h2>9. Children</h2>\\n<p>This website is intended for adults interested in property transactions. We do not knowingly collect information from children.</p>\\n<h2>10. Changes to this policy</h2>\\n<p>We may update this policy. The “Last updated” date above shows when it last changed.</p>\\n<h2>11. Contact</h2>\\n<p>Contact us using the details shown below and on our <a href=\\"/contact\\">Contact page</a>.</p>"}', CURRENT_TIMESTAMP(3), '{"eyebrow":"Legal","title":"Privacy Policy","subheadline":"This policy explains what personal information this website collects, why, and how it is protected.","effectiveDate":"2026-12-01","lastUpdated":"2026-12-01","draftNotice":true,"body":"<h2>1. Who we are</h2>\\n<p>This website is operated by <strong>[Registered business name]</strong> (“Gharo Properties”, “we”, “us”), a real estate advisory business based in [office address], Sindh, Pakistan. [Business registration details, if applicable.]</p>\\n<h2>2. Information we collect</h2>\\n<h3>Information you give us</h3>\\n<p>When you submit the enquiry form (including property enquiries and site-visit requests) we collect:</p>\\n<ul>\\n<li>your name, email address and telephone number;</li>\\n<li>the type of enquiry and, where you choose one, the property you are asking about;</li>\\n<li>the message you write;</li>\\n<li>your confirmation that we may contact you about the enquiry.</li>\\n</ul>\\n<p>If you contact us directly by telephone, email or WhatsApp, we receive whatever information you choose to share through that channel.</p>\\n<h3>Information collected automatically</h3>\\n<ul>\\n<li><strong>Technical request data.</strong> Like most websites, our server receives your IP address, browser type and the pages you request. When you submit an enquiry we store a one-way, keyed hash of your IP address (not the address itself) to help prevent spam and abuse, together with the page from which the form was sent.</li>\\n<li><strong>Browser storage.</strong> We store one small flag in your browser’s session storage so the introductory animation plays only once per visit. See our <a href=\\"/cookie-policy\\">Cookie Policy</a>.</li>\\n</ul>\\n<p>We do <strong>not</strong> use analytics, advertising or social-media tracking tools on this website.</p>\\n<h2>3. How we use your information</h2>\\n<ul>\\n<li>to respond to your enquiry and arrange site visits you request;</li>\\n<li>to provide information about properties and services you have asked about;</li>\\n<li>to keep a record of enquiries and our communications;</li>\\n<li>to protect the website against spam, misuse and security threats;</li>\\n<li>to comply with applicable legal obligations.</li>\\n</ul>\\n<p>We do not sell your personal information, and we do not use it for unrelated marketing without your consent.</p>\\n<h2>4. How your information is stored</h2>\\n<p>Enquiries are stored in our website database on servers provided by our hosting provider, <strong>[hosting provider and server location]</strong>. When email notifications are enabled, a copy of the enquiry is also sent to our business email inbox. Access to enquiries in our administration system is restricted to authorised staff with the relevant role.</p>\\n<h2>5. Security</h2>\\n<p>We use reasonable technical and organisational measures to protect personal information, including encrypted connections (HTTPS), role-based access for staff, hashed staff passwords and access logs. No method of transmission or storage is completely secure, so we cannot guarantee absolute security.</p>\\n<h2>6. Third-party services</h2>\\n<ul>\\n<li><strong>Hosting and email.</strong> Our hosting provider stores the website and its database; our email provider handles notification emails.</li>\\n<li><strong>Google Maps Platform.</strong> Our interactive maps, 3D views and the Contact page map are provided by Google (Maps JavaScript API, Maps Embed API). When a map loads, Google receives your IP address and standard request information. If you use a location search box, the text you type is sent to Google Places to suggest locations. Google processes this information under the <a href=\\"https://policies.google.com/privacy\\">Google Privacy Policy</a> and the <a href=\\"https://cloud.google.com/maps-platform/terms\\">Google Maps Platform Terms</a>. Maps load only when you scroll to them or open them.</li>\\n<li><strong>Open map data.</strong> When Google Maps is unavailable, maps load images from OpenFreeMap, EOX (Sentinel-2 cloudless imagery) and Amazon Web Services (terrain data). These providers receive your IP address and standard request information when the images load.</li>\\n<li><strong>Your location.</strong> The “My location” button on the map page asks your browser for permission first; your position is used only to centre the map in your browser and is not sent to us.</li>\\n<li><strong>WhatsApp.</strong> If you choose to contact us through a WhatsApp link, your conversation is handled by WhatsApp under its own privacy policy.</li>\\n</ul>\\n<h2>7. How long we keep information</h2>\\n<p>We keep enquiries for as long as needed to respond to them and for our legitimate business records, and then delete them. <strong>[Retention period to be confirmed, e.g. 24 months after the last contact]</strong>. You can ask us to delete your enquiry earlier (see below).</p>\\n<h2>8. Your choices and rights</h2>\\n<p>You may ask us to:</p>\\n<ul>\\n<li>tell you what personal information we hold about you;</li>\\n<li>correct inaccurate information;</li>\\n<li>delete your information, where we are not required to keep it;</li>\\n<li>stop contacting you.</li>\\n</ul>\\n<p>We will respond within a reasonable time and in line with the laws of Pakistan that apply to us.</p>\\n<h2>9. Children</h2>\\n<p>This website is intended for adults interested in property transactions. We do not knowingly collect information from children.</p>\\n<h2>10. Changes to this policy</h2>\\n<p>We may update this policy. The “Last updated” date above shows when it last changed.</p>\\n<h2>11. Contact</h2>\\n<p>Contact us using the details shown below and on our <a href=\\"/contact\\">Contact page</a>.</p>"}', 1, 0, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `pages` (`id`, `slug`, `title`, `is_system`, `kind`, `footer_label`, `show_in_footer`, `footer_position`, `status`, `position`, `created_at`, `updated_at`) VALUES ('6f4b592f-c139-5f97-a3c8-4db27202941b', 'terms-and-conditions', 'Terms & Conditions', 0, 'policy', 'Terms & Conditions', 1, 1, 'published', 101, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `page_sections` (`id`, `page_id`, `key`, `type`, `position`, `visible`, `content`, `published_at`, `draft_content`, `draft_visible`, `draft_position`, `dirty`, `draft_updated_at`, `created_at`, `updated_at`) VALUES ('512de7a3-3072-5768-88b8-f658115e1574', '6f4b592f-c139-5f97-a3c8-4db27202941b', 'policy', 'policy', 0, 1, '{"eyebrow":"Legal","title":"Terms & Conditions","subheadline":"Please read these terms carefully. By using this website you agree to them.","effectiveDate":"2026-12-01","lastUpdated":"2026-12-01","draftNotice":true,"body":"<h2>1. About these terms</h2>\\n<p>These terms apply to your use of this website, operated by <strong>[Registered business name]</strong> (“Gharo Properties”, “we”, “us”). If you do not agree with them, please do not use the website.</p>\\n<h2>2. Use of the website</h2>\\n<ul>\\n<li>You may use the website for lawful, personal or business research into property and our services.</li>\\n<li>You must not misuse the website, attempt to gain unauthorised access to it or its administration area, interfere with its operation, or submit false, abusive or automated enquiries.</li>\\n<li>We may suspend or restrict access to the website at any time for maintenance or security reasons.</li>\\n</ul>\\n<h2>3. Intellectual property</h2>\\n<p>The website design, text, graphics, logos and original imagery belong to Gharo Properties or its licensors. Map data, satellite imagery and terrain data are provided by third parties under their own licences, credited on the site. You may not copy or reuse our content for commercial purposes without written permission.</p>\\n<h2>4. Property information</h2>\\n<ul>\\n<li>Property descriptions, areas, prices, availability, maps and boundaries are provided for general information and may contain errors or become outdated.</li>\\n<li>Listings marked <strong>“Demonstration”</strong> are illustrative examples and are not offers of real property.</li>\\n<li>Maps, plot layouts and boundaries are illustrative unless they are expressly stated to be survey-provided or independently verified.</li>\\n<li>Nothing on this website is an offer, contract or guarantee. Any transaction is subject to a separate written agreement.</li>\\n</ul>\\n<h2>5. Prices and availability</h2>\\n<p>Prices and availability can change at any time without notice. “Price on request” means the price is provided individually. A property shown as available may already be under offer or sold.</p>\\n<h2>6. Enquiries and site visits</h2>\\n<ul>\\n<li>Submitting an enquiry or site-visit request does not create any obligation on you or on us, and does not reserve a property.</li>\\n<li>Site visits are subject to confirmation, access arrangements and safety conditions. Please follow any instructions given by our representative during a visit.</li>\\n</ul>\\n<h2>7. Documentation and due diligence</h2>\\n<p>Buyers and investors are responsible for verifying ownership, title, approvals, dimensions, encumbrances and all documentation through the relevant authorities and their own legal advisers before any payment or commitment. See our <a href=\\"/investment-disclaimer\\">Property &amp; Investment Disclaimer</a>.</p>\\n<h2>8. Third-party links</h2>\\n<p>The website links to third-party websites (for example official government project pages and map providers). We are not responsible for their content, accuracy or availability.</p>\\n<h2>9. Limitation of liability</h2>\\n<p>To the extent permitted by law, Gharo Properties is not liable for any loss arising from reliance on information on this website, from errors or omissions, or from the website being unavailable. Nothing in these terms limits liability that cannot be limited under applicable law.</p>\\n<h2>10. Governing law and disputes</h2>\\n<p>These terms are governed by the laws of Pakistan. Disputes will be subject to the jurisdiction of the courts at <strong>[city — to be confirmed by legal review]</strong>. We encourage you to contact us first so we can try to resolve any concern informally.</p>\\n<h2>11. Changes</h2>\\n<p>We may update these terms. The “Last updated” date above shows when they last changed.</p>\\n<h2>12. Contact</h2>\\n<p>Contact us using the details shown below and on our <a href=\\"/contact\\">Contact page</a>.</p>"}', CURRENT_TIMESTAMP(3), '{"eyebrow":"Legal","title":"Terms & Conditions","subheadline":"Please read these terms carefully. By using this website you agree to them.","effectiveDate":"2026-12-01","lastUpdated":"2026-12-01","draftNotice":true,"body":"<h2>1. About these terms</h2>\\n<p>These terms apply to your use of this website, operated by <strong>[Registered business name]</strong> (“Gharo Properties”, “we”, “us”). If you do not agree with them, please do not use the website.</p>\\n<h2>2. Use of the website</h2>\\n<ul>\\n<li>You may use the website for lawful, personal or business research into property and our services.</li>\\n<li>You must not misuse the website, attempt to gain unauthorised access to it or its administration area, interfere with its operation, or submit false, abusive or automated enquiries.</li>\\n<li>We may suspend or restrict access to the website at any time for maintenance or security reasons.</li>\\n</ul>\\n<h2>3. Intellectual property</h2>\\n<p>The website design, text, graphics, logos and original imagery belong to Gharo Properties or its licensors. Map data, satellite imagery and terrain data are provided by third parties under their own licences, credited on the site. You may not copy or reuse our content for commercial purposes without written permission.</p>\\n<h2>4. Property information</h2>\\n<ul>\\n<li>Property descriptions, areas, prices, availability, maps and boundaries are provided for general information and may contain errors or become outdated.</li>\\n<li>Listings marked <strong>“Demonstration”</strong> are illustrative examples and are not offers of real property.</li>\\n<li>Maps, plot layouts and boundaries are illustrative unless they are expressly stated to be survey-provided or independently verified.</li>\\n<li>Nothing on this website is an offer, contract or guarantee. Any transaction is subject to a separate written agreement.</li>\\n</ul>\\n<h2>5. Prices and availability</h2>\\n<p>Prices and availability can change at any time without notice. “Price on request” means the price is provided individually. A property shown as available may already be under offer or sold.</p>\\n<h2>6. Enquiries and site visits</h2>\\n<ul>\\n<li>Submitting an enquiry or site-visit request does not create any obligation on you or on us, and does not reserve a property.</li>\\n<li>Site visits are subject to confirmation, access arrangements and safety conditions. Please follow any instructions given by our representative during a visit.</li>\\n</ul>\\n<h2>7. Documentation and due diligence</h2>\\n<p>Buyers and investors are responsible for verifying ownership, title, approvals, dimensions, encumbrances and all documentation through the relevant authorities and their own legal advisers before any payment or commitment. See our <a href=\\"/investment-disclaimer\\">Property &amp; Investment Disclaimer</a>.</p>\\n<h2>8. Third-party links</h2>\\n<p>The website links to third-party websites (for example official government project pages and map providers). We are not responsible for their content, accuracy or availability.</p>\\n<h2>9. Limitation of liability</h2>\\n<p>To the extent permitted by law, Gharo Properties is not liable for any loss arising from reliance on information on this website, from errors or omissions, or from the website being unavailable. Nothing in these terms limits liability that cannot be limited under applicable law.</p>\\n<h2>10. Governing law and disputes</h2>\\n<p>These terms are governed by the laws of Pakistan. Disputes will be subject to the jurisdiction of the courts at <strong>[city — to be confirmed by legal review]</strong>. We encourage you to contact us first so we can try to resolve any concern informally.</p>\\n<h2>11. Changes</h2>\\n<p>We may update these terms. The “Last updated” date above shows when they last changed.</p>\\n<h2>12. Contact</h2>\\n<p>Contact us using the details shown below and on our <a href=\\"/contact\\">Contact page</a>.</p>"}', 1, 0, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `pages` (`id`, `slug`, `title`, `is_system`, `kind`, `footer_label`, `show_in_footer`, `footer_position`, `status`, `position`, `created_at`, `updated_at`) VALUES ('cd3b5658-c34d-52ec-b71e-a83ee880bf1d', 'investment-disclaimer', 'Property & Investment Disclaimer', 0, 'policy', 'Investment Disclaimer', 1, 2, 'published', 102, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `page_sections` (`id`, `page_id`, `key`, `type`, `position`, `visible`, `content`, `published_at`, `draft_content`, `draft_visible`, `draft_position`, `dirty`, `draft_updated_at`, `created_at`, `updated_at`) VALUES ('d7101158-3749-5e8a-a404-bf5fcb6abc53', 'cd3b5658-c34d-52ec-b71e-a83ee880bf1d', 'policy', 'policy', 0, 1, '{"eyebrow":"Legal","title":"Property & Investment Disclaimer","subheadline":"Property and land investment involves risk. Please read this disclaimer before relying on any information on this website.","effectiveDate":"2026-12-01","lastUpdated":"2026-12-01","draftNotice":true,"body":"<h2>1. Information only — not advice</h2>\\n<p>Content on this website is general information. It is <strong>not</strong> legal, financial, tax or investment advice. Before making any decision, obtain independent advice from qualified legal and financial professionals.</p>\\n<h2>2. Independent verification is required</h2>\\n<ul>\\n<li>All property information — including ownership, title, areas, dimensions, approvals and documentation status — must be independently verified with the relevant land records and authorities before any payment or commitment.</li>\\n<li>A documentation status of “provided, not independently verified” means documents were supplied to us but have not been checked by an independent party.</li>\\n</ul>\\n<h2>3. Prices and availability</h2>\\n<p>Prices and availability change and are not guaranteed until confirmed in a written agreement. Listings marked “Demonstration” are illustrative and are not real offers.</p>\\n<h2>4. Maps, boundaries and geographical information</h2>\\n<ul>\\n<li>Maps, satellite views, plot layouts and boundaries are <strong>illustrative</strong> unless explicitly labelled as survey-provided or independently verified.</li>\\n<li>Locations, distances and travel information are based on open data (such as OpenStreetMap) and may be approximate.</li>\\n<li>Satellite imagery may be several years old and may not show current conditions.</li>\\n</ul>\\n<h2>5. Infrastructure and development projects</h2>\\n<p>References to planned or under-construction infrastructure and projects (for example special economic zones, roads, ports or industrial estates) are based on publicly available official sources at the date stated. Such projects may be delayed, changed or cancelled. They must <strong>not</strong> be treated as guaranteed outcomes or as guarantees of property value.</p>\\n<h2>6. No guaranteed returns</h2>\\n<p>Property values can fall as well as rise. Past performance, regional growth or proposed development does not guarantee future returns, rental income or capital appreciation.</p>\\n<h2>7. Your responsibility</h2>\\n<p>You are responsible for your own investment decisions and for carrying out appropriate due diligence, including legal checks on ownership and documentation.</p>\\n<h2>8. Contact</h2>\\n<p>Contact us using the details shown below and on our <a href=\\"/contact\\">Contact page</a>.</p>"}', CURRENT_TIMESTAMP(3), '{"eyebrow":"Legal","title":"Property & Investment Disclaimer","subheadline":"Property and land investment involves risk. Please read this disclaimer before relying on any information on this website.","effectiveDate":"2026-12-01","lastUpdated":"2026-12-01","draftNotice":true,"body":"<h2>1. Information only — not advice</h2>\\n<p>Content on this website is general information. It is <strong>not</strong> legal, financial, tax or investment advice. Before making any decision, obtain independent advice from qualified legal and financial professionals.</p>\\n<h2>2. Independent verification is required</h2>\\n<ul>\\n<li>All property information — including ownership, title, areas, dimensions, approvals and documentation status — must be independently verified with the relevant land records and authorities before any payment or commitment.</li>\\n<li>A documentation status of “provided, not independently verified” means documents were supplied to us but have not been checked by an independent party.</li>\\n</ul>\\n<h2>3. Prices and availability</h2>\\n<p>Prices and availability change and are not guaranteed until confirmed in a written agreement. Listings marked “Demonstration” are illustrative and are not real offers.</p>\\n<h2>4. Maps, boundaries and geographical information</h2>\\n<ul>\\n<li>Maps, satellite views, plot layouts and boundaries are <strong>illustrative</strong> unless explicitly labelled as survey-provided or independently verified.</li>\\n<li>Locations, distances and travel information are based on open data (such as OpenStreetMap) and may be approximate.</li>\\n<li>Satellite imagery may be several years old and may not show current conditions.</li>\\n</ul>\\n<h2>5. Infrastructure and development projects</h2>\\n<p>References to planned or under-construction infrastructure and projects (for example special economic zones, roads, ports or industrial estates) are based on publicly available official sources at the date stated. Such projects may be delayed, changed or cancelled. They must <strong>not</strong> be treated as guaranteed outcomes or as guarantees of property value.</p>\\n<h2>6. No guaranteed returns</h2>\\n<p>Property values can fall as well as rise. Past performance, regional growth or proposed development does not guarantee future returns, rental income or capital appreciation.</p>\\n<h2>7. Your responsibility</h2>\\n<p>You are responsible for your own investment decisions and for carrying out appropriate due diligence, including legal checks on ownership and documentation.</p>\\n<h2>8. Contact</h2>\\n<p>Contact us using the details shown below and on our <a href=\\"/contact\\">Contact page</a>.</p>"}', 1, 0, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `pages` (`id`, `slug`, `title`, `is_system`, `kind`, `footer_label`, `show_in_footer`, `footer_position`, `status`, `position`, `created_at`, `updated_at`) VALUES ('52222976-f495-5c0e-9810-b0bd14892976', 'cookie-policy', 'Cookie Policy', 0, 'policy', 'Cookie Policy', 1, 3, 'published', 103, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `page_sections` (`id`, `page_id`, `key`, `type`, `position`, `visible`, `content`, `published_at`, `draft_content`, `draft_visible`, `draft_position`, `dirty`, `draft_updated_at`, `created_at`, `updated_at`) VALUES ('e70dad9e-6a3c-5a05-95e8-f19e8df86688', '52222976-f495-5c0e-9810-b0bd14892976', 'policy', 'policy', 0, 1, '{"eyebrow":"Legal","title":"Cookie Policy","subheadline":"This policy lists the cookies and similar technologies this website actually uses.","effectiveDate":"2026-12-01","lastUpdated":"2026-12-01","draftNotice":true,"body":"<h2>1. Summary</h2>\\n<p>For visitors browsing the public website, <strong>we</strong> set no cookies. We do not use analytics, advertising, profiling or social-media tracking cookies. Embedded Google maps may set Google’s own cookies (see section 4).</p>\\n<h2>2. Browser storage used for all visitors</h2>\\n<ul>\\n<li><strong>gp-intro</strong> (session storage) — remembers that the introductory animation has already played during this visit, so it is not repeated on every page. It contains no personal information and is deleted when you close the browser tab.</li>\\n</ul>\\n<h2>3. Cookies used only by our staff</h2>\\n<p>These are set only for authorised staff who sign in to the administration area:</p>\\n<ul>\\n<li><strong>gp_session</strong> — keeps a staff member signed in securely. Strictly necessary; HTTP-only (not readable by scripts); expires after a period of inactivity or when the staff member signs out.</li>\\n<li><strong>__prerender_bypass</strong> — set only when a signed-in staff member previews unpublished content. Strictly necessary for that preview; ends with the browser session.</li>\\n</ul>\\n<h2>4. Third-party content</h2>\\n<p>Interactive maps are provided by Google Maps Platform (and, as a fallback, by OpenFreeMap, EOX and Amazon Web Services). These services receive standard request information such as your IP address. The map on our Contact page is embedded from google.com; Google may set or read its own cookies inside that embedded map under the <a href=\\"https://policies.google.com/technologies/cookies\\">Google cookie policy</a>. We do not control those cookies and do not receive information from them. If you follow a link to Google Maps, WhatsApp or another external website, that website’s own cookie policy applies.</p>\\n<h2>5. Managing cookies and storage</h2>\\n<p>You can clear or block cookies and site data in your browser settings. Blocking them will not affect the public website, although the introductory animation may play again.</p>\\n<h2>6. Changes</h2>\\n<p>If we add any new cookies or similar technologies (for example analytics), we will update this policy first and, where required, ask for your consent.</p>\\n<h2>7. Contact</h2>\\n<p>Contact us using the details shown below and on our <a href=\\"/contact\\">Contact page</a>.</p>"}', CURRENT_TIMESTAMP(3), '{"eyebrow":"Legal","title":"Cookie Policy","subheadline":"This policy lists the cookies and similar technologies this website actually uses.","effectiveDate":"2026-12-01","lastUpdated":"2026-12-01","draftNotice":true,"body":"<h2>1. Summary</h2>\\n<p>For visitors browsing the public website, <strong>we</strong> set no cookies. We do not use analytics, advertising, profiling or social-media tracking cookies. Embedded Google maps may set Google’s own cookies (see section 4).</p>\\n<h2>2. Browser storage used for all visitors</h2>\\n<ul>\\n<li><strong>gp-intro</strong> (session storage) — remembers that the introductory animation has already played during this visit, so it is not repeated on every page. It contains no personal information and is deleted when you close the browser tab.</li>\\n</ul>\\n<h2>3. Cookies used only by our staff</h2>\\n<p>These are set only for authorised staff who sign in to the administration area:</p>\\n<ul>\\n<li><strong>gp_session</strong> — keeps a staff member signed in securely. Strictly necessary; HTTP-only (not readable by scripts); expires after a period of inactivity or when the staff member signs out.</li>\\n<li><strong>__prerender_bypass</strong> — set only when a signed-in staff member previews unpublished content. Strictly necessary for that preview; ends with the browser session.</li>\\n</ul>\\n<h2>4. Third-party content</h2>\\n<p>Interactive maps are provided by Google Maps Platform (and, as a fallback, by OpenFreeMap, EOX and Amazon Web Services). These services receive standard request information such as your IP address. The map on our Contact page is embedded from google.com; Google may set or read its own cookies inside that embedded map under the <a href=\\"https://policies.google.com/technologies/cookies\\">Google cookie policy</a>. We do not control those cookies and do not receive information from them. If you follow a link to Google Maps, WhatsApp or another external website, that website’s own cookie policy applies.</p>\\n<h2>5. Managing cookies and storage</h2>\\n<p>You can clear or block cookies and site data in your browser settings. Blocking them will not affect the public website, although the introductory animation may play again.</p>\\n<h2>6. Changes</h2>\\n<p>If we add any new cookies or similar technologies (for example analytics), we will update this policy first and, where required, ask for your consent.</p>\\n<h2>7. Contact</h2>\\n<p>Contact us using the details shown below and on our <a href=\\"/contact\\">Contact page</a>.</p>"}', 1, 0, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `seo_metadata` (`id`, `entity_type`, `entity_key`, `title`, `description`, `updated_at`) VALUES ('44a3eb2a-8670-57bc-9a49-9fdbb9e28bfe', 'page', '', 'Beyond Land. Towards Opportunity.', 'Research-driven land investment and real estate advisory across the Gharo, Dhabeji and Thatta corridors of southern Sindh.', CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `seo_metadata` (`id`, `entity_type`, `entity_key`, `title`, `description`, `updated_at`) VALUES ('d3a23cd0-b09e-5e94-a563-0f28af6a650e', 'page', 'about', 'About', 'Gharo Properties is a research-driven land investment and advisory brand focused on the emerging corridors of southern Sindh.', CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `seo_metadata` (`id`, `entity_type`, `entity_key`, `title`, `description`, `updated_at`) VALUES ('0fa4ae4e-05c8-5699-97a6-fa31b6438975', 'page', 'properties', 'Properties', 'Industrial, commercial, agricultural and investment land along the Gharo, Dhabeji and Thatta corridor.', CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `seo_metadata` (`id`, `entity_type`, `entity_key`, `title`, `description`, `updated_at`) VALUES ('33c8845d-1be2-59d4-a756-832b19e800be', 'page', 'map', 'Map', 'Interactive geographical map of the Karachi – Port Qasim – Dhabeji – Gharo – Thatta corridor built from OpenStreetMap, Sentinel-2 and elevation data.', CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `seo_metadata` (`id`, `entity_type`, `entity_key`, `title`, `description`, `updated_at`) VALUES ('56f3f4e1-fe19-5a36-8be0-730ad742aa4e', 'page', 'rent', 'Rent', 'Industrial land, commercial plots, warehouses, open storage yards and agricultural leases along the Gharo corridor.', CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `seo_metadata` (`id`, `entity_type`, `entity_key`, `title`, `description`, `updated_at`) VALUES ('1029f1fc-dce3-5a2d-ae17-8f4bbd41aca4', 'page', 'services', 'Services', 'Land sales and transactions, marketing, documentation and transfer assistance, industrial and commercial land solutions, and development planning.', CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `seo_metadata` (`id`, `entity_type`, `entity_key`, `title`, `description`, `updated_at`) VALUES ('710cbd65-2896-5c47-8eaa-cae6c1f4fbf4', 'page', 'contact', 'Contact', 'Enquire about land, rentals, site visits or a consultation with Gharo Properties.', CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `seo_metadata` (`id`, `entity_type`, `entity_key`, `title`, `description`, `updated_at`) VALUES ('225eac13-d645-5724-8f75-9cf859e74f2b', 'page', 'privacy-policy', 'Privacy Policy', 'How Gharo Properties collects, uses, stores and protects personal information submitted through this website.', CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `seo_metadata` (`id`, `entity_type`, `entity_key`, `title`, `description`, `updated_at`) VALUES ('65903dc6-332f-52ae-87b0-afe7ddafd2ba', 'page', 'terms-and-conditions', 'Terms & Conditions', 'The terms that apply to using the Gharo Properties website, its property information, enquiries and site-visit requests.', CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `seo_metadata` (`id`, `entity_type`, `entity_key`, `title`, `description`, `updated_at`) VALUES ('55939f26-c00b-5971-ab05-d4ccf5f37c44', 'page', 'investment-disclaimer', 'Property & Investment Disclaimer', 'Important information about property data, maps, prices, development projects and investment risk on the Gharo Properties website.', CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `seo_metadata` (`id`, `entity_type`, `entity_key`, `title`, `description`, `updated_at`) VALUES ('75fde596-f03e-5b2a-a2c4-139567c2ecc1', 'page', 'cookie-policy', 'Cookie Policy', 'The cookies and browser storage the Gharo Properties website actually uses — no analytics or advertising cookies.', CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `services` (`id`, `slug`, `number`, `title`, `short`, `description`, `points`, `image`, `position`, `status`, `created_at`, `updated_at`) VALUES ('39cc367e-62e0-5d0c-87b5-8b6b121acb5b', 'land-sales-transactions', '01', 'Land Sales & Transactions', 'Supporting informed land acquisitions and property transactions.', 'From first enquiry to final handover, we structure each acquisition around location research, clear terms and a documented process.', '["Acquisition advisory","Site assessment visits","Negotiation support","Transaction coordination"]', '/images/aerial/gharo.webp', 0, 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `services` (`id`, `slug`, `number`, `title`, `short`, `description`, `points`, `image`, `position`, `status`, `created_at`, `updated_at`) VALUES ('90d00b3c-503e-51ea-9e0e-37e4b4b63cbd', 'land-marketing-sales', '02', 'Land Marketing & Sales', 'Strategic property positioning and targeted buyer engagement.', 'We position land for the right audience — presenting location, access and context with clarity rather than noise.', '["Property positioning","Buyer qualification","Listing presentation","Enquiry management"]', '/images/aerial/fields.webp', 1, 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `services` (`id`, `slug`, `number`, `title`, `short`, `description`, `points`, `image`, `position`, `status`, `created_at`, `updated_at`) VALUES ('5b1cbc4a-45ce-5c0e-bbd0-2d2a4af23a75', 'documentation-transfer', '03', 'Documentation & Transfer Assistance', 'Guidance throughout documentation, verification and transfer processes.', 'We help you understand the documents involved and coordinate with the relevant offices and licensed professionals at each step.', '["Document checklists","Record verification guidance","Transfer coordination","Referral to legal counsel"]', '/images/aerial/thatta.webp', 2, 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `services` (`id`, `slug`, `number`, `title`, `short`, `description`, `points`, `image`, `position`, `status`, `created_at`, `updated_at`) VALUES ('2f2931a7-3977-592f-8bcf-a4fab5bab82e', 'industrial-commercial-solutions', '04', 'Industrial & Commercial Land Solutions', 'Identifying locations aligned with business and industrial requirements.', 'We match operational requirements — access, frontage, utilities, workforce and logistics — to land along the corridor.', '["Requirement briefs","Shortlisting & site tours","Logistics context","Lease or purchase options"]', '/images/aerial/port-qasim.webp', 3, 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `services` (`id`, `slug`, `number`, `title`, `short`, `description`, `points`, `image`, `position`, `status`, `created_at`, `updated_at`) VALUES ('674839dc-5f4e-5a66-8ad0-de7ddf64e7a8', 'land-development-planning', '05', 'Land Development & Planning', 'Supporting the evaluation and planning of land development opportunities.', 'We help evaluate what a parcel could become, working alongside surveyors, planners and engineers you appoint.', '["Feasibility framing","Parcel planning input","Consultant coordination","Phasing considerations"]', '/images/aerial/dhabeji.webp', 4, 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `property_categories` (`id`, `label`, `position`) VALUES ('industrial', 'Industrial Land', 0) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `property_categories` (`id`, `label`, `position`) VALUES ('commercial', 'Commercial Land', 1) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `property_categories` (`id`, `label`, `position`) VALUES ('residential', 'Residential Land', 2) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `property_categories` (`id`, `label`, `position`) VALUES ('agricultural', 'Agricultural Land', 3) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `property_categories` (`id`, `label`, `position`) VALUES ('investment', 'Investment Land', 4) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `map_locations` (`id`, `name`, `short`, `kind`, `lat`, `lng`, `summary`, `facts`, `infrastructure`, `infra_status`, `precision`, `area_value`, `area_unit`, `area_scope`, `area_source_name`, `area_source_url`, `road_distance_km`, `road_distance_note`, `source_name`, `source_url`, `sources`, `verified_on`, `image_url`, `marker_size`, `visible`, `priority`, `featured`, `is_primary`, `category`, `heading`, `significance`, `relation`, `status`, `created_at`, `updated_at`) VALUES ('gharo', 'Gharo', 'Gharo', 'town', 24.7409, 67.581, 'A town in Mirpur Sakro taluka, District Thatta, on the N-5 National Highway at the head of Gharo Creek — between Karachi''s port-industrial east and Thatta.', '["On the N-5 National Highway between Karachi and Thatta","Taluka Mirpur Sakro, District Thatta, Sindh","At the head of Gharo Creek, an Indus-delta tidal channel","Gateway to the Gharo–Jhimpir wind corridor to the north-east"]', '["N-5 National Highway","Gharo Creek","Surrounding cultivated plains"]', 'existing', 'exact', NULL, NULL, NULL, NULL, NULL, NULL, '', 'OpenStreetMap', 'https://www.openstreetmap.org/node/296189903', '[]', '2026-11-26', '', 'lg', 1, 0, 1, 1, 'existing', '', '', '', 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `map_locations` (`id`, `name`, `short`, `kind`, `lat`, `lng`, `summary`, `facts`, `infrastructure`, `infra_status`, `precision`, `area_value`, `area_unit`, `area_scope`, `area_source_name`, `area_source_url`, `road_distance_km`, `road_distance_note`, `source_name`, `source_url`, `sources`, `verified_on`, `image_url`, `marker_size`, `visible`, `priority`, `featured`, `is_primary`, `category`, `heading`, `significance`, `relation`, `status`, `created_at`, `updated_at`) VALUES ('dhabeji', 'Dhabeji', 'Dhabeji', 'town', 24.8116, 67.4991, 'Settlement on the N-5 between Port Qasim and Gharo, with a station on the Karachi–Kotri railway line.', '["On the N-5 National Highway","Dhabeji railway station on the main line (OSM)","Area of the designated Dhabeji Special Economic Zone"]', '["N-5 National Highway","Railway (Main Line)"]', 'existing', 'exact', NULL, NULL, NULL, NULL, NULL, 11.2, 'Along the OpenStreetMap N-5 alignment, between highway points nearest each town centre', 'OpenStreetMap', 'https://www.openstreetmap.org/node/2775029953', '[]', '2026-11-26', '', 'md', 1, 1, 0, 0, 'existing', '', '', '', 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `map_locations` (`id`, `name`, `short`, `kind`, `lat`, `lng`, `summary`, `facts`, `infrastructure`, `infra_status`, `precision`, `area_value`, `area_unit`, `area_scope`, `area_source_name`, `area_source_url`, `road_distance_km`, `road_distance_note`, `source_name`, `source_url`, `sources`, `verified_on`, `image_url`, `marker_size`, `visible`, `priority`, `featured`, `is_primary`, `category`, `heading`, `significance`, `relation`, `status`, `created_at`, `updated_at`) VALUES ('dhabeji-sez', 'Dhabeji Special Economic Zone', 'Dhabeji SEZ', 'industrial', 24.8116, 67.4991, 'A CPEC priority Special Economic Zone in Thatta District, being developed on 1,530 acres. Its official boundary is not published in open map data, so the marker shows the Dhabeji locality only.', '["1,530 acres allotted by the Government of Sindh (project allocation, not the town''s area)","Groundbreaking held on 15 July 2023; development work in progress","SEZMC lists N-5 access at 0.5 km and Port Qasim at 22 km","Port Qasim access road and N-5 interchange are planned, not operational"]', '["N-5 National Highway (0.5 km, SEZMC)","Dhabeji Railway Station on ML-1 (9.5 km, SEZMC)","Port Qasim access road — planned"]', 'under-construction', 'approximate', 1530, 'acres', 'project', 'Sindh Economic Zones Management Co. — Dhabeji SEZ', 'https://sezmc.gos.pk/projects/dhabeji-sez/', NULL, '', 'Sindh Economic Zones Management Co. — Dhabeji SEZ', 'https://sezmc.gos.pk/projects/dhabeji-sez/', '[{"name":"Sindh Economic Zones Management Co. — Dhabeji SEZ","url":"https://sezmc.gos.pk/projects/dhabeji-sez/"},{"name":"CPEC Secretariat — Dhabeji SEZ","url":"https://cpec.gov.pk/project-details/54"},{"name":"Chief Minister Sindh — Dhabeji SEZ progress","url":"https://cm.sindh.gov.pk/news/cm-directs-investment-dept-to-expedite-dhabeji-special-economic-zone-uplift"}]', '2026-12-02', '', 'md', 1, 2, 0, 0, 'cpec', 'CPEC priority Special Economic Zone', 'One of the priority Special Economic Zones under the China-Pakistan Economic Corridor; Sindh signed a CPEC Phase II development MoU in January 2025.', 'Located at Dhabeji on the N-5, west of Gharo along the same corridor and ML-1 railway.', 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `map_locations` (`id`, `name`, `short`, `kind`, `lat`, `lng`, `summary`, `facts`, `infrastructure`, `infra_status`, `precision`, `area_value`, `area_unit`, `area_scope`, `area_source_name`, `area_source_url`, `road_distance_km`, `road_distance_note`, `source_name`, `source_url`, `sources`, `verified_on`, `image_url`, `marker_size`, `visible`, `priority`, `featured`, `is_primary`, `category`, `heading`, `significance`, `relation`, `status`, `created_at`, `updated_at`) VALUES ('port-qasim', 'Port Qasim', 'Port Qasim', 'port', 24.7696, 67.3315, 'Deep-water port east of Karachi, managed by Port Qasim Authority. Marker placed at the Qasim International Container Terminal.', '["Managed by Port Qasim Authority","Qasim International Container Terminal (OSM)","Surrounded by designated industrial zones"]', '["Container terminal","Bin Qasim industrial zones","N-5 connection"]', 'existing', 'exact', NULL, NULL, NULL, NULL, NULL, 28.8, 'Along the OpenStreetMap N-5 alignment, between highway points nearest each town centre (to the Port Qasim turn-off)', 'OpenStreetMap', 'https://www.openstreetmap.org/relation/15093659', '[]', '2026-11-26', '', 'md', 1, 1, 0, 0, 'existing', '', '', '', 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `map_locations` (`id`, `name`, `short`, `kind`, `lat`, `lng`, `summary`, `facts`, `infrastructure`, `infra_status`, `precision`, `area_value`, `area_unit`, `area_scope`, `area_source_name`, `area_source_url`, `road_distance_km`, `road_distance_note`, `source_name`, `source_url`, `sources`, `verified_on`, `image_url`, `marker_size`, `visible`, `priority`, `featured`, `is_primary`, `category`, `heading`, `significance`, `relation`, `status`, `created_at`, `updated_at`) VALUES ('karachi', 'Karachi', 'Karachi', 'city', 24.8597, 67.0308, 'Pakistan''s largest city and principal commercial centre — the western anchor of the N-5 corridor.', '["Provincial capital of Sindh","Western terminus of the N-5 National Highway","Southern terminus of the M-9 Motorway"]', '["Karachi Port","Port Qasim","Jinnah International Airport","N-5 / M-9"]', 'existing', 'exact', NULL, NULL, NULL, NULL, NULL, 44.7, 'Along the OpenStreetMap N-5 alignment, between highway points nearest each town centre (to Quaidabad, eastern Karachi)', 'OpenStreetMap', 'https://www.openstreetmap.org/way/719060401', '[]', '2026-11-26', '', 'md', 1, 1, 0, 0, 'existing', '', '', '', 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `map_locations` (`id`, `name`, `short`, `kind`, `lat`, `lng`, `summary`, `facts`, `infrastructure`, `infra_status`, `precision`, `area_value`, `area_unit`, `area_scope`, `area_source_name`, `area_source_url`, `road_distance_km`, `road_distance_note`, `source_name`, `source_url`, `sources`, `verified_on`, `image_url`, `marker_size`, `visible`, `priority`, `featured`, `is_primary`, `category`, `heading`, `significance`, `relation`, `status`, `created_at`, `updated_at`) VALUES ('thatta', 'Thatta', 'Thatta', 'city', 24.7469, 67.924, 'Historic city and headquarters of District Thatta — the eastern anchor of the corridor.', '["Headquarters of District Thatta","On the N-5 National Highway","Next to the Makli Necropolis (UNESCO World Heritage Site)"]', '["N-5 National Highway"]', 'existing', 'exact', NULL, NULL, NULL, NULL, NULL, 35.9, 'Along the OpenStreetMap N-5 alignment, between highway points nearest each town centre', 'OpenStreetMap', 'https://www.openstreetmap.org/node/290232392', '[]', '2026-11-26', '', 'md', 1, 1, 0, 0, 'existing', '', '', '', 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `map_locations` (`id`, `name`, `short`, `kind`, `lat`, `lng`, `summary`, `facts`, `infrastructure`, `infra_status`, `precision`, `area_value`, `area_unit`, `area_scope`, `area_source_name`, `area_source_url`, `road_distance_km`, `road_distance_note`, `source_name`, `source_url`, `sources`, `verified_on`, `image_url`, `marker_size`, `visible`, `priority`, `featured`, `is_primary`, `category`, `heading`, `significance`, `relation`, `status`, `created_at`, `updated_at`) VALUES ('gujjo', 'Gujjo', 'Gujjo', 'town', 24.7427, 67.7708, 'Roadside settlement on the N-5 between Gharo and Thatta (located from named facilities in OSM).', '["On the N-5 National Highway"]', '[]', 'existing', 'approximate', NULL, NULL, NULL, NULL, NULL, 19.8, 'Along the OpenStreetMap N-5 alignment, between highway points nearest each town centre', 'OpenStreetMap', 'https://www.openstreetmap.org/node/5218044271', '[]', '2026-11-26', '', 'md', 1, 3, 0, 0, 'existing', '', '', '', 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `map_locations` (`id`, `name`, `short`, `kind`, `lat`, `lng`, `summary`, `facts`, `infrastructure`, `infra_status`, `precision`, `area_value`, `area_unit`, `area_scope`, `area_source_name`, `area_source_url`, `road_distance_km`, `road_distance_note`, `source_name`, `source_url`, `sources`, `verified_on`, `image_url`, `marker_size`, `visible`, `priority`, `featured`, `is_primary`, `category`, `heading`, `significance`, `relation`, `status`, `created_at`, `updated_at`) VALUES ('gharo-creek', 'Gharo Creek', 'Gharo Creek', 'coastal', 24.7465, 67.5195, 'Tidal channel of the Indus-delta coastline, extending inland to Gharo.', '["Tidal channel mapped in OSM"]', '[]', 'existing', 'exact', NULL, NULL, NULL, NULL, NULL, NULL, '', 'OpenStreetMap', 'https://www.openstreetmap.org/relation/21668943', '[]', '2026-11-26', '', 'md', 1, 4, 0, 0, 'existing', '', '', '', 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `map_locations` (`id`, `name`, `short`, `kind`, `lat`, `lng`, `summary`, `facts`, `infrastructure`, `infra_status`, `precision`, `area_value`, `area_unit`, `area_scope`, `area_source_name`, `area_source_url`, `road_distance_km`, `road_distance_note`, `source_name`, `source_url`, `sources`, `verified_on`, `image_url`, `marker_size`, `visible`, `priority`, `featured`, `is_primary`, `category`, `heading`, `significance`, `relation`, `status`, `created_at`, `updated_at`) VALUES ('dhabeji-station', 'Dhabeji Railway Station', 'Dhabeji Stn', 'railway', 24.8128, 67.5012, 'Railway station at Dhabeji on the Karachi–Kotri main line.', '["Railway station mapped in OSM"]', '[]', 'existing', 'exact', NULL, NULL, NULL, NULL, NULL, NULL, '', 'OpenStreetMap', 'https://www.openstreetmap.org/node/2775029954', '[]', '2026-11-28', '', 'md', 1, 5, 0, 0, 'existing', '', '', '', 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `map_locations` (`id`, `name`, `short`, `kind`, `lat`, `lng`, `summary`, `facts`, `infrastructure`, `infra_status`, `precision`, `area_value`, `area_unit`, `area_scope`, `area_source_name`, `area_source_url`, `road_distance_km`, `road_distance_note`, `source_name`, `source_url`, `sources`, `verified_on`, `image_url`, `marker_size`, `visible`, `priority`, `featured`, `is_primary`, `category`, `heading`, `significance`, `relation`, `status`, `created_at`, `updated_at`) VALUES ('jhimpir-station', 'Jhimpir Railway Station', 'Jhimpir Stn', 'railway', 25.0251, 68.0133, 'Railway station at Jhimpir in the wind-energy cluster north-east of Gharo.', '["Railway station mapped in OSM"]', '[]', 'existing', 'exact', NULL, NULL, NULL, NULL, NULL, NULL, '', 'OpenStreetMap', 'https://www.openstreetmap.org/node/13306443774', '[]', '2026-11-28', '', 'md', 1, 6, 0, 0, 'existing', '', '', '', 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `map_locations` (`id`, `name`, `short`, `kind`, `lat`, `lng`, `summary`, `facts`, `infrastructure`, `infra_status`, `precision`, `area_value`, `area_unit`, `area_scope`, `area_source_name`, `area_source_url`, `road_distance_km`, `road_distance_note`, `source_name`, `source_url`, `sources`, `verified_on`, `image_url`, `marker_size`, `visible`, `priority`, `featured`, `is_primary`, `category`, `heading`, `significance`, `relation`, `status`, `created_at`, `updated_at`) VALUES ('steel-mills', 'Pakistan Steel Mills', 'Steel Mills', 'industrial', 24.8052, 67.3466, 'Large integrated steel complex adjoining Port Qasim.', '["Industrial land use mapped in OSM"]', '[]', 'existing', 'exact', NULL, NULL, NULL, NULL, NULL, NULL, '', 'OpenStreetMap', 'https://www.openstreetmap.org/way/349173781', '[]', '2026-11-26', '', 'md', 1, 4, 0, 0, 'existing', '', '', '', 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `map_locations` (`id`, `name`, `short`, `kind`, `lat`, `lng`, `summary`, `facts`, `infrastructure`, `infra_status`, `precision`, `area_value`, `area_unit`, `area_scope`, `area_source_name`, `area_source_url`, `road_distance_km`, `road_distance_note`, `source_name`, `source_url`, `sources`, `verified_on`, `image_url`, `marker_size`, `visible`, `priority`, `featured`, `is_primary`, `category`, `heading`, `significance`, `relation`, `status`, `created_at`, `updated_at`) VALUES ('bin-qasim-industrial', 'Bin Qasim Industrial Park', 'Bin Qasim IP', 'industrial', 24.8311, 67.3378, 'Industrial park within the Bin Qasim industrial belt.', '["Industrial land use mapped in OSM"]', '[]', 'existing', 'exact', NULL, NULL, NULL, NULL, NULL, NULL, '', 'OpenStreetMap', 'https://www.openstreetmap.org/way/1355651280', '[]', '2026-11-26', '', 'md', 1, 5, 0, 0, 'existing', '', '', '', 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `map_locations` (`id`, `name`, `short`, `kind`, `lat`, `lng`, `summary`, `facts`, `infrastructure`, `infra_status`, `precision`, `area_value`, `area_unit`, `area_scope`, `area_source_name`, `area_source_url`, `road_distance_km`, `road_distance_note`, `source_name`, `source_url`, `sources`, `verified_on`, `image_url`, `marker_size`, `visible`, `priority`, `featured`, `is_primary`, `category`, `heading`, `significance`, `relation`, `status`, `created_at`, `updated_at`) VALUES ('karachi-epz', 'Karachi Export Processing Zone', 'KEPZ', 'industrial', 24.8285, 67.2417, 'Established export processing zone in Landhi, east Karachi.', '["Administered by the Export Processing Zones Authority"]', '[]', 'existing', 'exact', NULL, NULL, NULL, NULL, NULL, NULL, '', 'OpenStreetMap', 'https://www.openstreetmap.org/relation/12184807', '[]', '2026-11-26', '', 'md', 1, 6, 0, 0, 'existing', '', '', '', 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `map_locations` (`id`, `name`, `short`, `kind`, `lat`, `lng`, `summary`, `facts`, `infrastructure`, `infra_status`, `precision`, `area_value`, `area_unit`, `area_scope`, `area_source_name`, `area_source_url`, `road_distance_km`, `road_distance_note`, `source_name`, `source_url`, `sources`, `verified_on`, `image_url`, `marker_size`, `visible`, `priority`, `featured`, `is_primary`, `category`, `heading`, `significance`, `relation`, `status`, `created_at`, `updated_at`) VALUES ('jinnah-airport', 'Jinnah International Airport', 'JIAP', 'airport', 24.9058, 67.1615, 'Karachi''s international airport, north of the N-5 alignment.', '["International passenger and cargo airport"]', '[]', 'existing', 'exact', NULL, NULL, NULL, NULL, NULL, NULL, '', 'OpenStreetMap', 'https://www.openstreetmap.org/way/435769885', '[]', '2026-11-26', '', 'md', 1, 6, 0, 0, 'existing', '', '', '', 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `map_locations` (`id`, `name`, `short`, `kind`, `lat`, `lng`, `summary`, `facts`, `infrastructure`, `infra_status`, `precision`, `area_value`, `area_unit`, `area_scope`, `area_source_name`, `area_source_url`, `road_distance_km`, `road_distance_note`, `source_name`, `source_url`, `sources`, `verified_on`, `image_url`, `marker_size`, `visible`, `priority`, `featured`, `is_primary`, `category`, `heading`, `significance`, `relation`, `status`, `created_at`, `updated_at`) VALUES ('makli', 'Makli', 'Makli', 'heritage', 24.7473, 67.8923, 'Home of the Makli Necropolis, a UNESCO World Heritage Site, beside the N-5 approaching Thatta.', '["Historical Monuments at Makli, Thatta — UNESCO World Heritage Site"]', '[]', 'existing', 'exact', NULL, NULL, NULL, NULL, NULL, NULL, '', 'OpenStreetMap', 'https://www.openstreetmap.org/node/767436872', '[]', '2026-11-26', '', 'md', 1, 5, 0, 0, 'existing', '', '', '', 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `map_locations` (`id`, `name`, `short`, `kind`, `lat`, `lng`, `summary`, `facts`, `infrastructure`, `infra_status`, `precision`, `area_value`, `area_unit`, `area_scope`, `area_source_name`, `area_source_url`, `road_distance_km`, `road_distance_note`, `source_name`, `source_url`, `sources`, `verified_on`, `image_url`, `marker_size`, `visible`, `priority`, `featured`, `is_primary`, `category`, `heading`, `significance`, `relation`, `status`, `created_at`, `updated_at`) VALUES ('mirpur-sakro', 'Mirpur Sakro', 'Mirpur Sakro', 'town', 24.5472, 67.6278, 'Taluka headquarters south of Gharo, towards the coastal belt.', '["Taluka headquarters, District Thatta"]', '[]', 'existing', 'exact', NULL, NULL, NULL, NULL, NULL, NULL, '', 'OpenStreetMap', 'https://www.openstreetmap.org/node/767407721', '[]', '2026-11-26', '', 'md', 1, 4, 0, 0, 'existing', '', '', '', 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `map_locations` (`id`, `name`, `short`, `kind`, `lat`, `lng`, `summary`, `facts`, `infrastructure`, `infra_status`, `precision`, `area_value`, `area_unit`, `area_scope`, `area_source_name`, `area_source_url`, `road_distance_km`, `road_distance_note`, `source_name`, `source_url`, `sources`, `verified_on`, `image_url`, `marker_size`, `visible`, `priority`, `featured`, `is_primary`, `category`, `heading`, `significance`, `relation`, `status`, `created_at`, `updated_at`) VALUES ('keti-bandar', 'Keti Bandar', 'Keti Bandar', 'coastal', 24.1439, 67.4511, 'Coastal town in the Indus delta, at the southern end of the Gharo–Keti Bandar coastal belt.', '["Taluka headquarters, District Thatta","Indus-delta coastline"]', '[]', 'existing', 'exact', NULL, NULL, NULL, NULL, NULL, NULL, '', 'OpenStreetMap', 'https://www.openstreetmap.org/node/765974222', '[]', '2026-11-26', '', 'md', 1, 4, 0, 0, 'existing', '', '', '', 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `map_locations` (`id`, `name`, `short`, `kind`, `lat`, `lng`, `summary`, `facts`, `infrastructure`, `infra_status`, `precision`, `area_value`, `area_unit`, `area_scope`, `area_source_name`, `area_source_url`, `road_distance_km`, `road_distance_note`, `source_name`, `source_url`, `sources`, `verified_on`, `image_url`, `marker_size`, `visible`, `priority`, `featured`, `is_primary`, `category`, `heading`, `significance`, `relation`, `status`, `created_at`, `updated_at`) VALUES ('jhimpir', 'Jhimpir', 'Jhimpir', 'energy', 25.0246, 68.0137, 'Town at the centre of the Jhimpir wind cluster, part of the Gharo–Jhimpir wind corridor.', '["Cluster of operational wind farms nearby","Railway station on the Karachi–Kotri line"]', '[]', 'existing', 'exact', NULL, NULL, NULL, NULL, NULL, NULL, '', 'OpenStreetMap', 'https://www.openstreetmap.org/node/8493317357', '[]', '2026-11-26', '', 'md', 1, 3, 0, 0, 'existing', '', '', '', 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `map_locations` (`id`, `name`, `short`, `kind`, `lat`, `lng`, `summary`, `facts`, `infrastructure`, `infra_status`, `precision`, `area_value`, `area_unit`, `area_scope`, `area_source_name`, `area_source_url`, `road_distance_km`, `road_distance_note`, `source_name`, `source_url`, `sources`, `verified_on`, `image_url`, `marker_size`, `visible`, `priority`, `featured`, `is_primary`, `category`, `heading`, `significance`, `relation`, `status`, `created_at`, `updated_at`) VALUES ('three-gorges-wind', 'Three Gorges First Wind Farm', 'Wind Farm', 'energy', 25.0804, 67.9417, 'Operational wind farm in the Jhimpir area, mapped in OpenStreetMap.', '["Wind energy facility (OSM industrial land use)"]', '[]', 'existing', 'exact', NULL, NULL, NULL, NULL, NULL, NULL, '', 'OpenStreetMap', 'https://www.openstreetmap.org/way/595231005', '[]', '2026-11-26', '', 'md', 1, 5, 0, 0, 'existing', '', '', '', 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `map_locations` (`id`, `name`, `short`, `kind`, `lat`, `lng`, `summary`, `facts`, `infrastructure`, `infra_status`, `precision`, `area_value`, `area_unit`, `area_scope`, `area_source_name`, `area_source_url`, `road_distance_km`, `road_distance_note`, `source_name`, `source_url`, `sources`, `verified_on`, `image_url`, `marker_size`, `visible`, `priority`, `featured`, `is_primary`, `category`, `heading`, `significance`, `relation`, `status`, `created_at`, `updated_at`) VALUES ('n5', 'N-5 National Highway', 'N-5', 'highway', 24.84853, 67.42881, 'National Highway linking Karachi with Thatta (and beyond to Hyderabad) — the spine of the corridor through Gharo.', '["Existing national highway, mapped as OSM relation 3329631","Passes Port Qasim, Dhabeji, Gharo, Gujjo and Thatta"]', '[]', 'existing', 'exact', NULL, NULL, NULL, NULL, NULL, NULL, '', 'OpenStreetMap', 'https://www.openstreetmap.org/relation/3329631', '[]', '2026-11-26', '', 'md', 1, 3, 0, 0, 'existing', '', '', '', 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `map_locations` (`id`, `name`, `short`, `kind`, `lat`, `lng`, `summary`, `facts`, `infrastructure`, `infra_status`, `precision`, `area_value`, `area_unit`, `area_scope`, `area_source_name`, `area_source_url`, `road_distance_km`, `road_distance_note`, `source_name`, `source_url`, `sources`, `verified_on`, `image_url`, `marker_size`, `visible`, `priority`, `featured`, `is_primary`, `category`, `heading`, `significance`, `relation`, `status`, `created_at`, `updated_at`) VALUES ('m9', 'M-9 Motorway', 'M-9', 'highway', 24.97666, 67.25331, 'Karachi–Hyderabad Motorway, north of the corridor — regional context.', '["Existing motorway, mapped as OSM relation 15747053"]', '[]', 'existing', 'exact', NULL, NULL, NULL, NULL, NULL, NULL, '', 'OpenStreetMap', 'https://www.openstreetmap.org/relation/15747053', '[]', '2026-11-26', '', 'md', 1, 6, 0, 0, 'existing', '', '', '', 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `map_locations` (`id`, `name`, `short`, `kind`, `lat`, `lng`, `summary`, `facts`, `infrastructure`, `infra_status`, `precision`, `area_value`, `area_unit`, `area_scope`, `area_source_name`, `area_source_url`, `road_distance_km`, `road_distance_note`, `source_name`, `source_url`, `sources`, `verified_on`, `image_url`, `marker_size`, `visible`, `priority`, `featured`, `is_primary`, `category`, `heading`, `significance`, `relation`, `status`, `created_at`, `updated_at`) VALUES ('steel-town', 'Steel Town', 'Steel Town', 'town', 24.8692, 67.33812, 'Residential township built for Pakistan Steel Mills, north of the steel complex at Bin Qasim.', '["Place mapped in OSM (node 5339148390)"]', '[]', 'existing', 'exact', NULL, NULL, NULL, NULL, NULL, NULL, '', 'OpenStreetMap', 'https://www.openstreetmap.org/node/5339148390', '[]', '2026-12-02', '', 'md', 1, 7, 0, 0, 'supporting', '', '', '', 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `map_locations` (`id`, `name`, `short`, `kind`, `lat`, `lng`, `summary`, `facts`, `infrastructure`, `infra_status`, `precision`, `area_value`, `area_unit`, `area_scope`, `area_source_name`, `area_source_url`, `road_distance_km`, `road_distance_note`, `source_name`, `source_url`, `sources`, `verified_on`, `image_url`, `marker_size`, `visible`, `priority`, `featured`, `is_primary`, `category`, `heading`, `significance`, `relation`, `status`, `created_at`, `updated_at`) VALUES ('banbhore', 'Banbhore', 'Banbhore', 'heritage', 24.75217, 67.52173, 'Archaeological site of the ancient port city of Banbhore on Gharo Creek, with remains of one of the earliest mosques in South Asia.', '["Fort and early mosque site mapped in OSM (node 8376424890)"]', '[]', 'existing', 'exact', NULL, NULL, NULL, NULL, NULL, NULL, '', 'OpenStreetMap', 'https://www.openstreetmap.org/node/8376424890', '[]', '2026-12-02', '', 'md', 1, 6, 0, 0, 'supporting', '', '', '', 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `map_locations` (`id`, `name`, `short`, `kind`, `lat`, `lng`, `summary`, `facts`, `infrastructure`, `infra_status`, `precision`, `area_value`, `area_unit`, `area_scope`, `area_source_name`, `area_source_url`, `road_distance_km`, `road_distance_note`, `source_name`, `source_url`, `sources`, `verified_on`, `image_url`, `marker_size`, `visible`, `priority`, `featured`, `is_primary`, `category`, `heading`, `significance`, `relation`, `status`, `created_at`, `updated_at`) VALUES ('gharo-station', 'Gharo Railway Station', 'Gharo Stn', 'railway', 24.7909, 67.55538, 'Railway station on the existing ML-1 main line (Karachi–Kotri section) serving Gharo.', '["Railway station mapped in OSM (node 13368860471)"]', '[]', 'existing', 'exact', NULL, NULL, NULL, NULL, NULL, NULL, '', 'OpenStreetMap', 'https://www.openstreetmap.org/node/13368860471', '[]', '2026-12-02', '', 'md', 1, 6, 0, 0, 'existing', '', '', 'Gharo''s own station on the ML-1 main line.', 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `map_routes` (`id`, `ref`, `name`, `infra_status`, `category`, `mode`, `source_url`, `verified_on`, `lines`, `visible`, `status`, `created_at`, `updated_at`) VALUES ('n5', 'N-5', 'N-5 National Highway', 'existing', 'existing', 'road', 'https://www.openstreetmap.org/relation/3329631', '2026-11-27', '[[[67.43053,24.84598],[67.42999,24.84757],[67.42881,24.84853],[67.37981,24.8678],[67.37757,24.86834],[67.37324,24.86813],[67.34258,24.85888],[67.32491,24.86157]],[[67.20318,24.86716],[67.20556,24.86344]],[[67.30037,24.8663],[67.30444,24.86714],[67.30809,24.86599]],[[67.20313,24.8671],[67.20211,24.86828],[67.19064,24.87748]],[[67.20549,24.86341],[67.20313,24.8671]],[[67.17304,24.88496],[67.17666,24.88441],[67.17961,24.88321]],[[67.50293,24.81057],[67.4956,24.81441]],[[67.44232,24.83824],[67.44906,24.83745]],[[67.17886,24.88339],[67.17653,24.88434],[67.17304,24.88487]],[[67.19071,24.87753],[67.20239,24.86815],[67.20318,24.86716]],[[67.47886,24.82313],[67.46613,24.82972]],[[67.48818,24.81827],[67.48642,24.81917]],[[67.4813,24.82199],[67.48579,24.81962]],[[67.47587,24.82479],[67.47893,24.82322]],[[67.44904,24.83734],[67.44225,24.83814]],[[67.46623,24.82978],[67.47587,24.82479]],[[67.48676,24.81911],[67.48823,24.81835]],[[67.51546,24.80029],[67.52777,24.78884]],[[67.49565,24.8145],[67.50387,24.81021],[67.51546,24.80029]],[[67.51535,24.80022],[67.50768,24.80692]],[[67.50768,24.80692],[67.50293,24.81057]],[[67.52771,24.78871],[67.51806,24.7977]],[[67.51806,24.7977],[67.51535,24.80022]],[[67.52777,24.78884],[67.53616,24.7811]],[[67.536,24.78107],[67.52771,24.78871]],[[67.76463,24.74019],[67.77061,24.74272],[67.77225,24.74298],[67.79428,24.74316],[67.79961,24.74218],[67.8058,24.74209]],[[67.95739,24.79256],[67.95782,24.79287]],[[67.99215,24.82728],[68.02254,24.85754],[68.02466,24.86161],[68.02587,24.86295],[68.03204,24.86759],[68.03398,24.87018],[68.04565,24.87752],[68.05007,24.87948],[68.05281,24.87993],[68.05358,24.8804],[68.05431,24.88311],[68.05835,24.89104],[68.05997,24.89333],[68.06248,24.89496],[68.06699,24.90108],[68.0713,24.9094],[68.07407,24.91236],[68.07395,24.91452],[68.07424,24.91516],[68.08799,24.91432],[68.09531,24.92281],[68.0976,24.92407],[68.10215,24.92752],[68.10601,24.93312],[68.11897,24.96476],[68.13158,24.98125],[68.13863,24.98609],[68.14623,24.99474],[68.15123,24.9966],[68.1591,24.99682],[68.1676,25.00023],[68.16968,25.00301],[68.18705,25.01383],[68.18996,25.01619],[68.19026,25.01919],[68.19325,25.02212],[68.19976,25.02375]],[[67.29273,24.8643],[67.25845,24.85591]],[[67.20556,24.86344],[67.20891,24.8583]],[[67.30157,24.86643],[67.30089,24.86627]],[[67.19064,24.87748],[67.18714,24.87954]],[[67.18718,24.87959],[67.19071,24.87753]],[[67.17961,24.88321],[67.18231,24.88222],[67.18718,24.87959]],[[67.18714,24.87954],[67.18223,24.88213],[67.17886,24.88339]],[[67.21471,24.85482],[67.21278,24.85499],[67.21105,24.85566],[67.20878,24.85826]],[[67.21516,24.85494],[67.23036,24.85491],[67.23989,24.85415],[67.24345,24.85435],[67.24885,24.8532],[67.25403,24.85504],[67.2927,24.86442]],[[67.20878,24.85826],[67.20549,24.86341]],[[67.20891,24.8583],[67.21113,24.85575],[67.2127,24.85509],[67.21474,24.85489]],[[67.21518,24.8548],[67.21471,24.85482]],[[67.21474,24.85489],[67.21516,24.85494]],[[67.22674,24.85475],[67.21518,24.8548]],[[67.23163,24.85474],[67.22674,24.85475]],[[67.25845,24.85591],[67.25388,24.85491],[67.24843,24.85306],[67.24361,24.85423],[67.23969,24.85406],[67.23163,24.85474]],[[67.30017,24.86605],[67.29948,24.86593]],[[67.30037,24.8663],[67.30037,24.8663]],[[67.30089,24.86627],[67.30043,24.86616]],[[67.3249,24.86176],[67.34276,24.85904],[67.37182,24.86786],[67.37602,24.86857],[67.38023,24.86779],[67.39979,24.85993]],[[67.30804,24.86588],[67.30447,24.86703],[67.30157,24.86643]],[[67.29643,24.86519],[67.29273,24.8643]],[[67.29948,24.86593],[67.29643,24.86519]],[[67.29763,24.86561],[67.3001,24.86622]],[[67.2927,24.86442],[67.29763,24.86561]],[[67.43065,24.84503],[67.43102,24.84248],[67.43271,24.84019],[67.43471,24.83915],[67.43852,24.83865]],[[67.43064,24.84597],[67.43065,24.84503]],[[67.43054,24.84502],[67.43053,24.84598]],[[67.43849,24.83855],[67.43439,24.8391],[67.43256,24.84013],[67.43078,24.84286],[67.43054,24.84502]],[[67.59321,24.74039],[67.59157,24.74054]],[[67.59157,24.74054],[67.58329,24.74132],[67.58144,24.74192],[67.57167,24.7485],[67.5545,24.76364],[67.536,24.78107]],[[67.53616,24.7811],[67.55453,24.76379],[67.57229,24.74818],[67.5822,24.74171],[67.59131,24.74074]],[[67.59131,24.74074],[67.59333,24.74056]],[[67.59333,24.74056],[67.59596,24.7395],[67.60508,24.73043],[67.60677,24.72971],[67.60912,24.72955],[67.69195,24.73292],[67.70346,24.73596],[67.74117,24.73946],[67.75919,24.73963],[67.76343,24.74008]],[[67.76332,24.73995],[67.75893,24.73951],[67.74247,24.73944],[67.70296,24.73582],[67.69202,24.73281],[67.60841,24.7294],[67.60615,24.7298],[67.60456,24.73066],[67.59583,24.73944],[67.59321,24.74039]],[[67.87526,24.7446],[67.89018,24.74372],[67.89897,24.75084]],[[67.87498,24.74466],[67.87526,24.7446]],[[67.89992,24.75165],[67.90079,24.75218],[67.90197,24.75214],[67.9059,24.74984],[67.90715,24.74955]],[[67.89897,24.75084],[67.89992,24.75165]],[[67.90735,24.74952],[67.9142,24.74868],[67.91804,24.75083],[67.92441,24.75148],[67.92549,24.75189]],[[67.90715,24.74955],[67.90735,24.74952]],[[67.95739,24.79256],[67.93805,24.76782]],[[67.87491,24.74455],[67.85801,24.74523],[67.83922,24.74353],[67.81694,24.74209],[67.80608,24.74196]],[[67.46572,24.82994],[67.45231,24.83683]],[[67.46613,24.82972],[67.46572,24.82994]],[[67.46579,24.83002],[67.46623,24.82978]],[[67.45234,24.83696],[67.46579,24.83002]],[[67.48574,24.81952],[67.48125,24.82188]],[[67.48642,24.81917],[67.48574,24.81952]],[[67.48649,24.81925],[67.48676,24.81911]],[[67.48579,24.81962],[67.48649,24.81925]],[[67.49522,24.81471],[67.49565,24.8145]],[[67.4913,24.81675],[67.49522,24.81471]],[[67.4956,24.81441],[67.49518,24.81463]],[[67.49518,24.81463],[67.49126,24.81665]],[[67.48823,24.81835],[67.48838,24.81828]],[[67.48838,24.81828],[67.4913,24.81675]],[[67.48833,24.8182],[67.48818,24.81827]],[[67.49126,24.81665],[67.48833,24.8182]],[[67.43852,24.83865],[67.43926,24.83858]],[[67.43926,24.83858],[67.44232,24.83824]],[[67.43918,24.83847],[67.43849,24.83855]],[[67.44225,24.83814],[67.43918,24.83847]],[[67.32451,24.86162],[67.31635,24.8631],[67.30804,24.86588]],[[67.30809,24.86599],[67.31661,24.86313],[67.32458,24.8618]],[[67.76424,24.74014],[67.76463,24.74019]],[[67.76424,24.74004],[67.76382,24.73999]],[[67.76382,24.73999],[67.76332,24.73995]],[[67.76343,24.74008],[67.76385,24.74011]],[[67.76385,24.74011],[67.76424,24.74014]],[[67.76453,24.74006],[67.76424,24.74004]],[[67.99117,24.82623],[67.99215,24.82728]],[[67.95782,24.79287],[67.99117,24.82623]],[[67.93682,24.76619],[67.93664,24.76595]],[[67.9352,24.76416],[67.92549,24.75189]],[[67.47912,24.82312],[67.4813,24.82199]],[[67.47893,24.82322],[67.47912,24.82312]],[[67.47906,24.82303],[67.47886,24.82313]],[[67.48125,24.82188],[67.47906,24.82303]],[[67.44927,24.83743],[67.45234,24.83696]],[[67.44906,24.83745],[67.44927,24.83743]],[[67.44926,24.83732],[67.44904,24.83734]],[[67.45231,24.83683],[67.44926,24.83732]],[[67.80608,24.74196],[67.80579,24.74197]],[[67.80579,24.74197],[67.79928,24.74211],[67.79479,24.74302],[67.77274,24.74292],[67.77062,24.74258],[67.76453,24.74006]],[[67.8058,24.74209],[67.80611,24.74208]],[[67.80611,24.74208],[67.81283,24.74199],[67.82236,24.74253],[67.85878,24.74538],[67.87498,24.74466]],[[67.93664,24.76595],[67.9352,24.76416]],[[67.93805,24.76782],[67.93682,24.76619]],[[67.41099,24.85558],[67.416,24.85362]],[[67.416,24.85362],[67.42926,24.84843],[67.43027,24.84737],[67.43064,24.84597]],[[67.40137,24.85931],[67.41099,24.85558]],[[67.39979,24.85993],[67.40137,24.85931]]]', 1, 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `map_routes` (`id`, `ref`, `name`, `infra_status`, `category`, `mode`, `source_url`, `verified_on`, `lines`, `visible`, `status`, `created_at`, `updated_at`) VALUES ('m9', 'M-9', 'Karachi–Hyderabad Motorway', 'existing', 'supporting', 'motorway', 'https://www.openstreetmap.org/relation/15747053', '2026-11-27', '[[[67.23312,24.98195],[67.25331,24.97666],[67.26252,24.97619]],[[67.12119,24.97646],[67.12154,24.97683]],[[67.12165,24.97672],[67.12128,24.97636]],[[67.27626,24.97807],[67.30465,24.98799]],[[67.30465,24.98799],[67.32046,24.99351]],[[67.21636,24.98424],[67.14215,24.99502],[67.1396,24.99443],[67.13765,24.99324],[67.12165,24.97672]],[[67.0874,24.94615],[67.10771,24.96249],[67.11905,24.97423]],[[67.26252,24.97603],[67.25247,24.97665],[67.23306,24.9818]],[[67.26252,24.97619],[67.26369,24.97616]],[[67.26369,24.97599],[67.26252,24.97603]],[[67.26369,24.97616],[67.27041,24.97619],[67.27626,24.97807]],[[67.30473,24.9879],[67.27184,24.97637],[67.26879,24.97586],[67.26369,24.97599]],[[67.5016,25.06963],[67.46234,25.04626],[67.44125,25.04116],[67.43265,25.03685],[67.41207,25.03176]],[[67.50154,25.06974],[67.50202,25.07004]],[[67.50211,25.06994],[67.5016,25.06963]],[[67.50202,25.07004],[67.51794,25.07958],[67.52169,25.08104],[67.52546,25.0813],[67.56231,25.08096],[67.56604,25.08185],[67.67224,25.16117],[67.67434,25.16232],[67.67868,25.16327],[67.72242,25.16592],[67.72662,25.16547],[67.75289,25.16029]],[[67.37461,25.0222],[67.37128,25.02132],[67.36838,25.01954],[67.35728,25.00762],[67.35414,25.00531],[67.32186,24.99388]],[[67.37574,25.02249],[67.37461,25.0222]],[[67.37576,25.02263],[67.40909,25.0311]],[[67.37455,25.02232],[67.37576,25.02263]],[[67.40909,25.0311],[67.41207,25.03187]],[[67.40912,25.03098],[67.37574,25.02249]],[[67.41207,25.03176],[67.40912,25.03098]],[[67.41207,25.03187],[67.43303,25.03712],[67.44121,25.04131],[67.46226,25.04637],[67.50154,25.06974]],[[67.75286,25.16013],[67.72322,25.16577],[67.67868,25.16313],[67.67523,25.16246],[67.67141,25.16034],[67.56614,25.08173],[67.56401,25.08098],[67.56198,25.08079],[67.52431,25.08118],[67.52175,25.08089],[67.5189,25.07992],[67.50211,25.06994]],[[67.75289,25.16029],[67.75441,25.15999]],[[67.75441,25.15999],[67.75666,25.15957],[67.75981,25.15979],[67.77443,25.16403],[67.7776,25.16527],[67.78211,25.16835]],[[67.75436,25.15983],[67.75286,25.16013]],[[67.78211,25.16835],[67.78288,25.16891]],[[67.78288,25.16891],[67.79037,25.17429],[67.79401,25.176],[67.87851,25.19985]],[[67.78294,25.16882],[67.7822,25.16829]],[[67.7822,25.16829],[67.77841,25.16555],[67.77455,25.16389],[67.75987,25.15963],[67.75667,25.15943],[67.75436,25.15983]],[[67.87849,25.19966],[67.79405,25.1759],[67.79044,25.17421],[67.78294,25.16882]],[[67.12154,24.97683],[67.13752,24.99336],[67.13976,24.99466],[67.1419,24.99512],[67.21642,24.98452]],[[67.11914,24.97413],[67.1069,24.96159],[67.08751,24.94603]],[[67.32046,24.99351],[67.32181,24.99398]],[[67.32181,24.99398],[67.35366,25.00519],[67.35691,25.00742],[67.36878,25.02005],[67.37099,25.02133],[67.37455,25.02232]],[[67.32051,24.99341],[67.30473,24.9879]],[[67.32186,24.99388],[67.32051,24.99341]],[[67.23306,24.9818],[67.21636,24.98424]],[[67.21642,24.98452],[67.22772,24.98309],[67.23312,24.98195]],[[67.12128,24.97636],[67.11914,24.97413]],[[67.11905,24.97423],[67.12119,24.97646]]]', 1, 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `map_routes` (`id`, `ref`, `name`, `infra_status`, `category`, `mode`, `summary`, `animated`, `anim_ms`, `source_url`, `verified_on`, `lines`, `visible`, `status`, `created_at`, `updated_at`) VALUES ('ml1', 'ML-1', 'ML-1 Main Line (Karachi–Kotri section)', 'existing', 'existing', 'rail', 'Existing Pakistan Railways main line through Bin Qasim, Gharo, Dhabeji and Jhimpir. Its upgrade (ML-1) is a proposed CPEC project; the line shown is the existing alignment.', 1, 2600, 'https://www.openstreetmap.org/ (railway=rail, usage=main, operator Pakistan Railways)', '2026-12-02', '[[[67.04436,24.8453],[67.11434,24.88247],[67.11979,24.88475],[67.12556,24.88612],[67.13075,24.88657],[67.17099,24.8848],[67.17864,24.88315],[67.18694,24.87931],[67.19473,24.87246],[67.19855,24.86773],[67.20543,24.85702],[67.21051,24.85172],[67.21891,24.8466],[67.22917,24.84382],[67.46173,24.84544],[67.46959,24.84457],[67.47825,24.84142],[67.48485,24.83707],[67.49099,24.83006],[67.49541,24.82034],[67.49893,24.81499],[67.50342,24.81109],[67.51484,24.80322],[67.52324,24.79987],[67.56255,24.78837],[67.57315,24.78677],[67.58224,24.78744],[67.59127,24.79051],[67.60353,24.79878],[67.61538,24.80259],[67.62445,24.80738],[67.63136,24.80897],[67.64502,24.80897],[67.65005,24.81077],[67.65441,24.81381],[67.65641,24.81608],[67.66268,24.82785],[67.66582,24.83069],[67.67006,24.83285],[67.70263,24.84064],[67.75939,24.85002],[67.76511,24.85184],[67.77769,24.85759],[67.82939,24.87074],[67.83597,24.87369],[67.84119,24.8779],[67.86597,24.90701],[67.89705,24.93028],[67.91899,24.95563],[67.93091,24.96557],[67.93581,24.96874],[67.94192,24.97122],[67.99281,24.98357],[67.99648,24.98564],[68.00697,24.99457],[68.01006,24.99824],[68.01156,25.00215],[68.01368,25.03054],[68.0158,25.03574],[68.02872,25.05327],[68.03267,25.05718],[68.05955,25.07184]],[[67.04472,24.84554],[67.11524,24.88297],[67.12236,24.88553],[67.12953,24.88656],[67.17103,24.88485],[67.17754,24.88354],[67.18197,24.88193],[67.18698,24.87935],[67.1943,24.87304],[67.19851,24.86785],[67.20612,24.85622],[67.20895,24.85321]],[[67.01811,24.91545],[67.01294,24.91368],[66.96736,24.87896],[66.96667,24.87772],[66.96692,24.87602],[66.97071,24.87364]],[[68.06115,25.07268],[68.09101,25.08845],[68.09537,25.09236],[68.10823,25.11887],[68.12853,25.18097],[68.13098,25.18473],[68.13385,25.18709],[68.15223,25.19843],[68.15704,25.20308],[68.16072,25.20815],[68.20217,25.28671],[68.20362,25.29189],[68.20323,25.30131]],[[68.2032,25.3013],[68.20358,25.29189],[68.20202,25.28643],[68.16132,25.20933],[68.15769,25.20394],[68.15219,25.19846],[68.13384,25.18713],[68.13092,25.18477],[68.12923,25.18243],[68.10671,25.11545],[68.09533,25.0924],[68.09098,25.08849],[68.08342,25.08447]],[[67.37635,24.84634],[67.36563,24.84617],[67.36249,24.84351],[67.36073,24.84295],[67.35617,24.84412],[67.32028,24.84385],[67.31754,24.84297],[67.31571,24.84115],[67.315,24.83842],[67.31685,24.81022],[67.34273,24.78773],[67.34466,24.7843],[67.34459,24.78174],[67.34343,24.7796],[67.33336,24.77176],[67.34346,24.77956],[67.34469,24.78197],[67.34469,24.78432],[67.34277,24.78776],[67.31693,24.81026],[67.31505,24.83873],[67.31641,24.84189],[67.31935,24.84358],[67.33648,24.84389]],[[67.23504,24.84362],[67.46639,24.84516],[67.47125,24.84421],[67.47699,24.84212],[67.48543,24.83663],[67.49107,24.83008],[67.49546,24.82034],[67.49861,24.81543],[67.5069,24.80865]],[[67.33663,24.8439],[67.35646,24.84402],[67.36073,24.84287],[67.36254,24.84344],[67.36581,24.84611],[67.37726,24.84641]],[[67.33584,24.84393],[67.35647,24.84407],[67.36073,24.84291],[67.36251,24.84348],[67.36564,24.84612],[67.37716,24.84644]],[[67.77958,24.85817],[67.77423,24.85643],[67.76511,24.85189],[67.75939,24.85006],[67.7026,24.8407],[67.67104,24.83323],[67.66662,24.83129],[67.66386,24.82917],[67.66129,24.82603],[67.65965,24.82269]]]', 1, 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `map_zones` (`id`, `name`, `kind`, `infra_status`, `category`, `source_url`, `rings`, `centroid`, `visible`, `status`, `created_at`, `updated_at`) VALUES ('bin-qasim-industrial-park', 'Bin Qasim Industrial Park', 'industrial', 'existing', 'existing', 'https://www.openstreetmap.org/way/1355651280', '[[[67.32922,24.84246],[67.32922,24.84246]]]', '[67.32922,24.84246]', 1, 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `map_zones` (`id`, `name`, `kind`, `infra_status`, `category`, `source_url`, `rings`, `centroid`, `visible`, `status`, `created_at`, `updated_at`) VALUES ('pakistan-steel-mills', 'Pakistan Steel Mills', 'industrial', 'existing', 'existing', 'https://www.openstreetmap.org/way/349173781', '[[[67.34311,24.81178],[67.34311,24.81178]]]', '[67.34311,24.81178]', 1, 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `map_zones` (`id`, `name`, `kind`, `infra_status`, `category`, `source_url`, `rings`, `centroid`, `visible`, `status`, `created_at`, `updated_at`) VALUES ('karachi-epz', 'Karachi Export Processing Zone', 'industrial', 'existing', 'existing', 'https://www.openstreetmap.org/relation/12184807', '[[[67.23255,24.82727],[67.23255,24.82727]]]', '[67.23255,24.82727]', 1, 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `map_zones` (`id`, `name`, `kind`, `infra_status`, `category`, `source_url`, `rings`, `centroid`, `visible`, `status`, `created_at`, `updated_at`) VALUES ('nwiz-port-qasim', 'North Western Industrial Zone, Port Qasim', 'industrial', 'existing', 'existing', 'https://www.openstreetmap.org/way/521722596', '[[[67.32285,24.84429],[67.32285,24.84429]]]', '[67.32285,24.84429]', 1, 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `map_zones` (`id`, `name`, `kind`, `infra_status`, `category`, `source_url`, `rings`, `centroid`, `visible`, `status`, `created_at`, `updated_at`) VALUES ('qict', 'Qasim International Container Terminal', 'port', 'existing', 'existing', 'https://www.openstreetmap.org/relation/15093659', '[[[67.33727,24.77491],[67.33727,24.77491]]]', '[67.33727,24.77491]', 1, 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `map_zones` (`id`, `name`, `kind`, `infra_status`, `category`, `source_url`, `rings`, `centroid`, `visible`, `status`, `created_at`, `updated_at`) VALUES ('port-qasim-coal-power', 'Port Qasim Coal Power Plant', 'energy', 'existing', 'cpec', 'https://www.openstreetmap.org/way/452185211', '[[[67.36779,24.77988],[67.36779,24.77988]]]', '[67.36779,24.77988]', 1, 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `map_zones` (`id`, `name`, `kind`, `infra_status`, `category`, `source_url`, `rings`, `centroid`, `visible`, `status`, `created_at`, `updated_at`) VALUES ('bin-qasim-power', 'Bin Qasim Power Plant', 'energy', 'existing', 'existing', 'https://www.openstreetmap.org/way/245063536', '[[[67.3547,24.78708],[67.3547,24.78708]]]', '[67.3547,24.78708]', 1, 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `map_zones` (`id`, `name`, `kind`, `infra_status`, `category`, `source_url`, `rings`, `centroid`, `visible`, `status`, `created_at`, `updated_at`) VALUES ('three-gorges-wind', 'Three Gorges First Wind Farm', 'wind', 'existing', 'existing', 'https://www.openstreetmap.org/way/595231005', '[[[67.94392,25.07937],[67.94392,25.07937]]]', '[67.94392,25.07937]', 1, 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `map_zones` (`id`, `name`, `kind`, `infra_status`, `category`, `source_url`, `rings`, `centroid`, `visible`, `status`, `created_at`, `updated_at`) VALUES ('makli-necropolis', 'Makli Necropolis (UNESCO World Heritage Site)', 'heritage', 'existing', 'existing', 'https://www.openstreetmap.org/way/218814079', '[[[67.90441,24.76782],[67.90441,24.76782]]]', '[67.90441,24.76782]', 1, 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `connectivity_chapters` (`id`, `n`, `title`, `subtitle`, `text`, `facts`, `routes`, `target_lng`, `target_lat`, `distance`, `polar`, `azimuth`, `mobile_distance`, `route`, `labels`, `zones`, `focus_location_id`, `duration`, `position`, `visible`, `status`, `created_at`, `updated_at`) VALUES ('b542adc2-f1ec-5c22-b206-6ce7d916eda5', '01', 'Discover Gharo', '', 'From the regional view, the camera settles on Gharo — on the N-5 at the head of Gharo Creek.', '["24.7409°N, 67.5810°E","District Thatta, Sindh"]', NULL, 67.581, 24.7409, 30, 38, 0, 40, 0, '["gharo"]', '[]', 'gharo', 1, 0, 1, 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `connectivity_chapters` (`id`, `n`, `title`, `subtitle`, `text`, `facts`, `routes`, `target_lng`, `target_lat`, `distance`, `polar`, `azimuth`, `mobile_distance`, `route`, `labels`, `zones`, `focus_location_id`, `duration`, `position`, `visible`, `status`, `created_at`, `updated_at`) VALUES ('567bef81-a3e2-5d4c-8a4f-737f9c5c8373', '02', 'The Surrounding Region', '', 'Cultivated plains to the south and east, the creek to the west, Dhabeji and Gujjo along the highway.', '["Gharo Creek — Indus-delta tidal channel","Taluka Mirpur Sakro"]', NULL, 67.6, 24.73, 46, 42, -6, 60, 0, '["gharo","gharo-creek","dhabeji","gujjo","mirpur-sakro"]', '[]', 'gharo', 1, 1, 1, 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `connectivity_chapters` (`id`, `n`, `title`, `subtitle`, `text`, `facts`, `routes`, `target_lng`, `target_lat`, `distance`, `polar`, `azimuth`, `mobile_distance`, `route`, `labels`, `zones`, `focus_location_id`, `duration`, `position`, `visible`, `status`, `created_at`, `updated_at`) VALUES ('8282b8b5-cd6d-512f-beaf-295c97f92845', '03', 'National Highway Connectivity', '', 'The N-5 alignment, drawn from OpenStreetMap, runs through Gharo between Karachi and Thatta.', '["Quaidabad → Thatta ≈ 80.6 km along the mapped N-5","Gharo → Thatta ≈ 35.9 km","Gharo → Dhabeji ≈ 11.2 km"]', NULL, 67.5, 24.79, 78, 44, 0, 100, 1, '["gharo","karachi","dhabeji","gujjo","thatta","n5"]', '[]', 'gharo', 1, 2, 1, 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `connectivity_chapters` (`id`, `n`, `title`, `subtitle`, `text`, `facts`, `routes`, `target_lng`, `target_lat`, `distance`, `polar`, `azimuth`, `mobile_distance`, `route`, `labels`, `zones`, `focus_location_id`, `duration`, `position`, `visible`, `status`, `created_at`, `updated_at`) VALUES ('0068b05f-8188-5e35-b991-a376ff9b913b', '04', 'Industrial Connectivity', '', 'Dhabeji, and the Dhabeji Special Economic Zone under development in Thatta District.', '["Dhabeji SEZ: 1,530-acre project allocation (SEZMC / CPEC)","Groundbreaking 15 July 2023 — development in progress","Official SEZ boundary not yet published in open data"]', NULL, 67.53, 24.79, 22, 50, 14, 30, 1, '["gharo","dhabeji","dhabeji-sez","dhabeji-station"]', '["industrial"]', 'dhabeji-sez', 1, 3, 1, 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `connectivity_chapters` (`id`, `n`, `title`, `subtitle`, `text`, `facts`, `routes`, `target_lng`, `target_lat`, `distance`, `polar`, `azimuth`, `mobile_distance`, `route`, `labels`, `zones`, `focus_location_id`, `duration`, `position`, `visible`, `status`, `created_at`, `updated_at`) VALUES ('c2e2d9fa-ed69-577d-87a9-2d6641509131', '05', 'Port Connectivity', '', 'Port Qasim and the Bin Qasim industrial belt, west along the N-5. Planned links are labelled as planned.', '["Gharo → Port Qasim turn-off ≈ 28.8 km via N-5","Port Qasim Authority — Qasim International Container Terminal","Dhabeji SEZ–Port Qasim access road: planned"]', NULL, 67.42, 24.8, 40, 46, -10, 56, 1, '["gharo","port-qasim","steel-mills","bin-qasim-industrial","dhabeji"]', '["port","industrial","energy"]', 'port-qasim', 1, 4, 1, 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `connectivity_chapters` (`id`, `n`, `title`, `subtitle`, `text`, `facts`, `routes`, `target_lng`, `target_lat`, `distance`, `polar`, `azimuth`, `mobile_distance`, `route`, `labels`, `zones`, `focus_location_id`, `duration`, `position`, `visible`, `status`, `created_at`, `updated_at`) VALUES ('50c807ec-c4eb-5413-b0dd-f35887b992f2', '06', 'Energy & Regional Landscape', '', 'Wind farms of the Gharo–Jhimpir corridor to the north-east; cultivated plains around Gharo.', '["Jhimpir wind cluster — operational wind farms (OSM)","Agricultural plains between Gharo and Thatta"]', NULL, 67.78, 24.88, 70, 44, -18, 90, 1, '["gharo","jhimpir","three-gorges-wind","thatta"]', '["wind"]', 'jhimpir', 1, 5, 1, 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `connectivity_chapters` (`id`, `n`, `title`, `subtitle`, `text`, `facts`, `routes`, `target_lng`, `target_lat`, `distance`, `polar`, `azimuth`, `mobile_distance`, `route`, `labels`, `zones`, `focus_location_id`, `duration`, `position`, `visible`, `status`, `created_at`, `updated_at`) VALUES ('1a96c1d3-8439-52a4-9d4f-6e9fa4a0b406', '07', 'Greater Regional Connectivity', '', 'Karachi to the west, Thatta to the east, the delta coast to the south — with Gharo between them.', '["M-9 Motorway — regional context to the north","Keti Bandar — Indus-delta coast"]', NULL, 67.55, 24.7, 108, 36, -4, 140, 1, '["gharo","karachi","port-qasim","dhabeji","thatta","jhimpir","keti-bandar","m9"]', '["port","industrial","wind"]', 'gharo', 1, 6, 1, 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `connectivity_chapters` (`id`, `n`, `title`, `subtitle`, `text`, `facts`, `routes`, `target_lng`, `target_lat`, `distance`, `polar`, `azimuth`, `mobile_distance`, `route`, `labels`, `zones`, `focus_location_id`, `duration`, `position`, `visible`, `status`, `created_at`, `updated_at`) VALUES ('53fd08c8-1fa3-55a9-b199-87431564edf6', '08', 'Explore Gharo', '', 'Back to Gharo. Enter the interactive map, or discover land around it.', '[]', NULL, 67.581, 24.7409, 26, 40, 12, 36, 1, '["gharo","dhabeji","gujjo","gharo-creek"]', '[]', 'gharo', 1, 7, 1, 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
INSERT INTO `connectivity_chapters` (`id`, `n`, `title`, `subtitle`, `text`, `facts`, `routes`, `target_lng`, `target_lat`, `distance`, `polar`, `azimuth`, `mobile_distance`, `route`, `labels`, `zones`, `focus_location_id`, `duration`, `position`, `visible`, `status`, `created_at`, `updated_at`) VALUES ('42dbaaeb-5bba-5f44-b8ef-591c369cb8cd', '09', 'CPEC & Industrial Connectivity', 'Connected to a Greater Opportunity.', 'Explore Gharo''s proximity to regional industrial infrastructure and the developing Dhabeji Special Economic Zone, a priority project under the China-Pakistan Economic Corridor.', '["Dhabeji SEZ — CPEC priority zone, under development (SEZMC)","Port Qasim — deep-water port and CPEC power project","ML-1 railway via Dhabeji and Gharo — CPEC upgrade proposed","N-5 National Highway and M-9 motorway links"]', '["ml1","n5","m9"]', 67.46, 24.8, 64, 42, -8, 86, 1, '["gharo","dhabeji-sez","port-qasim","bin-qasim-industrial","steel-mills","dhabeji-station","gharo-station","m9"]', '["industrial","port","port-qasim-coal-power"]', 'dhabeji-sez', 1, 8, 1, 'published', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE `id` = `id`;
UPDATE `map_locations` SET `category` = 'cpec', `heading` = 'CPEC priority Special Economic Zone', `significance` = 'One of the priority Special Economic Zones under the China-Pakistan Economic Corridor; Sindh signed a CPEC Phase II development MoU in January 2025.', `relation` = 'Located at Dhabeji on the N-5, west of Gharo along the same corridor and ML-1 railway.' WHERE `id` = 'dhabeji-sez' AND `category` = 'existing' AND `heading` = '';
UPDATE `map_zones` SET `category` = 'cpec', `summary` = '1,320 MW imported-coal power plant; completed under the CPEC Early Harvest energy programme (PPIB).' WHERE `id` = 'port-qasim-coal-power' AND `category` = 'existing' AND `summary` = '';
UPDATE `map_routes` SET `category` = 'supporting', `mode` = 'motorway' WHERE `id` = 'm9' AND `category` = 'existing' AND `mode` = 'road';
UPDATE `page_sections` SET `content` = JSON_SET(`content`, '$.eyebrow', 'Interactive Land Explorer', '$.description', 'Explore independent land opportunities across Gharo and surrounding regions. Select a property to discover its location, boundaries, accessibility and surrounding infrastructure.') WHERE `type` = 'landExplorer' AND JSON_UNQUOTE(JSON_EXTRACT(`content`, '$.eyebrow')) = 'Land Cutting Explorer';
UPDATE `page_sections` SET `draft_content` = JSON_SET(`draft_content`, '$.eyebrow', 'Interactive Land Explorer', '$.description', 'Explore independent land opportunities across Gharo and surrounding regions. Select a property to discover its location, boundaries, accessibility and surrounding infrastructure.') WHERE `type` = 'landExplorer' AND JSON_UNQUOTE(JSON_EXTRACT(`draft_content`, '$.eyebrow')) = 'Land Cutting Explorer';

SET UNIQUE_CHECKS = 1;
SET FOREIGN_KEY_CHECKS = 1;

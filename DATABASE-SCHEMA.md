# Database schema

MySQL 8.0+ / MariaDB 10.6+, **InnoDB**, **utf8mb4 / utf8mb4_unicode_ci**. Defined in [`prisma/schema.prisma`](prisma/schema.prisma); the SQL is in [`prisma/migrations/`](prisma/migrations/) and, combined with all content, in [`database/gharo-properties.sql`](database/gharo-properties.sql).

**37 tables** (the 36 required tables plus `login_attempts`; legal pages reuse `pages`/`page_sections`) and Prisma's own `_prisma_migrations`, with 28 foreign keys.

## Conventions

- Table and column names are `snake_case`. Primary keys are `CHAR(36)` UUIDs, except lookup tables keyed by a readable slug (`roles`, `permissions`, `property_categories`, `map_locations`, `map_routes`, `map_zones`, `site_settings`, `animation_settings`) and the append-only logs (`BIGINT AUTO_INCREMENT`).
- Timestamps are `DATETIME(3)` in UTC; calendar dates (`listed_on`, `available_from`, `verified_on`) are `DATE`.
- Money is `DECIMAL(16,2)` in PKR; coordinates `DECIMAL(10,7)`; areas `DECIMAL(14,4)`.
- Geometry (boundaries, plot rings, route lines, zone polygons) is stored as GeoJSON-style coordinate arrays in `JSON` columns and validated by the application (closed ring, no self-intersection, sane area) — no spatial extension is required, so it works on any shared host.
- `status` columns use `ENUM('draft','published','archived')`. Only `published` rows are shown publicly.
- `deleted_at` marks soft-deleted rows where history matters (users, pages, services, properties, rentals, media).
- Passwords, session tokens and reset tokens are never stored in plain text: passwords as **Argon2id** hashes, tokens as **HMAC-SHA256** digests.

## Authentication & administration

| Table | Purpose | Key columns / relations |
| --- | --- | --- |
| `users` | Staff accounts | `email` (unique), `password_hash` (Argon2id), `active`, `failed_logins`, `locked_until`, `last_login_at`, `password_changed_at`, `deleted_at` |
| `roles` | `super_admin`, `content_manager`, `property_manager`, `enquiry_manager` | `id`, `label`, `description` |
| `permissions` | 17 module permissions (dashboard, pages, sections, properties, rentals, land, map, animation, media, enquiries, services, navigation, header_footer, seo, settings, users, activity) | `id`, `label` |
| `user_roles` | User ↔ role (many-to-many) | PK (`user_id`, `role_id`) → `users`, `roles` (cascade) |
| `role_permissions` | Role ↔ permission — **the live permission matrix** | PK (`role_id`, `permission_id`) (cascade) |
| `sessions` | Database-backed login sessions | `token_hash` (unique, HMAC of the cookie value), `user_id` → `users` (cascade), `csrf_secret`, `ip_hash`, `user_agent`, `last_seen_at`, `expires_at` |
| `password_reset_tokens` | One-time reset / set-password links (1 h) | `token_hash` (unique), `user_id` → `users` (cascade), `created_by`, `expires_at`, `used_at` |
| `login_attempts` | Rate limiting / lockout without Redis | `key` (`email:…` / `ip:<hash>`), `success`, `created_at`; index (`key`, `created_at`) |
| `audit_logs` | Append-only activity log | `actor_id` → `users` (set null), `actor_email`, `action`, `entity_type`, `entity_id`, `details` JSON |

## Content

| Table | Purpose | Key columns / relations |
| --- | --- | --- |
| `pages` | Core pages, custom pages and **policy/legal pages** | `slug` (unique; `''` = home), `title`, `is_system`, `status`, `position`, `kind` (`standard` / `policy`), `footer_label`, `show_in_footer`, `footer_position` (legal-link order); index (`kind`, `footer_position`) |
| `page_sections` | Sections of a page — **published and draft state in one row** | `page_id` → `pages` (cascade), unique (`page_id`, `key`), `type`; published: `content` JSON, `visible`, `position`, `published_at`; draft (staff-only): `draft_content`, `draft_visible`, `draft_position`, `dirty`, `draft_updated_at` |
| `section_revisions` | Snapshot on every publish (restorable) | `section_id` → `page_sections` (cascade), `content`, `visible`, `position`, `note`, `created_by` → `users` (set null) |
| `site_settings` | Global settings document (`id = 'global'`) | `value` JSON (brand, contact, social, appearance, header, footer text, map) |
| `animation_settings` | Animation/scroll settings (`id = 'global'`) | `value` JSON (clamped to safe ranges) |
| `navigation_items` | Header menu | `menu`, `label`, `href`, `image`, `visible`, `position` |
| `footer_columns` / `footer_links` | Footer link columns | `footer_links.column_id` → `footer_columns` (cascade) |
| `services` | Services section / page | `slug` (unique), `number`, `title`, `short`, `description`, `points` JSON, `image`, `position`, `status` |
| `seo_metadata` | Per-page / per-listing SEO | unique (`entity_type`, `entity_key`), `title`, `description`, `canonical`, `og_*`, `noindex` |
| `redirects` | 301/302/307/308 redirects (auto-created on slug change) | `from_path` (unique), `to_path`, `status_code` |

## Listings

| Table | Purpose | Key columns / relations |
| --- | --- | --- |
| `property_categories` | industrial, commercial, agricultural, investment | `id`, `label`, `position` |
| `properties` | Properties for sale | `slug`, `property_code` (unique), `category_id` → `property_categories` (restrict), `location_id` → `map_locations` (set null), `lat`/`lng`, `area_value`+`area_unit` (+ normalised `area_acres`), `price_type` + `price_pkr`, `availability`, `documentation_status`, `boundary` JSON + `boundary_provenance`, `featured`, `is_demo`, `status`, `listed_on` |
| `property_images` | Property gallery | `property_id` → `properties` (cascade), `url`, `alt`, `position` |
| `property_documents` | **Private** survey/title documents (stored in `UPLOAD_DIR/survey-documents` or `private-documents`) | `property_id` → `properties` / `land_project_id` → `land_projects` (cascade), `kind`, `name`, `storage_path`, `mime`, `size_bytes`, `uploaded_by` |
| `rentals` | Rental listings | `slug`, `category`, `location_id` → `map_locations` (set null), `rent_type` + `rent_pkr` + `rent_term`, `lease_terms`, `deposit`, `available_from`, `facilities` JSON, `property_status`, `is_demo`, `status` |
| `rental_images` | Rental gallery | `rental_id` → `rentals` (cascade) |
| `land_projects` | Land-cutting layouts | `slug`, `property_id` → `properties` (set null), `provenance`, `boundary` JSON, `center_lng`/`center_lat`, `camera` JSON, `images` JSON, `is_demo`, `status` |
| `land_parcels` | Plots | `project_id` → `land_projects` (cascade), unique (`project_id`, `plot_number`), `ring` JSON, `area_sqm`, `price_type`/`price_pkr`, `availability`, `road_frontage`, `documentation_status` |

## Geography

| Table | Purpose | Key columns |
| --- | --- | --- |
| `map_locations` | Towns, ports, zones, stations… (id = slug, e.g. `gharo`) | `kind`, `lat`/`lng`, `summary`, `facts`/`infrastructure` JSON, `infra_status`, `precision`, sourced `area_*` fields, `road_distance_km`, `source_*`, `sources` JSON, `verified_on`, `boundary` JSON, marker style, `priority`, `is_primary`, `status` |
| `map_routes` | Highways (N-5, M-9…) | `ref`, `name`, `infra_status`, `source_url`, `lines` JSON |
| `map_zones` | Industrial / port / wind / heritage / agricultural zones | `kind`, `infra_status`, `source_url`, `rings` JSON, `centroid` JSON |
| `connectivity_chapters` | The homepage scroll story | `n`, `title`, `text`, `facts` JSON, camera (`target_lng`, `target_lat`, `distance`, `polar`, `azimuth`, `mobile_distance`), `route`, `labels`/`zones` JSON, `focus_location_id`, `duration`, `position` |

## Media

| Table | Purpose | Key columns / relations |
| --- | --- | --- |
| `media_assets` | Every uploaded public file | `storage_path` (unique, relative to `UPLOAD_DIR`), `url` (`/media/…`), `kind`, `folder`, `mime`, `size_bytes`, `width`/`height`, `variants` JSON (640/1280/1920 px + thumbnail), `title`, `alt`, `category`, `version`, `created_by` → `users` (set null) |
| `media_references` | Where each asset is used — deletion is blocked while any exist | `media_id` → `media_assets` (cascade), `entity_type`, `entity_id`, `field`; unique on all four |

## Enquiries

| Table | Purpose | Key columns / relations |
| --- | --- | --- |
| `enquiries` | Website enquiries (always stored, with or without SMTP) | `name`, `email`, `phone`, `type`, `property_ref`, `message`, `status`, `is_read`, `assigned_to` → `users` (set null), `notification_status` (`pending` / `sent` / `failed` / `not_configured`), `notification_error`, `source_path`, `ip_hash` |
| `enquiry_notes` | Internal notes | `enquiry_id` → `enquiries` (cascade), `author_id` → `users` (set null), `body` |
| `enquiry_assignments` | Assignment history | `enquiry_id` → `enquiries` (cascade), `user_id`, `assigned_by` → `users` (set null) |

## Policy pages

A legal page is a `pages` row with `kind = 'policy'` and one `page_sections` row of type `policy` whose `content` JSON holds `title`, `subheadline`, `effectiveDate`, `lastUpdated`, `draftNotice` and `body` (allow-listed HTML, sanitised on save and on render). Drafts, publishing and revisions use the standard section columns; SEO uses `seo_metadata` (`entity_type = 'page'`). Added by migration `20261130191132_policy_pages` (columns only — non-destructive).

## Map system (migration `20261202185337_map_system` — additive only)

| Table | Added | Purpose |
| --- | --- | --- |
| `map_locations` | `category`, `heading`, `significance`, `relation` | Info-panel text and layer category (existing / supporting / cpec / proposed / under-construction) |
| `map_routes` | `category`, `mode`, `summary`, `color`, `width`, `dashed`, `animated`, `anim_ms` | Route styling and scroll animation |
| `map_zones` | `category`, `summary`, `color`, `opacity`, `verified_on` | Zone styling and verification |
| `connectivity_chapters` | `subtitle`, `routes` JSON | Chapter subtitle and emphasised routes (`n` is renumbered from the order on save) |
| `properties` | `deh`, `district`, `show_on_explorer`, `show_on_listings`, `show_on_location_map`, `explorer_featured`, `explorer_order`, `show_marker`, `show_boundary`, `show_label`, `enable_subdivision` (default **off**), `map_camera` JSON | Map & Location fields; index on (`status`, `show_on_explorer`, `explorer_order`) |
| `map_health_events` (new) | `provider`, `kind`, `reason` (sanitised, ≤ 200 chars), `count`, `created_at` | Browser-reported provider state changes and local initialisation counts for Admin → Maps → API Health & Usage. Not official Google metrics. Rows older than 90 days are pruned automatically |

Explorer, regional-map and recovery settings live in `site_settings` (`global` JSON: `landExplorer`, `regionalMap`, `maps.recoveryEpoch`), with defaults applied on read. The migration only adds columns with defaults, one table and one `INSERT IGNORE` category row — no existing data is changed or removed. Back up first anyway (cPanel → phpMyAdmin → Export, or `mysqldump --single-transaction <db> > backup.sql`), then apply `database/upgrades/20261202185337_map_system.sql` or run `npm run db:deploy`.

## Draft / publish model

Public pages read **only** the published columns (`content`, `visible`, `position`, and `published_at IS NOT NULL`) through cached loaders tagged by content type. Editors write the `draft_*` columns. Publishing copies draft → published and writes a `section_revisions` row in one transaction, then invalidates the cache tags so the change appears immediately. Draft preview is available only when Next.js Draft Mode is on **and** a valid staff session is present.

Listings, locations, chapters, settings and navigation have no separate draft columns: they go live when saved with status *published* (or immediately, for settings/navigation).

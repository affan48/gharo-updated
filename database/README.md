# `database/gharo-properties.sql`

A single SQL file for **phpMyAdmin** (or the `mysql` / `mariadb` command line) that sets up the complete database:

1. **Structure** — every table, index and foreign key (the Prisma migrations in `prisma/migrations/`, in order).
2. **Migration history** — a `_prisma_migrations` table recording those migrations, so `npm run db:deploy` later applies only *new* migrations.
3. **Default data** — the 4 roles, 17 permissions and the role → permission matrix.
4. **All website content** — pages and sections, global/map/Land Explorer/regional-map settings, animation settings, navigation, services, SEO, the four policy pages, property categories, map locations (including the verified Dhabeji SEZ and CPEC facts), verified routes and zones, the nine connectivity chapters (09 = CPEC & Industrial Connectivity), the API-health table, the seven-page navigation (Why Gharo?, Location Intelligence, Investment Insights), the Documentation and Overseas sections, the official five services, the confirmed contact details (Karachi office, admin@gharoproperties.pk) and the ten enquiry categories.
5. **Listings: genuine records only.** The production file contains **no demonstration inventory**, so the live site starts with no listings ("New land opportunities coming soon"). Add real properties in Admin → Listings.

## Optional: demonstration listings (`optional/demo-listings.sql`) — not for production

8 illustrative properties, 6 rentals and one illustrative land-cutting layout, all flagged `is_demo = 1` and badged "Demonstration" on the site. For a staging/review copy only: import **after** `gharo-properties.sql`. Do **not** import on the live website. Locally, `SEED_LISTINGS=all npm run db:seed` loads them.

It deliberately contains **no** `CREATE DATABASE`, `DROP DATABASE` or `USE` statements, no database or user names, **no user accounts and no passwords**.

## Import with phpMyAdmin (cPanel)

1. Create an empty database and a user with ALL PRIVILEGES on it (cPanel → MySQL Databases).
2. phpMyAdmin → click the database → **Import** → choose this file → **Import**.
3. Create the first administrator on the server: `npm run admin:create`.

Requires MySQL 8.0+ or MariaDB 10.6+. File size is ~200 KB (well under phpMyAdmin's usual upload limit).

## Import from a terminal

```bash
mysql -u cpaneluser_app -p cpaneluser_gharo < database/gharo-properties.sql
```

## Re-running

Import into an **empty** database. If the tables already exist, the import stops at the first `CREATE TABLE` without changing anything. The content `INSERT`s are idempotent (`ON DUPLICATE KEY UPDATE id = id`), so they never overwrite rows edited in the admin; to (re)load content into an existing database use `npm run db:seed`.

## Upgrading an existing installation

`database/upgrades/<migration>.sql` contains each schema change released after the initial one, its migration-history record and the idempotent default content (for example the four policy pages). For a database installed from an earlier `gharo-properties.sql`:

1. Back up the database (phpMyAdmin → Export).
2. Check the migration isn't applied yet: `SELECT migration_name FROM _prisma_migrations;`
3. Import the upgrade file(s) in date order.

Terminal alternative: `npm run db:deploy && npm run db:seed`.

Current upgrades (import in this order, skipping any already listed in `_prisma_migrations`):

| File | Adds |
| --- | --- |
| `20261130191132_policy_pages.sql` | `pages.kind`, `footer_label`, `show_in_footer`, `footer_position` and the policy pages |
| `20261201181545_property_address.sql` | `properties.address` |
| `20261202185337_map_system.sql` | map-system columns (locations, routes, zones, chapters, property Map & Location fields), `map_health_events`, chapter 09 and the CPEC content |
| `20261204120000_final_content.sql` | overseas enquiry fields (country, purpose, preferred location, land category, preferred time), service CTA + video fields, the seven-page structure, Why Gharo? / Investment Insights pages, Documentation and Overseas sections, and the **guarded content upgrade** (copy is replaced only where it still equals the previous default — admin edits are kept; placeholder contact values are replaced by the confirmed details or left empty) |
| `20261209120000_regional_map_content.sql` | **content only** (no schema change, no migration record — import after the files above; safe to re-import): Café Imran, Big Tree Farmhouse, Arabian Sea Country Club, the BYD – Mega Motor NEV plant (indicative marker), the existing N-5 Dhabeji – Gharo route, and chapter label / route / fact updates (guarded: only chapters still holding the previous default change) |

Only the newest migration upgrade file and the content-only `20261209120000_regional_map_content.sql` contain content; older ones are structure-only, so an installation several releases behind can import them in order (migrations first, then the content file). Preview the content changes on a server with Terminal: `npm run content:upgrade` (dry run).

Upgrade files never add demonstration listings and never overwrite rows edited in the admin.

Earlier note on the first upgrade: `20261130191132_policy_pages.sql` — adds `pages.kind`, `footer_label`, `show_in_footer`, `footer_position` and the policy pages. Verified on a copy of the previous release's database: policy pages added, admin edits and enquiries preserved, no schema drift.

## Regenerating

This file is generated — don't edit it by hand:

```bash
npm run db:sql
```

It is rebuilt from `prisma/migrations/*/migration.sql` and `prisma/seed-data.ts` (the same source as `npm run db:seed`). Regenerate and commit it whenever a migration or the default content changes.

## Verified

Imported into a fresh MariaDB 10.11 database by a user with privileges on that database only (no `CREATE DATABASE` right): 38 tables, 28 foreign keys, content loaded, and `prisma migrate status` / `prisma migrate diff` report the schema as up to date with no drift.

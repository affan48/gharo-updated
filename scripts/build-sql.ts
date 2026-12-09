/**
 * Builds database/gharo-properties.sql — a single file that can be imported with phpMyAdmin (cPanel)
 * into an EMPTY database the hosting account already owns:
 *   - full structure (tables, indexes, foreign keys) from prisma/migrations/* in order
 *   - the Prisma migration history (so later `prisma migrate deploy` runs only NEW migrations)
 *   - default roles + permissions and all existing website content (no users, no passwords)
 *
 * It contains no CREATE DATABASE / DROP DATABASE / USE statements and no database or user names.
 *   npm run db:sql
 */
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { seedStatements, sid } from "../prisma/seed-data";

const dir = "prisma/migrations";
const migrations = readdirSync(dir, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();

const out: string[] = [];
const banner = [
  "-- =====================================================================",
  "-- Gharo Properties — MySQL / MariaDB database (structure + content)",
  `-- Generated ${new Date().toISOString()} by scripts/build-sql.ts — do not edit by hand.`,
  "--",
  "-- Import into an EMPTY database you created in cPanel (MySQL Databases),",
  "-- using phpMyAdmin → select the database → Import. Requires MySQL 8.0+ or MariaDB 10.6+.",
  "-- Contains no CREATE/DROP DATABASE, no USE, no user accounts and no passwords.",
  "-- After importing, create the first administrator with:  npm run admin:create",
  "-- Listings: genuine records only. Demonstration listings are NOT included (see database/optional/).",
  "-- =====================================================================",
  "",
  "SET NAMES utf8mb4;",
  "SET time_zone = '+00:00';",
  "",
];
out.push(...banner);

out.push("-- ---------------------------------------------------------------------", "-- Structure", "-- ---------------------------------------------------------------------", "");
for (const m of migrations) {
  const sql = readFileSync(path.join(dir, m, "migration.sql"), "utf8");
  if (/\b(CREATE|DROP)\s+DATABASE\b|^\s*USE\s/im.test(sql)) throw new Error(`${m} contains a database-level statement`);
  out.push(`-- migration ${m}`, sql.trim(), "");
}

out.push(
  "-- Prisma migration history (lets `prisma migrate deploy` apply only future migrations)",
  "CREATE TABLE IF NOT EXISTS `_prisma_migrations` (",
  "  `id` VARCHAR(36) NOT NULL,",
  "  `checksum` VARCHAR(64) NOT NULL,",
  "  `finished_at` DATETIME(3) NULL,",
  "  `migration_name` VARCHAR(255) NOT NULL,",
  "  `logs` TEXT NULL,",
  "  `rolled_back_at` DATETIME(3) NULL,",
  "  `started_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),",
  "  `applied_steps_count` INT UNSIGNED NOT NULL DEFAULT 0,",
  "  PRIMARY KEY (`id`)",
  ") DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;",
  ""
);
for (const m of migrations) {
  const checksum = createHash("sha256").update(readFileSync(path.join(dir, m, "migration.sql"))).digest("hex");
  out.push(
    `INSERT INTO \`_prisma_migrations\` (\`id\`, \`checksum\`, \`finished_at\`, \`migration_name\`, \`logs\`, \`rolled_back_at\`, \`started_at\`, \`applied_steps_count\`) VALUES ('${sid("migration:" + m)}', '${checksum}', CURRENT_TIMESTAMP(3), '${m}', NULL, NULL, CURRENT_TIMESTAMP(3), 1) ON DUPLICATE KEY UPDATE \`id\` = \`id\`;`
  );
}
out.push("");

out.push("-- ---------------------------------------------------------------------", "-- Default roles, permissions and website content", "-- ---------------------------------------------------------------------", "");
// production install: genuine listings only — demonstration inventory goes to database/optional/demo-listings.sql
const seed = seedStatements("genuine");
// FK checks are disabled only for the data load (disabling them while adding constraints makes MariaDB record RESTRICT as NO ACTION).
out.push("SET FOREIGN_KEY_CHECKS = 0;", "SET UNIQUE_CHECKS = 0;", "", ...seed, "");
out.push("SET UNIQUE_CHECKS = 1;", "SET FOREIGN_KEY_CHECKS = 1;", "");

mkdirSync("database", { recursive: true });
const file = "database/gharo-properties.sql";
writeFileSync(file, out.join("\n"), "utf8");
const bytes = Buffer.byteLength(out.join("\n"));
console.log(`✓ ${file}: ${migrations.length} migration(s), ${seed.length} content statements, ${(bytes / 1024).toFixed(0)} KB`);

// ---- optional demonstration listings (NOT for production) ----
const demo = seedStatements("demo");
mkdirSync("database/optional", { recursive: true });
writeFileSync(
  "database/optional/demo-listings.sql",
  [
    "-- =====================================================================",
    "-- Gharo Properties — OPTIONAL demonstration listings (NOT real inventory)",
    `-- Generated ${new Date().toISOString()} by scripts/build-sql.ts — do not edit by hand.`,
    "-- Illustrative properties, rentals and one land-cutting layout, all flagged is_demo = 1 and shown on the",
    "-- site with a 'Demonstration' badge. For staging / review only. Do NOT import on the live website.",
    "-- Import AFTER gharo-properties.sql. Idempotent; never overwrites existing rows.",
    "-- To remove later: unpublish or delete each record in Admin → Listings.",
    "-- =====================================================================",
    "",
    "SET NAMES utf8mb4;",
    "SET time_zone = '+00:00';",
    "SET FOREIGN_KEY_CHECKS = 0;",
    ...demo,
    "SET FOREIGN_KEY_CHECKS = 1;",
    "",
  ].join("\n"),
  "utf8"
);
console.log(`✓ database/optional/demo-listings.sql: ${demo.length} statements (demonstration only)`);

// ---- upgrade files for EXISTING installations (one per migration after the initial one) ----
// Each contains that migration's DDL, its migration-history record and the idempotent content inserts
// (which add new default rows such as the policy pages but never overwrite rows edited in the admin).
mkdirSync("database/upgrades", { recursive: true });
const latest = migrations[migrations.length - 1];
for (const m of migrations.slice(1)) {
  // Only the NEWEST upgrade carries the content seed + guarded content upgrade: an installation several releases
  // behind imports the files in order, and earlier files must not reference columns added by later migrations.
  const withContent = m === latest;
  const sql = readFileSync(path.join(dir, m, "migration.sql"), "utf8").trim();
  const checksum = createHash("sha256").update(readFileSync(path.join(dir, m, "migration.sql"))).digest("hex");
  const up = [
    "-- =====================================================================",
    `-- Gharo Properties — upgrade: ${m}`,
    "-- For an EXISTING database that was installed from an earlier gharo-properties.sql.",
    "-- 1. BACK UP the database first (phpMyAdmin → Export).",
    `-- 2. Check it has not been applied already: SELECT migration_name FROM _prisma_migrations WHERE migration_name = '${m}';`,
    "--    If that returns a row, do NOT import this file.",
    "-- 3. phpMyAdmin → select the database → Import → this file.",
    "-- Import ALL upgrade files that are not yet applied, oldest first; only the newest one contains content.",
    "-- Equivalent terminal method: npm run db:deploy && npm run db:seed",
    "-- No DROP statements; existing content is preserved.",
    "-- =====================================================================",
    "",
    "SET NAMES utf8mb4;",
    "SET time_zone = '+00:00';",
    "",
    sql,
    "",
    `INSERT INTO \`_prisma_migrations\` (\`id\`, \`checksum\`, \`finished_at\`, \`migration_name\`, \`logs\`, \`rolled_back_at\`, \`started_at\`, \`applied_steps_count\`) VALUES ('${sid("migration:" + m)}', '${checksum}', CURRENT_TIMESTAMP(3), '${m}', NULL, NULL, CURRENT_TIMESTAMP(3), 1) ON DUPLICATE KEY UPDATE \`id\` = \`id\`;`,
    "",
    ...(withContent
      ? [
          "-- new default content + guarded release content upgrade (idempotent; administrator edits are never overwritten)",
          "SET FOREIGN_KEY_CHECKS = 0;",
          ...seed,
          "SET FOREIGN_KEY_CHECKS = 1;",
        ]
      : ["-- structure only — the newest upgrade file adds the current default content"]),
    "",
  ];
  writeFileSync(`database/upgrades/${m}.sql`, up.join("\n"), "utf8");
  console.log(`✓ database/upgrades/${m}.sql`);
}

// ---- content-only release upgrade (no schema change) ----
// A content release without a migration cannot ride on a migration file: installations that already applied the
// newest migration would never import it again. This file carries ONLY the idempotent seed + guarded content
// upgrade — no DDL, no migration record — so it is safe to import on any up-to-date installation, and again.
const CONTENT_RELEASE = "20261209120000_regional_map_content";
writeFileSync(
  `database/upgrades/${CONTENT_RELEASE}.sql`,
  [
    "-- =====================================================================",
    `-- Gharo Properties — content upgrade: ${CONTENT_RELEASE} (regional map update, no schema change)`,
    "-- For an EXISTING database. Import AFTER every migration upgrade file is applied (newest: " + latest + ").",
    "-- Adds: Café Imran, Big Tree Farmhouse, Arabian Sea Country Club and the BYD – Mega Motor NEV plant (indicative)",
    "-- as map locations, the existing N-5 Dhabeji – Gharo route used by the Industrial / CPEC chapters, and the",
    "-- chapter label / route / fact updates. Chapters are changed ONLY while they still hold the previous default",
    "-- (admin edits are kept). New rows are inserted, never overwritten. Idempotent: safe to import more than once.",
    "-- 1. BACK UP the database first (phpMyAdmin → Export).  2. phpMyAdmin → select the database → Import → this file.",
    "-- Equivalent terminal method: npm run content:upgrade (preview), then npm run content:upgrade -- --apply",
    "-- No DROP, no DELETE, no schema change.",
    "-- =====================================================================",
    "",
    "SET NAMES utf8mb4;",
    "SET time_zone = '+00:00';",
    "SET FOREIGN_KEY_CHECKS = 0;",
    ...seed,
    "SET FOREIGN_KEY_CHECKS = 1;",
    "",
  ].join("\n"),
  "utf8"
);
console.log(`✓ database/upgrades/${CONTENT_RELEASE}.sql (content only)`);

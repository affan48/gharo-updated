/**
 * Release content upgrade — preview or apply (2026-12-04 final content release).
 *
 *   npm run content:upgrade              → PREVIEW (dry run): runs every guarded statement inside a transaction,
 *                                          reports what WOULD change and what is skipped, then rolls back.
 *   npm run content:upgrade -- --apply   → applies the complete idempotent seed (new pages/sections/settings rows +
 *                                          the guarded upgrade), exactly like `npm run db:seed`.
 *
 * Guarded = a value is changed only while it still equals the previous release's default
 * (prisma/content-snapshots/2026-12-03.json). Administrator edits are never overwritten — they show as "skipped".
 * Back up the database first (phpMyAdmin → Export).
 */
import { cliPrisma } from "./lib/db";
import { contentUpgradeStatements } from "../prisma/content-upgrade";
import { seedStatements } from "../prisma/seed-data";

const apply = process.argv.includes("--apply");

class Rollback extends Error {}

async function main() {
  const prisma = cliPrisma();
  try {
    if (apply) {
      const statements = seedStatements();
      await prisma.$transaction(
        async (tx) => {
          for (const s of statements) await tx.$executeRawUnsafe(s);
        },
        { timeout: 120_000 }
      );
      console.log(`✓ Applied ${statements.length} idempotent statements (seed + guarded content upgrade).`);
      console.log("  Restart the app or save any setting in the admin to refresh cached pages.");
      return;
    }
    const { pre, post } = contentUpgradeStatements();
    const report: { label: string; rows: number }[] = [];
    try {
      await prisma.$transaction(
        async (tx) => {
          for (const u of [...pre, ...post]) report.push({ label: u.label, rows: Number(await tx.$executeRawUnsafe(u.sql)) });
          throw new Rollback();
        },
        { timeout: 120_000 }
      );
    } catch (e) {
      if (!(e instanceof Rollback)) throw e;
    }
    const changes = report.filter((r) => r.rows > 0);
    const skipped = report.filter((r) => r.rows === 0);
    console.log(`PREVIEW — nothing was changed (transaction rolled back).\n`);
    console.log(`Would update (${changes.length}):`);
    for (const r of changes) console.log(`  ✓ ${r.label}${r.rows > 1 ? ` (${r.rows} rows)` : ""}`);
    console.log(`\nUnchanged — already up to date, edited by an administrator, or not present (${skipped.length}):`);
    for (const r of skipped) console.log(`  · ${r.label}`);
    console.log(`\nNew pages, sections and settings rows are inserted (never overwritten) when applying.`);
    console.log(`Apply with:  npm run content:upgrade -- --apply   (back up the database first)`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});

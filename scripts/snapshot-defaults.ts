/**
 * Writes a JSON snapshot of the shipped default content (sections, SEO, navigation, chapters, services, settings).
 * The release content upgrade (prisma/content-upgrade.ts) compares the database against the PREVIOUS release's
 * snapshot: a field is updated only while it still equals the previous default, so admin edits are never overwritten.
 *   npx tsx scripts/snapshot-defaults.ts prisma/content-snapshots/<release>.json
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { allDefaultSections, defaultChapters, defaultNavigation, defaultSeo, defaultSettings, SYSTEM_PAGES } from "../src/lib/content/defaults";
import { services } from "../src/data/services";

const out = process.argv[2];
if (!out) throw new Error("usage: tsx scripts/snapshot-defaults.ts <file.json>");
const snapshot = {
  pages: SYSTEM_PAGES,
  sections: allDefaultSections().map((s) => ({ page: s.page, key: s.key, type: s.type, position: s.position, content: s.content })),
  seo: defaultSeo,
  navigation: defaultNavigation,
  chapters: defaultChapters,
  services,
  settings: { brand: defaultSettings.brand, contact: defaultSettings.contact, footer: defaultSettings.footer },
};
mkdirSync(path.dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(snapshot, null, 1));
console.log(`✓ ${out}: ${snapshot.sections.length} sections`);

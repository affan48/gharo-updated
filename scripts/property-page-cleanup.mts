// Removes ONLY the temporary records created by scripts/property-page-check.mjs:
// properties whose slug starts with "zz-test-" (images cascade), their media references and redirects,
// and uploaded media whose storage path contains "zz-test-" (rows + files). Nothing else is touched.
// Direct DB deletes bypass the admin's cache invalidation: afterwards restart `next start` (or save any record
// in the admin) so cached pages that showed the test listings are regenerated.
// Usage: npx tsx scripts/property-page-cleanup.mts
import { cliPrisma } from "./lib/db";
import path from "node:path";
import { rm } from "node:fs/promises";

// same rules as src/lib/media/storage.ts (server-only there): safe segments, inside the upload root
const root = path.resolve(process.cwd(), process.env.UPLOAD_DIR || "./storage/uploads");
const SEGMENT = /^[A-Za-z0-9][A-Za-z0-9._-]{0,150}$/;
async function removeFile(rel: string) {
  const parts = rel.split("/");
  if (!rel.includes("zz-test-") || parts.some((p) => !SEGMENT.test(p) || p.includes(".."))) return;
  const full = path.resolve(root, ...parts);
  if (full.startsWith(root + path.sep)) await rm(full, { force: true }).catch(() => {});
}

const db = cliPrisma();
const props = await db.property.findMany({ where: { slug: { startsWith: "zz-test-" } }, select: { id: true, slug: true } });
const ids = props.map((p) => p.id);
const refs = ids.length ? await db.mediaReference.deleteMany({ where: { entityId: { in: ids } } }) : { count: 0 };
const redirects = await db.redirect.deleteMany({ where: { OR: [{ fromPath: { contains: "/zz-test-" } }, { toPath: { contains: "/zz-test-" } }] } }).catch(() => ({ count: 0 }));
const del = ids.length ? await db.property.deleteMany({ where: { id: { in: ids } } }) : { count: 0 };
const media = await db.mediaAsset.findMany({ where: { storagePath: { contains: "zz-test-" } } });
for (const m of media) {
  await db.mediaReference.deleteMany({ where: { mediaId: m.id } });
  await db.mediaAsset.delete({ where: { id: m.id } });
  await removeFile(m.storagePath);
  for (const u of Object.values((m.variants ?? {}) as Record<string, string>)) if (typeof u === "string" && u.startsWith("/media/")) await removeFile(u.slice(7));
}
console.log(`removed ${del.count} test properties (${props.map((p) => p.slug).join(", ") || "none"}), ${refs.count} media refs, ${redirects.count} redirects, ${media.length} test media files`);
console.log("remaining zz-test properties:", await db.property.count({ where: { slug: { startsWith: "zz-test-" } } }));
await db.$disconnect();

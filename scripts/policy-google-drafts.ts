/**
 * Puts the Google Maps wording into the Privacy and Cookie policy DRAFTS of an existing database.
 * Nothing is published: an administrator reviews the draft in Admin → Policies & Legal Pages and publishes it.
 * Skips a policy whose draft was already edited away from the original wording.
 *   npx tsx scripts/policy-google-drafts.ts
 */
import { cliPrisma } from "./lib/db";
import { DEFAULT_POLICIES } from "../src/lib/content/policies";

const prisma = cliPrisma();
async function main() {
  for (const slug of ["privacy-policy", "cookie-policy"]) {
    const def = DEFAULT_POLICIES.find((p) => p.slug === slug)!;
    const sec = await prisma.pageSection.findFirst({ where: { page: { slug }, type: "policy" } });
    if (!sec) {
      console.log(`- ${slug}: not found (run npm run db:seed first)`);
      continue;
    }
    const draft = (sec.draftContent ?? {}) as Record<string, unknown>;
    const body = String(draft.body ?? "");
    if (body.includes("Google Maps Platform")) {
      console.log(`- ${slug}: draft already mentions Google Maps — unchanged`);
      continue;
    }
    if (!body.includes("OpenFreeMap")) {
      console.log(`- ${slug}: draft was customised — not overwritten; add the Google Maps wording manually`);
      continue;
    }
    await prisma.pageSection.update({ where: { id: sec.id }, data: { draftContent: { ...draft, body: def.body, draftNotice: true }, dirty: true, draftUpdatedAt: new Date() } });
    console.log(`✓ ${slug}: Google Maps wording added to the DRAFT (not published)`);
  }
}
main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

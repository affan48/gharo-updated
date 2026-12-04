"use server";
import { z } from "zod";
import { requireAction } from "@/lib/admin/auth";
import { audit, invalidate } from "@/lib/admin/audit";
import { ok, run, type ActionResult } from "@/lib/admin/result";
import { parseSectionContent } from "@/lib/content/schema";
import { RETIRED_SLUGS, SYSTEM_PAGES } from "@/lib/content/defaults";
import { syncMediaRefs } from "@/lib/media/refs";
import type { Prisma } from "@/generated/prisma/client";

/**
 * Policies & legal pages. A policy is a `pages` row with kind = "policy" and one "policy" section, so it
 * reuses the standard draft → preview → publish → revision workflow (saveSectionDraft / publishSection /
 * restoreRevision in content.ts) and the SEO manager. Same permission as Website Pages.
 */
const slug = z.string().trim().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens.").max(80);
const RESERVED = new Set<string>(["admin", "api", "auth", "media", "properties", ...SYSTEM_PAGES.map((p) => p.slug), ...RETIRED_SLUGS]);
const json = (v: unknown) => JSON.parse(JSON.stringify(v)) as Prisma.InputJsonValue;
const today = () => new Date().toISOString().slice(0, 10);

async function policyOrThrow(db: Awaited<ReturnType<typeof requireAction>>["db"], id: string) {
  const p = await db.page.findFirst({ where: { id, kind: "policy", deletedAt: null } });
  if (!p) throw new Error("That policy no longer exists.");
  return p;
}

export async function createPolicy(input: { title: string; slug: string }): Promise<ActionResult<{ id: string }>> {
  return run(async () => {
    const { staff, db } = await requireAction("pages");
    const v = z.object({ title: z.string().trim().min(2).max(120), slug }).parse(input);
    if (RESERVED.has(v.slug)) throw new Error("That URL is reserved.");
    const max = await db.page.aggregate({ where: { kind: "policy" }, _max: { footerPosition: true } });
    const content = json(parseSectionContent({ eyebrow: "Legal", title: v.title, effectiveDate: today(), lastUpdated: today(), draftNotice: true, body: "<h2>1. Introduction</h2><p>Write the policy here.</p>" }));
    const page = await db.page.create({
      data: {
        title: v.title,
        slug: v.slug,
        kind: "policy",
        status: "draft",
        isSystem: false,
        position: 100,
        footerLabel: v.title.slice(0, 80),
        showInFooter: false,
        footerPosition: (max._max.footerPosition ?? -1) + 1,
        sections: { create: [{ key: "policy", type: "policy", position: 0, content, draftContent: content, draftPosition: 0, dirty: true }] },
      },
      select: { id: true },
    });
    await audit(db, staff, "policy.create", "page", page.id, { slug: v.slug });
    return ok("Policy created as a draft — it is not visible on the website yet.", { id: page.id });
  });
}

export async function savePolicySettings(id: string, input: { title: string; slug: string; footerLabel: string; showInFooter: boolean }): Promise<ActionResult> {
  return run(async () => {
    const { staff, db } = await requireAction("pages");
    const v = z.object({ title: z.string().trim().min(2).max(120), slug, footerLabel: z.string().trim().max(80), showInFooter: z.boolean() }).parse(input);
    const cur = await policyOrThrow(db, id);
    if (v.slug !== cur.slug && RESERVED.has(v.slug)) throw new Error("That URL is reserved.");
    await db.$transaction(async (tx) => {
      await tx.page.update({ where: { id }, data: { title: v.title, slug: v.slug, footerLabel: v.footerLabel, showInFooter: v.showInFooter } });
      if (v.slug !== cur.slug) {
        // keep old links working and carry the SEO settings across
        const from = `/${cur.slug}`;
        await tx.redirect.upsert({ where: { fromPath: from }, create: { fromPath: from, toPath: `/${v.slug}`, statusCode: 308 }, update: { toPath: `/${v.slug}`, statusCode: 308 } });
        await tx.redirect.deleteMany({ where: { fromPath: `/${v.slug}` } });
        await tx.seoMetadata.updateMany({ where: { entityType: "page", entityKey: cur.slug }, data: { entityKey: v.slug } });
      }
    });
    await audit(db, staff, "policy.settings", "page", id, { slug: v.slug, showInFooter: v.showInFooter });
    invalidate("sections", "seo");
    return ok(cur.status === "published" ? "Saved — the live page and footer are updated." : "Saved.");
  });
}

/** Publishes the latest draft content AND makes the page public (one transaction). */
export async function publishPolicy(id: string): Promise<ActionResult> {
  return run(async () => {
    const { staff, db } = await requireAction("pages");
    await policyOrThrow(db, id);
    const published = await db.$transaction(async (tx) => {
      const secs = await tx.pageSection.findMany({ where: { pageId: id } });
      for (const s of secs) {
        if (!s.dirty && s.publishedAt) continue;
        await tx.pageSection.update({ where: { id: s.id }, data: { content: s.draftContent as Prisma.InputJsonValue, visible: s.draftVisible, position: s.draftPosition, publishedAt: new Date(), dirty: false } });
        await tx.sectionRevision.create({ data: { sectionId: s.id, content: s.draftContent as Prisma.InputJsonValue, visible: s.draftVisible, position: s.draftPosition, note: "Policy publish", createdBy: staff.id } });
      }
      await tx.page.update({ where: { id }, data: { status: "published" } });
      return secs;
    });
    for (const s of published) await syncMediaRefs("section", s.id, "content", s.draftContent);
    await audit(db, staff, "policy.publish", "page", id);
    invalidate("sections", "seo");
    return ok("Published — the policy page and footer link are live.");
  });
}

export async function unpublishPolicy(id: string): Promise<ActionResult> {
  return run(async () => {
    const { staff, db } = await requireAction("pages");
    await policyOrThrow(db, id);
    await db.page.update({ where: { id }, data: { status: "draft" } });
    await audit(db, staff, "policy.unpublish", "page", id);
    invalidate("sections", "seo");
    return ok("Unpublished — the page and its footer link are hidden from visitors.");
  });
}

/** Footer order of legal links. */
export async function reorderPolicies(ids: string[]): Promise<ActionResult> {
  return run(async () => {
    const { staff, db } = await requireAction("pages");
    const v = z.array(z.string().uuid()).max(50).parse(ids);
    await db.$transaction(v.map((pid, i) => db.page.updateMany({ where: { id: pid, kind: "policy" }, data: { footerPosition: i } })));
    await audit(db, staff, "policy.reorder", "page", "", { order: v });
    invalidate("sections");
    return ok("Footer order saved.");
  });
}

export async function setPolicyFooter(id: string, showInFooter: boolean): Promise<ActionResult> {
  return run(async () => {
    const { staff, db } = await requireAction("pages");
    await policyOrThrow(db, id);
    await db.page.update({ where: { id }, data: { showInFooter: z.boolean().parse(showInFooter) } });
    await audit(db, staff, "policy.footer", "page", id, { showInFooter });
    invalidate("sections");
    return ok(showInFooter ? "Footer link enabled." : "Footer link hidden.");
  });
}

export async function deletePolicy(id: string): Promise<ActionResult> {
  return run(async () => {
    const { staff, db } = await requireAction("pages");
    const p = await policyOrThrow(db, id);
    await db.page.delete({ where: { id } });
    await audit(db, staff, "policy.delete", "page", id, { slug: p.slug });
    invalidate("sections", "seo");
    return ok("Policy deleted.");
  });
}

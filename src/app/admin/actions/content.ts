"use server";
import { z } from "zod";
import { requireAction } from "@/lib/admin/auth";
import { audit, invalidate } from "@/lib/admin/audit";
import { ok, run, type ActionResult } from "@/lib/admin/result";
import { parseSectionContent, parseSettings, SECTION_TYPES, seoSchema, settingsSchema } from "@/lib/content/schema";
import { RETIRED_SLUGS, SYSTEM_PAGES } from "@/lib/content/defaults";
import { dropMediaRefs, syncMediaRefs } from "@/lib/media/refs";
import { sanitizeRichText } from "@/lib/sanitize";
import type { Prisma } from "@/generated/prisma/client";

const slug = z.string().trim().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens.").max(80);
const path = (s: string) => (s ? `/${s}` : "/");
const json = (v: unknown) => JSON.parse(JSON.stringify(v)) as Prisma.InputJsonValue;

/* ------------------------------ pages ------------------------------ */

export async function createPage(input: { title: string; slug: string }): Promise<ActionResult<{ id: string }>> {
  return run(async () => {
    const { staff, db } = await requireAction("pages");
    const v = z.object({ title: z.string().trim().min(2).max(120), slug }).parse(input);
    if (SYSTEM_PAGES.some((p) => p.slug === v.slug) || (RETIRED_SLUGS as readonly string[]).includes(v.slug) || ["admin", "api", "auth", "media", "properties"].includes(v.slug)) throw new Error("That URL is reserved.");
    const hero = json(parseSectionContent({ eyebrow: v.title, headline: v.title }));
    const body = json(parseSectionContent({ subheadline: "Introduce this page…" }));
    const page = await db.page.create({
      data: {
        title: v.title,
        slug: v.slug,
        status: "draft",
        isSystem: false,
        sections: {
          create: [
            { key: "hero", type: "pageHero", position: 0, content: hero, draftContent: hero, draftPosition: 0, dirty: true },
            { key: "body", type: "richText", position: 1, content: body, draftContent: body, draftPosition: 1, dirty: true },
          ],
        },
      },
      select: { id: true },
    });
    await audit(db, staff, "page.create", "page", page.id, { slug: v.slug });
    return ok("Page created as draft.", { id: page.id });
  });
}

export async function updatePage(id: string, input: { title: string; slug: string; status: "draft" | "published" }): Promise<ActionResult> {
  return run(async () => {
    const { staff, db } = await requireAction("pages");
    const cur = await db.page.findUniqueOrThrow({ where: { id }, select: { slug: true, isSystem: true } });
    const v = z.object({ title: z.string().trim().min(2).max(120), slug: cur.isSystem ? z.string() : slug, status: z.enum(["draft", "published"]) }).parse(input);
    const newSlug = cur.isSystem ? cur.slug : v.slug;
    await db.$transaction(async (tx) => {
      await tx.page.update({ where: { id }, data: { title: v.title, slug: newSlug, status: cur.isSystem ? "published" : v.status } });
      if (newSlug !== cur.slug) {
        await tx.redirect.upsert({ where: { fromPath: path(cur.slug) }, create: { fromPath: path(cur.slug), toPath: path(newSlug), statusCode: 308 }, update: { toPath: path(newSlug), statusCode: 308 } });
        await tx.seoMetadata.updateMany({ where: { entityType: "page", entityKey: cur.slug }, data: { entityKey: newSlug } });
      }
    });
    await audit(db, staff, "page.update", "page", id, { slug: newSlug, status: v.status });
    invalidate("sections", "seo");
    return ok("Page saved.");
  });
}

export async function deletePage(id: string): Promise<ActionResult> {
  return run(async () => {
    const { staff, db } = await requireAction("pages");
    const cur = await db.page.findUniqueOrThrow({ where: { id }, select: { slug: true, isSystem: true, sections: { select: { id: true } } } });
    if (cur.isSystem) throw new Error("System pages cannot be deleted.");
    await db.page.delete({ where: { id } });
    for (const s of cur.sections) await dropMediaRefs("section", s.id);
    await audit(db, staff, "page.delete", "page", id, { slug: cur.slug });
    invalidate("sections");
    return ok("Page deleted.");
  });
}

/* ------------------------------ sections ------------------------------ */

export async function saveSectionDraft(sectionId: string, content: unknown): Promise<ActionResult> {
  return run(async () => {
    const { staff, db } = await requireAction("sections");
    const parsed = parseSectionContent(content); // schema-validated; malformed fields fall back to safe defaults
    if (parsed.body) parsed.body = sanitizeRichText(parsed.body); // rich text: allow-listed HTML only
    const clean = json(parsed);
    await db.pageSection.update({ where: { id: sectionId }, data: { draftContent: clean, dirty: true, draftUpdatedAt: new Date() } });
    await audit(db, staff, "section.save_draft", "section", sectionId);
    return ok("Draft saved — not yet visible on the website.");
  });
}

/** Copies the draft to the published columns and records a revision — one transaction. */
async function publishOne(tx: Prisma.TransactionClient, sectionId: string, staffId: string, note: string) {
  const s = await tx.pageSection.findUniqueOrThrow({ where: { id: sectionId } });
  await tx.pageSection.update({
    where: { id: sectionId },
    data: { content: s.draftContent as Prisma.InputJsonValue, visible: s.draftVisible, position: s.draftPosition, publishedAt: new Date(), dirty: false },
  });
  await tx.sectionRevision.create({ data: { sectionId, content: s.draftContent as Prisma.InputJsonValue, visible: s.draftVisible, position: s.draftPosition, note: note.slice(0, 200), createdBy: staffId } });
  return s;
}

export async function publishSection(sectionId: string, note = ""): Promise<ActionResult> {
  return run(async () => {
    const { staff, db } = await requireAction("sections");
    const s = await db.$transaction((tx) => publishOne(tx, sectionId, staff.id, note));
    await syncMediaRefs("section", sectionId, "content", s.draftContent);
    await audit(db, staff, "section.publish", "section", sectionId);
    invalidate("sections");
    return ok("Published — the live website has been updated.");
  });
}

export async function publishPage(pageId: string): Promise<ActionResult> {
  return run(async () => {
    const { staff, db } = await requireAction("sections");
    const dirty = await db.pageSection.findMany({ where: { pageId, dirty: true }, select: { id: true } });
    const done = await db.$transaction(async (tx) => {
      const out = [];
      for (const s of dirty) out.push(await publishOne(tx, s.id, staff.id, "Page publish"));
      return out;
    });
    for (const s of done) await syncMediaRefs("section", s.id, "content", s.draftContent);
    await audit(db, staff, "page.publish", "page", pageId, { sections: dirty.length });
    invalidate("sections");
    return ok(dirty.length ? `Published ${dirty.length} section${dirty.length > 1 ? "s" : ""}.` : "Nothing to publish — all sections are up to date.");
  });
}

/** Drag-and-drop order + visibility live in the draft until published. */
export async function reorderSections(pageId: string, order: { id: string; visible: boolean }[]): Promise<ActionResult> {
  return run(async () => {
    const { staff, db } = await requireAction("sections");
    const v = z.array(z.object({ id: z.string().uuid(), visible: z.boolean() })).max(60).parse(order);
    await db.$transaction(v.map((s, i) => db.pageSection.updateMany({ where: { id: s.id, pageId }, data: { draftPosition: i, draftVisible: s.visible, dirty: true, draftUpdatedAt: new Date() } })));
    await audit(db, staff, "section.reorder", "page", pageId);
    return ok("Order and visibility saved as draft. Publish to apply.");
  });
}

export async function addSection(pageId: string, type: string, key: string): Promise<ActionResult<{ id: string }>> {
  return run(async () => {
    const { staff, db } = await requireAction("sections");
    const v = z.object({ type: z.enum(SECTION_TYPES), key: slug }).parse({ type, key });
    const max = await db.pageSection.aggregate({ where: { pageId }, _max: { draftPosition: true } });
    const pos = (max._max.draftPosition ?? -1) + 1;
    const content = json(parseSectionContent({ headline: "New section" }));
    // New sections stay unpublished (publishedAt null) until the editor publishes them.
    const s = await db.pageSection.create({ data: { pageId, key: v.key, type: v.type, position: pos, visible: true, content, draftContent: content, draftPosition: pos, draftVisible: true, dirty: true }, select: { id: true } });
    await audit(db, staff, "section.add", "section", s.id, { type: v.type });
    return ok("Section added as draft.", { id: s.id });
  });
}

export async function duplicateSection(sectionId: string): Promise<ActionResult<{ id: string }>> {
  return run(async () => {
    const { staff, db } = await requireAction("sections");
    const src = await db.pageSection.findUniqueOrThrow({ where: { id: sectionId } });
    const key = `${src.key}-copy-${Date.now().toString(36).slice(-4)}`;
    const c = src.draftContent as Prisma.InputJsonValue;
    const s = await db.pageSection.create({
      data: { pageId: src.pageId, key, type: src.type, position: src.draftPosition + 1, visible: src.draftVisible, content: c, draftContent: c, draftPosition: src.draftPosition + 1, draftVisible: src.draftVisible, dirty: true },
      select: { id: true },
    });
    await audit(db, staff, "section.duplicate", "section", s.id, { from: sectionId });
    return ok("Section duplicated (draft).", { id: s.id });
  });
}

export async function deleteSection(sectionId: string): Promise<ActionResult> {
  return run(async () => {
    const { staff, db } = await requireAction("sections");
    await db.pageSection.delete({ where: { id: sectionId } });
    await dropMediaRefs("section", sectionId);
    await audit(db, staff, "section.delete", "section", sectionId);
    invalidate("sections");
    return ok("Section deleted.");
  });
}

export async function restoreRevision(revisionId: string): Promise<ActionResult> {
  return run(async () => {
    const { staff, db } = await requireAction("sections");
    const rev = await db.sectionRevision.findUniqueOrThrow({ where: { id: revisionId } });
    await db.pageSection.update({ where: { id: rev.sectionId }, data: { draftContent: rev.content as Prisma.InputJsonValue, draftVisible: rev.visible, draftPosition: rev.position, dirty: true, draftUpdatedAt: new Date() } });
    await audit(db, staff, "section.restore", "section", rev.sectionId, { revision: revisionId });
    return ok("Revision restored into the draft. Review and publish to make it live.");
  });
}

/* ------------------------------ settings ------------------------------ */

/** Saves part of the global settings (validated + merged). */
async function patchSettings(perm: "settings" | "header_footer" | "map", keys: string[], input: Record<string, unknown>, label: string) {
  const { staff, db } = await requireAction(perm);
  const current = ((await db.siteSetting.findUnique({ where: { id: "global" } }))?.value ?? {}) as Record<string, unknown>;
  const merged = { ...current };
  for (const k of keys) merged[k] = input[k];
  const parsed = settingsSchema.parse(merged);
  const { animation, ...rest } = parsed;
  void animation;
  await db.$transaction(async (tx) => {
    await tx.siteSetting.upsert({ where: { id: "global" }, create: { id: "global", value: json(rest), updatedBy: staff.id }, update: { value: json(rest), updatedBy: staff.id } });
    if (keys.includes("footer")) {
      // footer link columns are stored relationally (footer_columns / footer_links)
      await tx.footerColumn.deleteMany({});
      for (const [i, c] of rest.footer.columns.entries())
        await tx.footerColumn.create({ data: { title: c.title, position: i, links: { create: c.links.map((l, j) => ({ label: l.label, href: l.href, position: j })) } } });
    }
  });
  await syncMediaRefs("settings", "global", "value", rest);
  await audit(db, staff, "settings.update", "settings", keys.join(","));
  invalidate("settings");
  return ok(`${label} saved — live on the website.`);
}

export async function saveGlobalSettings(input: Record<string, unknown>): Promise<ActionResult> {
  return run(() => patchSettings("settings", ["brand", "contact", "social", "appearance", "map"], input, "Settings"));
}

export async function saveHeaderFooter(input: Record<string, unknown>): Promise<ActionResult> {
  return run(() => patchSettings("header_footer", ["header", "footer", "social"], input, "Header & footer"));
}

/** Google Maps / MapLibre configuration (no credentials — API keys stay in server environment variables). */
export async function saveMapSettings(input: Record<string, unknown>): Promise<ActionResult> {
  return run(() => patchSettings("map", ["maps"], input, "Map settings"));
}

export async function saveRegionalMapSettings(input: Record<string, unknown>): Promise<ActionResult> {
  return run(() => patchSettings("map", ["regionalMap"], input, "Regional connectivity settings"));
}
export async function saveLandExplorerSettings(input: Record<string, unknown>): Promise<ActionResult> {
  return run(() => patchSettings("map", ["landExplorer"], input, "Land explorer settings"));
}
/**
 * "Retry Google now" (Admin -> Maps -> API Health): bumps maps.recoveryEpoch. Each browser clears its map circuit
 * breakers once on its next page view and makes ONE controlled attempt. No Google request is made from here.
 */
export async function recoverGoogleMaps(): Promise<ActionResult> {
  return run(async () => {
    const { staff, db } = await requireAction("map");
    const current = ((await db.siteSetting.findUnique({ where: { id: "global" } }))?.value ?? {}) as Record<string, unknown>;
    const maps = { ...((current.maps as object) ?? {}), recoveryEpoch: Date.now() };
    const { animation, ...rest } = settingsSchema.parse({ ...current, maps });
    void animation;
    await db.siteSetting.upsert({ where: { id: "global" }, create: { id: "global", value: json(rest), updatedBy: staff.id }, update: { value: json(rest), updatedBy: staff.id } });
    await audit(db, staff, "maps.recover", "settings", "maps.recoveryEpoch");
    invalidate("settings");
    return ok("Recovery requested - visitors' browsers will re-check Google Maps once on their next page view.");
  });
}

export async function saveAnimationSettings(input: Record<string, unknown>): Promise<ActionResult> {
  return run(async () => {
    const { staff, db } = await requireAction("animation");
    const parsed = json(parseSettings({ animation: input }).animation); // clamps to safe, usable ranges
    await db.animationSetting.upsert({ where: { id: "global" }, create: { id: "global", value: parsed, updatedBy: staff.id }, update: { value: parsed, updatedBy: staff.id } });
    await audit(db, staff, "animation.update", "settings", "animation");
    invalidate("settings");
    return ok("Animation settings saved (values outside safe limits were clamped).");
  });
}

/* ------------------------------ navigation ------------------------------ */

const navItem = z.object({
  id: z.string().optional(),
  label: z.string().trim().min(1).max(40),
  href: z.string().trim().regex(/^(\/|https?:\/\/|#|mailto:|tel:)/, "Links must start with /, https://, #, mailto: or tel:").max(300),
  image: z.string().max(1000).default(""),
  visible: z.boolean().default(true),
});

export async function saveNavigation(items: unknown[]): Promise<ActionResult> {
  return run(async () => {
    const { staff, db } = await requireAction("navigation");
    const v = z.array(navItem).min(1, "Keep at least one link").max(12).parse(items);
    await db.$transaction([
      db.navigationItem.deleteMany({ where: { menu: "header" } }),
      db.navigationItem.createMany({ data: v.map((n, i) => ({ menu: "header", label: n.label, href: n.href, image: n.image, visible: n.visible, position: i })) }),
    ]);
    await syncMediaRefs("navigation", "header", "image", v.map((n) => n.image));
    await audit(db, staff, "navigation.update", "navigation", "header", { count: v.length });
    invalidate("navigation");
    return ok("Navigation saved.");
  });
}

/* ------------------------------ services ------------------------------ */

const linkish = z
  .string()
  .trim()
  .max(1000)
  .refine((v) => v === "" || v.startsWith("/") || /^https:\/\//.test(v), "Use a site path (/…) or an https:// link.")
  .default("");
const serviceSchema = z.object({
  slug,
  number: z.string().max(4).default(""),
  title: z.string().trim().min(2).max(120),
  short: z.string().max(400).default(""),
  description: z.string().max(2000).default(""),
  points: z.array(z.string().max(120)).max(10).default([]),
  image: z.string().max(1000).default(""),
  ctaLabel: z.string().trim().max(80).default(""),
  ctaHref: linkish,
  videoUrl: linkish,
  videoPoster: z.string().max(1000).default(""),
  videoCaption: z.string().trim().max(300).default(""),
  status: z.enum(["draft", "published", "archived"]).default("published"),
});

export async function saveService(id: string | null, input: unknown): Promise<ActionResult<{ id: string }>> {
  return run(async () => {
    const { staff, db } = await requireAction("services");
    const v = serviceSchema.parse(input);
    const row = id ? await db.service.update({ where: { id }, data: v, select: { id: true } }) : await db.service.create({ data: { ...v, position: 99 }, select: { id: true } });
    await syncMediaRefs("service", row.id, "image", v.image);
    await syncMediaRefs("service", row.id, "videoUrl", v.videoUrl);
    await syncMediaRefs("service", row.id, "videoPoster", v.videoPoster);
    await audit(db, staff, id ? "service.update" : "service.create", "service", row.id);
    invalidate("services");
    return ok("Service saved.", { id: row.id });
  });
}

export async function reorderServices(ids: string[]): Promise<ActionResult> {
  return run(async () => {
    const { staff, db } = await requireAction("services");
    const v = z.array(z.string().uuid()).max(100).parse(ids);
    await db.$transaction(v.map((id, i) => db.service.update({ where: { id }, data: { position: i } })));
    await audit(db, staff, "service.reorder", "service");
    invalidate("services");
    return ok("Order saved.");
  });
}

export async function deleteService(id: string): Promise<ActionResult> {
  return run(async () => {
    const { staff, db } = await requireAction("services");
    await db.service.delete({ where: { id } });
    await dropMediaRefs("service", id);
    await audit(db, staff, "service.delete", "service", id);
    invalidate("services");
    return ok("Service deleted.");
  });
}

/* ------------------------------ SEO & redirects ------------------------------ */

export async function saveSeo(entityType: "page" | "property" | "rental", entityKey: string, input: unknown): Promise<ActionResult> {
  return run(async () => {
    const { staff, db } = await requireAction("seo");
    const v = seoSchema.parse(input);
    if (entityType === "page" && !staff.permissions.includes("pages")) throw new Error("Your role can edit listing SEO only.");
    const fields = { title: v.title, description: v.description, canonical: v.canonical, ogTitle: v.ogTitle, ogDescription: v.ogDescription, ogImage: v.ogImage, noindex: v.noindex };
    await db.seoMetadata.upsert({ where: { entityType_entityKey: { entityType, entityKey } }, create: { entityType, entityKey, ...fields }, update: fields });
    await syncMediaRefs("seo", `${entityType}:${entityKey}`, "og_image", v.ogImage);
    await audit(db, staff, "seo.update", entityType, entityKey);
    invalidate("seo");
    return ok("SEO saved.");
  });
}

export async function saveRedirect(input: { from: string; to: string; code: number }): Promise<ActionResult> {
  return run(async () => {
    const { staff, db } = await requireAction("seo");
    const v = z.object({ from: z.string().regex(/^\/[^\s]*$/).max(191), to: z.string().regex(/^\/[^\s]*$/).max(500), code: z.union([z.literal(301), z.literal(302), z.literal(307), z.literal(308)]) }).parse(input);
    if (v.from === v.to) throw new Error("A redirect cannot point to itself.");
    if (v.from.startsWith("/admin") || v.from.startsWith("/api") || v.from.startsWith("/media")) throw new Error("System paths cannot be redirected.");
    await db.redirect.upsert({ where: { fromPath: v.from }, create: { fromPath: v.from, toPath: v.to, statusCode: v.code }, update: { toPath: v.to, statusCode: v.code } });
    await audit(db, staff, "redirect.save", "redirect", v.from, { to: v.to });
    invalidate("seo");
    return ok("Redirect saved.");
  });
}

export async function deleteRedirect(id: string): Promise<ActionResult> {
  return run(async () => {
    const { staff, db } = await requireAction("seo");
    await db.redirect.delete({ where: { id } });
    await audit(db, staff, "redirect.delete", "redirect", id);
    invalidate("seo");
    return ok("Redirect removed.");
  });
}

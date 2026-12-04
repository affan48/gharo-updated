import "server-only";
import { unstable_cache } from "next/cache";
import { db, isDatabaseConfigured } from "@/lib/db";
import { RETIRED_SLUGS, SYSTEM_PAGES } from "./defaults";
import { DEFAULT_POLICIES, POLICY_DRAFT_DATE } from "./policies";

const SYSTEM = new Set<string>([...SYSTEM_PAGES.map((p) => p.slug), ...RETIRED_SLUGS, "about"]);

export interface PublicPage {
  slug: string;
  title: string;
  kind: "standard" | "policy";
  /** last real content change: page settings or the latest published section */
  updatedAt: string;
  footerLabel: string;
  showInFooter: boolean;
  footerPosition: number;
  noindex: boolean;
}

const fallback = (): PublicPage[] =>
  DEFAULT_POLICIES.map((p) => ({ slug: p.slug, title: p.title, kind: "policy", updatedAt: `${POLICY_DRAFT_DATE}T00:00:00.000Z`, footerLabel: p.footerLabel, showInFooter: true, footerPosition: p.position, noindex: false }));

const load = unstable_cache(
  async (): Promise<PublicPage[]> => {
    const [pages, seo] = await Promise.all([
      db().page.findMany({
        where: { status: "published", isSystem: false, deletedAt: null },
        select: { slug: true, title: true, kind: true, updatedAt: true, footerLabel: true, showInFooter: true, footerPosition: true, sections: { select: { publishedAt: true } } },
      }),
      db().seoMetadata.findMany({ where: { entityType: "page", noindex: true }, select: { entityKey: true } }),
    ]);
    const noindex = new Set(seo.map((s) => s.entityKey));
    return pages
      .filter((p) => !SYSTEM.has(p.slug) && p.sections.some((s) => s.publishedAt)) // a page needs published content to be public
      .map((p) => {
        const latest = Math.max(p.updatedAt.getTime(), ...p.sections.map((s) => s.publishedAt?.getTime() ?? 0));
        return {
          slug: p.slug,
          title: p.title,
          kind: p.kind === "policy" ? "policy" : "standard",
          updatedAt: new Date(latest).toISOString(),
          footerLabel: p.footerLabel,
          showInFooter: p.showInFooter,
          footerPosition: p.footerPosition,
          noindex: noindex.has(p.slug),
        };
      });
  },
  ["custom-pages-v2"],
  { tags: ["sections", "seo"], revalidate: 3600 }
);

/** Admin-created published pages (standard and policy), served at /[slug]. */
export async function listPublishedCustomPages(): Promise<PublicPage[]> {
  if (!isDatabaseConfigured()) return fallback();
  try {
    return await load();
  } catch (e) {
    console.error("[content] custom pages failed:", (e as Error).message);
    return [];
  }
}

export async function getCustomPage(slug: string) {
  return (await listPublishedCustomPages()).find((p) => p.slug === slug) ?? null;
}

/** Footer legal links: published policy pages that are enabled for the footer, in admin order. */
export async function getLegalLinks(): Promise<{ label: string; href: string }[]> {
  return (await listPublishedCustomPages())
    .filter((p) => p.kind === "policy" && p.showInFooter)
    .sort((a, b) => a.footerPosition - b.footerPosition || a.title.localeCompare(b.title))
    .map((p) => ({ label: p.footerLabel || p.title, href: `/${p.slug}` }));
}

/** Staff preview of an unpublished page (Draft Mode + verified session only). */
export async function getDraftPageForStaff(slug: string) {
  if (!isDatabaseConfigured()) return null;
  const { getStaff } = await import("@/lib/admin/auth");
  const staff = await getStaff().catch(() => null);
  if (!staff) return null;
  const p = await db().page.findFirst({ where: { slug, isSystem: false, deletedAt: null }, select: { slug: true, title: true, kind: true, updatedAt: true } });
  return p ? { ...p, kind: p.kind === "policy" ? ("policy" as const) : ("standard" as const), updatedAt: p.updatedAt.toISOString() } : null;
}

/** Real last-modified dates for the sitemap (never "now" unless content actually changed now). */
const loadSitemapData = unstable_cache(
  async () => {
    const [system, props, noindexRows, rentals] = await Promise.all([
      db().page.findMany({ where: { isSystem: true, deletedAt: null }, select: { slug: true, updatedAt: true, sections: { select: { publishedAt: true } } } }),
      db().property.findMany({ where: { status: "published", deletedAt: null }, select: { slug: true, updatedAt: true, isDemo: true } }),
      db().seoMetadata.findMany({ where: { noindex: true }, select: { entityType: true, entityKey: true } }),
      db().rental.aggregate({ where: { status: "published", deletedAt: null }, _max: { updatedAt: true } }),
    ]);
    return {
      pages: Object.fromEntries(system.map((p) => [p.slug, new Date(Math.max(p.updatedAt.getTime(), ...p.sections.map((s) => s.publishedAt?.getTime() ?? 0))).toISOString()])),
      properties: props.map((p) => ({ slug: p.slug, updatedAt: p.updatedAt.toISOString(), isDemo: p.isDemo })),
      noindex: noindexRows.map((r) => `${r.entityType}:${r.entityKey}`),
      rentalsUpdatedAt: rentals._max.updatedAt?.toISOString() ?? null,
    };
  },
  ["sitemap-data"],
  { tags: ["sections", "properties", "rentals", "seo"], revalidate: 3600 }
);

export async function getSitemapData() {
  if (!isDatabaseConfigured()) return null;
  try {
    return await loadSitemapData();
  } catch (e) {
    console.error("[content] sitemap data failed:", (e as Error).message);
    return null;
  }
}
